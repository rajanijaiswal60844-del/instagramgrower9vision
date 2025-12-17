
"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowLeft, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc } from "firebase/firestore";
import Image from "next/image";
import { useFirebase, useDoc, useMemoFirebase } from "@/firebase";
import { Skeleton } from "@/components/ui/skeleton";


interface AppSettings {
    id: string;
    qrCodeUrl: string;
    dailyOrderLimit: number;
}

export default function AddFundsPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const { firestore } = useFirebase();

    const [amount, setAmount] = useState("");
    const [transactionId, setTransactionId] = useState("");
    const [isRequesting, setIsRequesting] = useState(false);

    const settingsDocRef = useMemoFirebase(() => 
        firestore ? doc(firestore, 'settings', 'global') : null
    , [firestore]);

    const { data: settings, isLoading: settingsLoading } = useDoc<AppSettings>(settingsDocRef);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        }
    }, [user, loading, router]);


    const handleFundRequest = async () => {
        if (!amount || !transactionId) {
            toast({ variant: "destructive", title: "Missing Information", description: "Please enter both amount and transaction ID." });
            return;
        }
        if (!user || !firestore) {
            toast({ variant: "destructive", title: "Not Authenticated", description: "You must be logged in to request funds." });
            return;
        }

        setIsRequesting(true);
        try {
            await addDoc(collection(firestore, "fundRequests"), {
                userId: user.uid,
                amount: Number(amount),
                transactionId: transactionId,
                status: "pending",
                requestDate: new Date().toISOString(),
            });

            toast({
                title: "Request Submitted",
                description: "Your fund request has been submitted and is pending approval.",
            });
            router.push('/wallet');
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Submission Failed",
                description: error.message || "An error occurred while submitting your request.",
            });
            setIsRequesting(false);
        }
    };


    if (loading || !user) {
        return <div>Loading...</div>;
    }
    
    const qrCodeUrl = settings?.qrCodeUrl || "/qr-code.png"; // Fallback to local QR code

    return (
        <div className="flex min-h-screen flex-col">
            <PageHeader />
            <main className="flex-1 container mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div className="max-w-md mx-auto">
                    <Button variant="ghost" onClick={() => router.push('/wallet')} className="mb-4">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Wallet
                    </Button>
                    <Card className="shadow-2xl shadow-primary/10 border border-primary/20 bg-card/80 backdrop-blur-lg">
                        <CardHeader>
                            <CardTitle className="font-headline text-3xl font-bold">Add Funds</CardTitle>
                            <CardDescription>Scan the QR code to pay, then submit the details below.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex flex-col items-center space-y-4">
                                <div className="p-4 border-4 border-yellow-300 rounded-lg bg-white">
                                   {settingsLoading ? (
                                        <Skeleton className="h-[220px] w-[220px]" />
                                   ) : (
                                        <Image src={qrCodeUrl} alt="Payment QR Code" width={220} height={220} unoptimized/>
                                   )}
                                </div>
                            </div>
                            
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="amount">Amount (₹)</Label>
                                    <Input id="amount" type="number" placeholder="e.g., 500" value={amount} onChange={(e) => setAmount(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="transactionId">Transaction ID</Label>
                                    <Input id="transactionId" placeholder="Enter the transaction ID from your payment" value={transactionId} onChange={(e) => setTransactionId(e.target.value)} />
                                </div>
                            </div>

                            <Card className="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-400">
                                <CardHeader className="flex flex-row items-center gap-4 !pb-2">
                                    <AlertTriangle className="text-yellow-600 dark:text-yellow-400 h-6 w-6"/>
                                    <CardTitle className="text-lg text-yellow-800 dark:text-yellow-200">Important!</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                                        After paying, enter the exact amount and the transaction ID (TXN ID) from your payment app. Your funds will be credited after admin approval.
                                    </p>
                                </CardContent>
                            </Card>

                            <Button onClick={handleFundRequest} disabled={isRequesting} className="w-full" size="lg">
                                {isRequesting ? <Loader2 className="animate-spin" /> : "Submit Request"}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}

    