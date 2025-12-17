
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { doc, updateDoc, writeBatch, getDoc, collection, query, where, getDocs, orderBy, runTransaction } from "firebase/firestore";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { UserProfile } from "@/context/auth-context";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import Link from 'next/link';
import { Settings, Search, User, Mail, Phone, Wallet, Gift } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const ADMIN_PASSWORD = "99241%@8#₹₹1625";

interface FundRequest {
    id: string;
    userId: string;
    amount: number;
    transactionId: string;
    status: 'pending' | 'approved' | 'rejected';
    requestDate: string;
    userEmail?: string;
    userProfile?: AdminUserProfile;
}

interface Order {
    id: string;
    userId: string;
    service: string;
    link: string;
    quantity: number;
    price: number;
    status: 'processing' | 'completed' | 'failed' | 'cancelled';
    orderDate: string;
    userEmail?: string;
}

interface AdminUserProfile extends UserProfile {
    id: string;
}


export default function AdminPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [password, setPassword] = useState("");
    const [isAdmin, setIsAdmin] = useState(false);
    const { firestore } = useFirebase();
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [selectedRequest, setSelectedRequest] = useState<FundRequest | null>(null);
    const [userSearch, setUserSearch] = useState("");
    const [selectedUser, setSelectedUser] = useState<AdminUserProfile | null>(null);
    
    const allUsersQuery = useMemoFirebase(() => 
        isAdmin && firestore ? collection(firestore, "users") : null
    , [isAdmin, firestore]);
    
    const fundRequestsQuery = useMemoFirebase(() => 
        isAdmin && firestore ? query(collection(firestore, "fundRequests"), orderBy("requestDate", "desc")) : null
    , [isAdmin, firestore]);
    
    const allOrdersQuery = useMemoFirebase(() => 
        isAdmin && firestore ? query(collection(firestore, "orders"), orderBy("orderDate", "desc")) : null
    , [isAdmin, firestore]);

    const { data: users, isLoading: usLoading } = useCollection<AdminUserProfile>(allUsersQuery);
    const { data: fundRequestsData, isLoading: frLoading } = useCollection<Omit<FundRequest, 'id' | 'userEmail'>>(fundRequestsQuery);
    const { data: ordersData, isLoading: orLoading } = useCollection<Omit<Order, 'id' | 'userEmail'>>(allOrdersQuery);
    
    const findUser = (userId: string) => {
        if (!users) return { email: 'Unknown', profile: undefined };
        const user = users.find(u => u.id === userId);
        return { email: user?.email ?? 'Unknown', profile: user };
    };

    const enrichedFundRequests: FundRequest[] = useMemo(() => {
        if (!fundRequestsData || !users) return [];
        return fundRequestsData.map(req => {
            const { email, profile } = findUser(req.userId);
            return {
                ...req,
                userEmail: email,
                userProfile: profile
            }
        });
    }, [fundRequestsData, users]);

    const enrichedOrders: Order[] = useMemo(() => {
        if (!ordersData || !users) return [];
        return ordersData.map(order => ({
            ...order,
            userEmail: findUser(order.userId).email
        }));
    }, [ordersData, users]);

    const filteredUsers = useMemo(() => {
        if (!users) return [];
        return users.filter(u => 
            u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
            u.email.toLowerCase().includes(userSearch.toLowerCase())
        );
    }, [users, userSearch]);
    
    const selectedUserOrders = useMemo(() => {
        if (!selectedUser) return [];
        return enrichedOrders.filter(order => order.userId === selectedUser.id);
    }, [selectedUser, enrichedOrders]);

    const selectedUserFundRequests = useMemo(() => {
        if (!selectedUser) return [];
        return enrichedFundRequests.filter(req => req.userId === selectedUser.id);
    }, [selectedUser, enrichedFundRequests]);

    const handlePasswordSubmit = () => {
        if (password === ADMIN_PASSWORD) {
            setIsAdmin(true);
            toast({
                title: "Access Granted",
                description: "Welcome to the Admin Panel.",
            });
        } else {
            toast({
                variant: "destructive",
                title: "Access Denied",
                description: "The password you entered is incorrect.",
            });
        }
    };

    const handleFundRequest = async (request: FundRequest, newStatus: 'approved' | 'rejected') => {
        if (!firestore || !request.userProfile) return;
        
        try {
            await runTransaction(firestore, async (transaction) => {
                const requestRef = doc(firestore, "fundRequests", request.id);
                const userDocRef = doc(firestore, "users", request.userId);

                // Update request status
                transaction.update(requestRef, { status: newStatus });

                if (newStatus === 'approved') {
                    // 1. Credit the user's main balance
                    const userDocSnap = await transaction.get(userDocRef);
                    if (!userDocSnap.exists()) throw new Error("User profile not found.");
                    
                    const newBalance = (userDocSnap.data().balance || 0) + request.amount;
                    transaction.update(userDocRef, { balance: newBalance });

                    // 2. Create a transaction log for the user
                    const userTransactionRef = doc(collection(firestore, "transactions"));
                    transaction.set(userTransactionRef, {
                        userId: request.userId,
                        type: 'credit',
                        amount: request.amount,
                        description: `Funds added by admin. Request ID: ${request.id}`,
                        date: new Date().toISOString(),
                    });

                    // 3. Handle referral commission
                    const referredBy = request.userProfile?.referredBy;
                    if (referredBy) {
                        const referrerRef = doc(firestore, "users", referredBy);
                        const referrerSnap = await transaction.get(referrerRef);

                        if (referrerSnap.exists()) {
                            const commissionAmount = request.amount * 0.07;
                            const newReferralEarnings = (referrerSnap.data().referralEarnings || 0) + commissionAmount;
                            
                            // Update referrer's earnings
                            transaction.update(referrerRef, { referralEarnings: newReferralEarnings });

                            // Create a transaction log for the referrer's commission
                            const referrerTransactionRef = doc(collection(firestore, "transactions"));
                            transaction.set(referrerTransactionRef, {
                                userId: referredBy,
                                type: 'credit',
                                amount: commissionAmount,
                                description: `Referral commission from user ${request.userProfile.email}`,
                                date: new Date().toISOString(),
                            });
                        } else {
                            console.warn(`Referrer with ID ${referredBy} not found.`);
                        }
                    }
                }
            });

            toast({ title: "Success", description: `Request has been ${newStatus}.` });
            setSelectedRequest(null);

        } catch (error: any) {
            console.error("Error handling fund request transaction: ", error);
            toast({ variant: "destructive", title: "Error", description: error.message || "Failed to update request." });
        }
    };
    
    const handleOrderStatusChange = async (orderId: string, newStatus: Order['status']) => {
        if (!firestore) return;
        try {
            const orderRef = doc(firestore, "orders", orderId);
            const orderSnapshot = await getDoc(orderRef);
            if (!orderSnapshot.exists()) {
                throw new Error("Order not found");
            }
            
            const orderData = orderSnapshot.data() as Omit<Order, 'id'>;
            const oldStatus = orderData.status;

            if (newStatus === oldStatus) {
                toast({ title: "No Action Taken", description: `Order is already in '${newStatus}' state.`});
                return;
            }

            // Refund logic for cancellation
            if (newStatus === 'cancelled' && oldStatus === 'processing') {
                const batch = writeBatch(firestore);
                batch.update(orderRef, { status: newStatus });

                const userDocRef = doc(firestore, "users", orderData.userId);
                const userDocSnap = await getDoc(userDocRef);

                if (userDocSnap.exists()) {
                    const currentUserData = userDocSnap.data();
                    const newBalance = (currentUserData.balance || 0) + orderData.price;
                    batch.update(userDocRef, { balance: newBalance });

                    const transactionRef = doc(collection(firestore, "transactions"));
                    batch.set(transactionRef, {
                        userId: orderData.userId,
                        type: 'credit',
                        amount: orderData.price,
                        description: `Refund for cancelled order ID: ${orderId}`,
                        date: new Date().toISOString(),
                    });
                     await batch.commit();
                     toast({ title: "Order Cancelled", description: `Order ${orderId} has been cancelled and funds have been refunded.` });
                } else {
                     throw new Error("User not found for refund");
                }
            } else {
                await updateDoc(orderRef, { status: newStatus });
                toast({ title: "Success", description: `Order status updated to ${newStatus}.` });
            }
            
            setSelectedOrder(null);
            
        } catch (error: any) {
             console.error("Error changing order status: ", error);
            toast({ variant: "destructive", title: "Error", description: error.message || "Failed to update order status." });
        }
    };
    
    const getStatusVariant = (status: string) => {
        switch (status) {
            case 'completed':
            case 'approved':
                return 'default';
            case 'processing': 
            case 'pending':
                return 'secondary';
            case 'failed':
            case 'rejected':
            case 'cancelled': 
                return 'destructive';
            default: return 'outline';
        }
    }

    if (!isAdmin) {
        return (
            <div className="flex min-h-screen flex-col bg-muted/40">
                <div className="flex-1 flex items-center justify-center container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                    <div className="w-full max-w-md">
                        <Card>
                            <CardHeader>
                                <CardTitle>Admin Panel Access</CardTitle>
                                <CardDescription>Enter the password to access the admin panel.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="admin-password">Password</Label>
                                    <Input
                                        id="admin-password"
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                                    />
                                </div>
                                <Button onClick={handlePasswordSubmit} className="w-full">
                                    Login
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <PageHeader />
            <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <div className="flex justify-between items-center mb-4">
                        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
                        <Button asChild variant="outline">
                            <Link href="/admin/settings">
                                <Settings className="mr-2 h-4 w-4" />
                                Settings
                            </Link>
                        </Button>
                    </div>

                    <Tabs defaultValue="userList">
                        <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="userList">User List</TabsTrigger>
                            <TabsTrigger value="orders">Manage Orders</TabsTrigger>
                            <TabsTrigger value="fundRequests">Fund Requests</TabsTrigger>
                            <TabsTrigger value="userBalances">User Balances</TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="userList">
                            <Card>
                                <CardHeader>
                                    <CardTitle>User List</CardTitle>
                                    <CardDescription>A list of all registered users in the application. Click a user to see their details.</CardDescription>
                                    <div className="relative pt-4">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-300" />
                                        <Input
                                            placeholder="Search by name or email..."
                                            value={userSearch}
                                            onChange={(e) => setUserSearch(e.target.value)}
                                            className="pl-10"
                                        />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Name</TableHead>
                                                <TableHead>Email</TableHead>
                                                <TableHead>Phone</TableHead>
                                                <TableHead>Registration Date</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {usLoading ? <TableRow><TableCell colSpan={4} className="text-center py-10">Loading users...</TableCell></TableRow> : 
                                            filteredUsers && filteredUsers.length > 0 ? filteredUsers.map((u) => (
                                                <TableRow key={u.id} onClick={() => setSelectedUser(u)} className="cursor-pointer">
                                                    <TableCell>{u.name}</TableCell>
                                                    <TableCell>{u.email}</TableCell>
                                                    <TableCell>{u.phone}</TableCell>
                                                     <TableCell>{new Date(u.creationDate).toLocaleString()}</TableCell>
                                                </TableRow>
                                            )) : (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                                                        No users found.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </TabsContent>
                        
                        <TabsContent value="orders">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Manage Orders</CardTitle>
                                    <CardDescription>View all user orders and update their status.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>User Email</TableHead>
                                                <TableHead>Service</TableHead>
                                                <TableHead>Quantity</TableHead>
                                                <TableHead>Price</TableHead>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {orLoading ? <TableRow><TableCell colSpan={6} className="text-center py-10">Loading orders...</TableCell></TableRow> :
                                            enrichedOrders.length > 0 ? enrichedOrders.map((order) => (
                                                <TableRow key={order.id} onClick={() => setSelectedOrder(order)} className="cursor-pointer">
                                                    <TableCell>{order.userEmail}</TableCell>
                                                    <TableCell className="capitalize">{order.service}</TableCell>
                                                    <TableCell>{order.quantity}</TableCell>
                                                    <TableCell>₹{order.price.toFixed(2)}</TableCell>
                                                    <TableCell>{new Date(order.orderDate).toLocaleString()}</TableCell>
                                                    <TableCell>
                                                        <Badge variant={getStatusVariant(order.status) as any} className="capitalize">{order.status}</Badge>
                                                    </TableCell>
                                                </TableRow>
                                            )) : (
                                                <TableRow>
                                                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                                                        No orders have been placed yet.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="fundRequests">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Fund Requests</CardTitle>
                                    <CardDescription>Review and approve or reject user fund requests.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>User Email</TableHead>
                                                <TableHead>Amount</TableHead>
                                                <TableHead>Transaction ID</TableHead>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {frLoading ? <TableRow><TableCell colSpan={5} className="text-center py-10">Loading requests...</TableCell></TableRow> : 
                                            enrichedFundRequests.length > 0 ? enrichedFundRequests.map((req) => (
                                                <TableRow key={req.id} onClick={() => setSelectedRequest(req)} className="cursor-pointer">
                                                    <TableCell>{req.userEmail}</TableCell>
                                                    <TableCell>₹{req.amount.toFixed(2)}</TableCell>
                                                    <TableCell>{req.transactionId}</TableCell>
                                                    <TableCell>{new Date(req.requestDate).toLocaleString()}</TableCell>
                                                    <TableCell>
                                                        <Badge variant={getStatusVariant(req.status) as any} className="capitalize">{req.status}</Badge>
                                                    </TableCell>
                                                </TableRow>
                                            )) : (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                                                        No fund requests found.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </TabsContent>

                         <TabsContent value="userBalances">
                            <Card>
                                <CardHeader>
                                    <CardTitle>User Balances &amp; Earnings</CardTitle>
                                    <CardDescription>An overview of all user balances and referral earnings.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>User Email</TableHead>
                                                <TableHead className="text-right">Wallet Balance</TableHead>
                                                <TableHead className="text-right">Referral Earnings</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {usLoading ? <TableRow><TableCell colSpan={3} className="text-center py-10">Loading balances...</TableCell></TableRow> : 
                                            users && users.length > 0 ? users.sort((a, b) => (b.balance ?? 0) - (a.balance ?? 0)).map((u) => (
                                                <TableRow key={u.id}>
                                                    <TableCell>{u.email}</TableCell>
                                                    <TableCell className="text-right font-medium">₹{(u.balance ?? 0).toFixed(2)}</TableCell>
                                                    <TableCell className="text-right font-medium text-green-500">₹{(u.referralEarnings ?? 0).toFixed(2)}</TableCell>
                                                </TableRow>
                                            )) : (
                                                 <TableRow>
                                                    <TableCell colSpan={3} className="text-center py-10 text-muted-foreground">
                                                        No users found.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
            </main>

            {/* User Details Dialog */}
            <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>User Details</DialogTitle>
                        <DialogDescription>
                            A complete overview of the user's profile and history.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedUser && (
                        <ScrollArea className="max-h-[70vh]">
                            <div className="space-y-6 p-4">
                                {/* Profile Info */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Profile Information</CardTitle>
                                    </CardHeader>
                                    <CardContent className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground"/><strong>Name:</strong> {selectedUser.name}</div>
                                        <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground"/><strong>Email:</strong> {selectedUser.email}</div>
                                        <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground"/><strong>Phone:</strong> {selectedUser.phone || 'N/A'}</div>
                                        <div className="flex items-center gap-2"><Wallet className="h-4 w-4 text-muted-foreground"/><strong>Balance:</strong> ₹{(selectedUser.balance || 0).toFixed(2)}</div>
                                        <div className="flex items-center gap-2"><Gift className="h-4 w-4 text-muted-foreground"/><strong>Ref. Earnings:</strong> ₹{(selectedUser.referralEarnings || 0).toFixed(2)}</div>
                                        <div className="flex items-center gap-2"><strong>Ref. Code:</strong> {selectedUser.referralCode}</div>
                                        {selectedUser.referredBy && <div className="flex items-center gap-2"><strong>Referred By:</strong> {findUser(selectedUser.referredBy).email}</div>}
                                    </CardContent>
                                </Card>

                                {/* Order History */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Order History</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        {selectedUserOrders.length > 0 ? (
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Date</TableHead>
                                                        <TableHead>Service</TableHead>
                                                        <TableHead>Price</TableHead>
                                                        <TableHead>Status</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {selectedUserOrders.map(order => (
                                                        <TableRow key={order.id}>
                                                            <TableCell>{new Date(order.orderDate).toLocaleDateString()}</TableCell>
                                                            <TableCell className="capitalize">{order.service}</TableCell>
                                                            <TableCell>₹{order.price.toFixed(2)}</TableCell>
                                                            <TableCell><Badge variant={getStatusVariant(order.status) as any}>{order.status}</Badge></TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        ) : <p className="text-muted-foreground text-center py-4">No orders found for this user.</p>}
                                    </CardContent>
                                </Card>

                                {/* Fund Request History */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Fund Request History</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                         {selectedUserFundRequests.length > 0 ? (
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Date</TableHead>
                                                        <TableHead>Amount</TableHead>
                                                        <TableHead>Status</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {selectedUserFundRequests.map(req => (
                                                        <TableRow key={req.id}>
                                                            <TableCell>{new Date(req.requestDate).toLocaleDateString()}</TableCell>
                                                            <TableCell>₹{req.amount.toFixed(2)}</TableCell>
                                                            <TableCell><Badge variant={getStatusVariant(req.status) as any}>{req.status}</Badge></TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        ) : <p className="text-muted-foreground text-center py-4">No fund requests found for this user.</p>}
                                    </CardContent>
                                </Card>
                            </div>
                        </ScrollArea>
                    )}
                </DialogContent>
            </Dialog>

            {/* Order Details Dialog */}
            <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Order Details</DialogTitle>
                        <DialogDescription>
                            Review and update the status of this order.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedOrder && (
                        <div className="space-y-4 py-4">
                            <div className="grid grid-cols-2 gap-2">
                                <div className="font-semibold">Order ID:</div><div>{selectedOrder.id}</div>
                                <div className="font-semibold">User Email:</div><div>{selectedOrder.userEmail}</div>
                                <div className="font-semibold">Service:</div><div className="capitalize">{selectedOrder.service}</div>
                                <div className="font-semibold">Quantity:</div><div>{selectedOrder.quantity}</div>
                                <div className="font-semibold">Price:</div><div>₹{selectedOrder.price.toFixed(2)}</div>
                                <div className="font-semibold">Link:</div><div><a href={selectedOrder.link} target="_blank" rel="noopener noreferrer" className="text-primary underline break-all">{selectedOrder.link}</a></div>
                                <div className="font-semibold">Order Date:</div><div>{new Date(selectedOrder.orderDate).toLocaleString()}</div>
                                <div className="font-semibold">Current Status:</div><div><Badge variant={getStatusVariant(selectedOrder.status) as any} className="capitalize">{selectedOrder.status}</Badge></div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="order-status">Update Status</Label>
                                <Select onValueChange={(value) => handleOrderStatusChange(selectedOrder.id, value as Order['status'])} defaultValue={selectedOrder.status}>
                                    <SelectTrigger id="order-status" className="w-full">
                                        <SelectValue placeholder="Change Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="processing">Processing</SelectItem>
                                        <SelectItem value="completed">Completed</SelectItem>
                                        <SelectItem value="failed">Failed</SelectItem>
                                        <SelectItem value="cancelled">Cancel &amp; Refund</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Fund Request Details Dialog */}
            <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Fund Request Details</DialogTitle>
                        <DialogDescription>
                            Approve or reject this fund request. Approving will credit the user's balance.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedRequest && (
                        <div className="space-y-4 py-4">
                             <div className="grid grid-cols-2 gap-2">
                                <div className="font-semibold">Request ID:</div><div>{selectedRequest.id}</div>
                                <div className="font-semibold">User Email:</div><div>{selectedRequest.userEmail}</div>
                                <div className="font-semibold">Amount:</div><div>₹{selectedRequest.amount.toFixed(2)}</div>
                                <div className="font-semibold">Transaction ID:</div><div className="break-all">{selectedRequest.transactionId}</div>
                                <div className="font-semibold">Request Date:</div><div>{new Date(selectedRequest.requestDate).toLocaleString()}</div>
                                <div className="font-semibold">Current Status:</div><div><Badge variant={getStatusVariant(selectedRequest.status) as any} className="capitalize">{selectedRequest.status}</Badge></div>
                            </div>
                            {selectedRequest.status === 'pending' && (
                                <DialogFooter className="grid grid-cols-2 gap-2">
                                    <Button variant="destructive" onClick={() => handleFundRequest(selectedRequest, 'rejected')}>
                                        Reject
                                    </Button>
                                    <Button onClick={() => handleFundRequest(selectedRequest, 'approved')}>
                                        Approve
                                    </Button>
                                </DialogFooter>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

    