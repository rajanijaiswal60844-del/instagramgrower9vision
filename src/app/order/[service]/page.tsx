
"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, Info, ClipboardPaste, Wallet } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { getFirestore, collection, addDoc, doc, writeBatch, query, where, getDocs } from "firebase/firestore";
import { useFirebase } from '@/firebase';

export default function OrderPage() {
    const { user, userProfile, loading } = useAuth();
    const router = useRouter();
    const params = useParams();
    const { toast } = useToast();
    const service = params.service as string;
    const { firestore } = useFirebase();

    const [link, setLink] = useState('');
    const [quantity, setQuantity] = useState(10);
    const [price, setPrice] = useState(1); // Default price for 10 followers
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        // Price is ₹1 for every 10 followers/likes etc.
        const calculatedPrice = Math.max(1, quantity / 10);
        setPrice(calculatedPrice);
    }, [quantity]);

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setLink(text);
            toast({ title: "Pasted from clipboard!" });
        } catch (err) {
            toast({ variant: "destructive", title: "Failed to paste", description: "Could not read from clipboard. Please paste manually." });
        }
    };
    
    const handlePlaceOrder = async () => {
        if (!user || !userProfile) {
            toast({ variant: "destructive", title: "Authentication Error", description: "Please log in again." });
            return;
        }
        if(!firestore) {
            toast({ variant: "destructive", title: "Database Error", description: "Could not connect to database." });
            return;
        }
        
        if (!link || !link.includes('instagram.com')) {
            toast({ variant: "destructive", title: "Invalid Link", description: "Please enter a valid Instagram post or profile link." });
            return;
        }

        if ((userProfile.balance ?? 0) < price) {
            toast({ variant: "destructive", title: "Insufficient Funds", description: "Please add funds to your wallet to place this order." });
            return;
        }

        setIsProcessing(true);
        try {
            const batch = writeBatch(firestore);

            // 1. Create the order document
            const orderRef = doc(collection(firestore, "orders"));
            batch.set(orderRef, {
                userId: user.uid,
                service,
                link,
                quantity,
                price,
                status: 'processing',
                orderDate: new Date().toISOString(),
            });

            // 2. Create a debit transaction
            const transactionRef = doc(collection(firestore, "transactions"));
            batch.set(transactionRef, {
                userId: user.uid,
                type: 'debit',
                amount: price,
                description: `Order for ${quantity} ${service}`,
                date: new Date().toISOString(),
            });
            
            // 3. Update user balance
            const userDocRef = doc(firestore, "users", user.uid);
            const newBalance = userProfile.balance - price;
            batch.update(userDocRef, { balance: newBalance });

            await batch.commit();

            toast({ title: "Order Placed!", description: `Your order for ${quantity} ${service} is now processing.` });
            router.push('/orders');
        } catch (error: any) {
            toast({ variant: "destructive", title: "Order Failed", description: error.message || "An unexpected error occurred." });
        } finally {
            setIsProcessing(false);
        }
    };
    
    const serviceTitle = service ? service.charAt(0).toUpperCase() + service.slice(1) : '';

    if (loading || !user) {
        return <div>Loading...</div>
    }

    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <PageHeader />
            <main className="flex-1 container mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-md mx-auto">
                     <div className="mb-6">
                        <Button variant="ghost" onClick={() => router.back()} className="text-foreground">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back
                        </Button>
                    </div>

                    <div className="space-y-6">
                        <div>
                             <h1 className="text-3xl font-bold">Get more {serviceTitle}</h1>
                            <p className="text-muted-foreground">Enter the link to your content and choose how many {serviceTitle.toLowerCase()} you want.</p>
                        </div>
                        
                        <Card className="bg-primary/5 border-primary/20">
                            <CardContent className="p-4 flex items-start space-x-3">
                                <Info className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                                <div>
                                    <h4 className="font-semibold">Daily Orders Remaining</h4>
                                    <p className="text-sm text-muted-foreground">
                                        You can place 1,000 more order(s) for {serviceTitle} today. (0/1000 used).
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="link-input">Content Link</Label>
                                <div className="flex items-center space-x-2">
                                    <Input
                                        id="link-input"
                                        placeholder="https://www.instagram.com/p/..."
                                        value={link}
                                        onChange={(e) => setLink(e.target.value)}
                                        className="h-10"
                                    />
                                    <Button variant="outline" onClick={handlePaste}>
                                        <ClipboardPaste className="mr-2 h-4 w-4"/>
                                        Paste
                                    </Button>
                                </div>
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="quantity-input">Quantity</Label>
                                <Input
                                    id="quantity-input"
                                    type="number"
                                    min={10}
                                    step={10}
                                    value={quantity}
                                    onChange={(e) => setQuantity(Number(e.target.value))}
                                    className="h-10"
                                />
                                <p className="text-xs text-muted-foreground">Minimum order is 10 {serviceTitle.toLowerCase()} (for ₹1.00).</p>
                            </div>
                        </div>

                         <Card className="bg-transparent border-none shadow-none">
                            <CardContent className="p-0">
                                <div className="flex justify-between items-center rounded-lg p-4 bg-muted">
                                    <div className="flex items-center space-x-3">
                                        <Wallet className="h-5 w-5 text-muted-foreground"/>
                                        <span className="font-medium">Your Balance</span>
                                    </div>
                                    <span className="font-bold text-lg text-primary">₹{(userProfile?.balance ?? 0).toFixed(2)}</span>
                                </div>
                            </CardContent>
                        </Card>
                        
                        <Button
                            size="lg"
                            className="w-full font-bold text-base py-6"
                            onClick={handlePlaceOrder}
                            disabled={isProcessing || !link || (userProfile?.balance ?? 0) < price}
                        >
                            {isProcessing && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                            {isProcessing ? 'Processing...' : ( (userProfile?.balance ?? 0) < price ? 'Insufficient Balance' : 'Place Order' )}
                        </Button>
                    </div>
                </div>
            </main>
        </div>
    );
}
