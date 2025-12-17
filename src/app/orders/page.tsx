
"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart } from "lucide-react";
import { collection, query, where, orderBy } from "firebase/firestore";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";

interface Order {
    id: string;
    service: string;
    link: string;
    quantity: number;
    price: number;
    status: 'processing' | 'completed' | 'failed' | 'cancelled';
    orderDate: string;
}

export default function OrdersPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const { firestore } = useFirebase();

    const ordersQuery = useMemoFirebase(() => {
      if (!user || !firestore) return null;
      return query(collection(firestore, "orders"), where("userId", "==", user.uid), orderBy("orderDate", "desc"));
    }, [user, firestore]);
    
    const { data: orders, isLoading: ordersLoading } = useCollection<Order>(ordersQuery);


    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        }
    }, [user, loading, router]);


    if (loading || !user) {
        return <div>Loading...</div>;
    }

    const getStatusVariant = (status: string) => {
        switch (status) {
            case 'completed': return 'default';
            case 'processing': return 'secondary';
            case 'failed': return 'destructive';
            case 'cancelled': return 'destructive';
            default: return 'outline';
        }
    }

    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <PageHeader />
            <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <Card className="shadow-2xl shadow-primary/10 border border-primary/20 bg-card/80 backdrop-blur-lg">
                        <CardHeader>
                            <CardTitle className="font-headline text-3xl font-bold">Your Orders</CardTitle>
                            <CardDescription>A history of all your past and current orders.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {ordersLoading ? (
                                <div className="text-center py-10 text-muted-foreground">Loading orders...</div>
                            ) : orders && orders.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Service</TableHead>
                                            <TableHead>Quantity</TableHead>
                                            <TableHead>Link</TableHead>
                                            <TableHead>Price</TableHead>
                                            <TableHead>Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {orders.map((order) => (
                                            <TableRow key={order.id}>
                                                <TableCell>{new Date(order.orderDate).toLocaleString()}</TableCell>
                                                <TableCell className="capitalize">{order.service}</TableCell>
                                                <TableCell>{order.quantity}</TableCell>
                                                <TableCell><a href={order.link} target="_blank" rel="noopener noreferrer" className="text-primary underline">{order.link.substring(0,30)}...</a></TableCell>
                                                <TableCell>₹{order.price.toFixed(2)}</TableCell>
                                                <TableCell>
                                                    <Badge variant={getStatusVariant(order.status) as any} className="capitalize">{order.status}</Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <div className="flex flex-col items-center justify-center text-center py-20 h-96 bg-muted/50 rounded-lg">
                                    <ShoppingCart className="h-24 w-24 text-muted-foreground mb-4" />
                                    <h3 className="text-2xl font-bold text-foreground">No Orders Yet</h3>
                                    <p className="text-muted-foreground">You haven't placed any orders.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
