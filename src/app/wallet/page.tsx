
"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Loader2, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { collection, query, where } from "firebase/firestore";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import Link from "next/link";

interface Transaction {
    id: string;
    type: 'credit' | 'debit';
    amount: number;
    description: string;
    date: string;
}

export default function WalletPage() {
    const { user, userProfile, loading } = useAuth();
    const router = useRouter();
    const { firestore } = useFirebase();

    const transactionsQuery = useMemoFirebase(() => 
        user && firestore ? query(collection(firestore, "transactions"), where("userId", "==", user.uid)) : null
    , [user, firestore]);

    const { data: transactions, isLoading: transactionsLoading } = useCollection<Transaction>(transactionsQuery);

    const sortedTransactions = useMemo(() => {
        return transactions?.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) || [];
    }, [transactions]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        }
    }, [user, loading, router]);

    if (loading || !user) {
        return <div>Loading...</div>;
    }

    const getStatusVariant = (type: string) => {
        return type === 'credit' ? 'default' : 'secondary';
    }


    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <PageHeader />
            <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto space-y-8">
                    <h1 className="font-headline text-4xl font-bold">My Wallet</h1>

                    <div className="relative rounded-2xl p-6 md:p-8 space-y-6 bg-gradient-to-br from-pink-500/20 to-purple-500/20 shadow-2xl shadow-primary/10 border border-primary/20">
                         <div className="absolute top-6 right-6 p-3 bg-white/10 rounded-full">
                            <DollarSign className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <p className="text-lg text-foreground/80">Current Balance</p>
                            <p className="text-sm text-foreground/60">Your available funds for placing orders.</p>
                        </div>
                        <p className="text-6xl font-black text-foreground">₹{(userProfile?.balance || 0).toFixed(2)}</p>
                        
                         <Button asChild size="lg" className="w-full !mt-8 font-bold text-lg py-6">
                            <Link href="/wallet/add-funds">
                                <PlusCircle className="mr-2 h-5 w-5" />
                                Add Funds
                            </Link>
                        </Button>
                    </div>

                    <div>
                        <h2 className="text-2xl font-bold mb-4">Transaction History</h2>
                        {transactionsLoading ? (
                             <Card className="flex items-center justify-center h-48">
                                <p className="text-muted-foreground">Loading transactions...</p>
                            </Card>
                        ) : sortedTransactions.length > 0 ? (
                            <Card>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Description</TableHead>
                                                <TableHead>Type</TableHead>
                                                <TableHead className="text-right">Amount</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {sortedTransactions.map((tx) => (
                                                <TableRow key={tx.id}>
                                                    <TableCell>{new Date(tx.date).toLocaleString()}</TableCell>
                                                    <TableCell>{tx.description}</TableCell>
                                                    <TableCell>
                                                        <Badge variant={getStatusVariant(tx.type) as any} className="capitalize">{tx.type}</Badge>
                                                    </TableCell>
                                                    <TableCell className={`text-right font-medium ${tx.type === 'credit' ? 'text-green-500' : 'text-red-500'}`}>
                                                        {tx.type === 'credit' ? '+' : '-'}₹{tx.amount.toFixed(2)}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card className="flex items-center justify-center h-48 bg-muted/20 border-dashed">
                                <p className="text-muted-foreground">Your transaction history will appear here.</p>
                            </Card>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
