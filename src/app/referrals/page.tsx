
"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, DollarSign, Users, UserPlus, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function ReferralsPage() {
    const { user, userProfile, loading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        }
    }, [user, loading, router]);
    

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text).then(() => {
            toast({ title: "Copied!", description: "The referral code has been copied to your clipboard." });
        }).catch(err => {
            toast({ variant: "destructive", title: "Failed to copy", description: "Could not copy text." });
        });
    };
    
    if (loading || !user || !userProfile) {
        return (
             <div className="flex min-h-screen flex-col">
                <PageHeader />
                <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                     <div className="max-w-4xl mx-auto space-y-6">
                        <Skeleton className="h-10 w-48 mb-6" />
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-40 w-full" />
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-48 w-full" />
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <PageHeader />
            <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                 <div className="max-w-4xl mx-auto space-y-8">
                    <h1 className="font-headline text-4xl font-bold">Refer & Earn</h1>
                    
                    <Card className="bg-primary/5 border-primary/20">
                        <CardHeader className="flex flex-row items-center gap-4">
                             <Info className="w-6 h-6 text-primary" />
                             <div>
                                <CardTitle>How It Works</CardTitle>
                                <CardDescription className="text-foreground/80">
                                    Share your referral code with friends. When they sign up and add funds to their wallet, you'll receive a 7% commission on the amount they add. Your earnings will appear below and can be withdrawn.
                                </CardDescription>
                            </div>
                        </CardHeader>
                    </Card>

                     <Card className="shadow-lg">
                        <CardHeader>
                            <CardTitle>Your Referral Code</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center space-x-2">
                                <Input readOnly value={userProfile.referralCode} className="bg-muted font-mono tracking-widest text-lg" />
                                <Button variant="outline" size="icon" onClick={() => copyToClipboard(userProfile.referralCode)}>
                                    <Copy className="h-4 w-4" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="shadow-lg">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Referral Earnings</CardTitle>
                                <DollarSign className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">₹{userProfile.referralEarnings.toFixed(2)}</div>
                                <Button className="w-full mt-4">Withdraw Earnings</Button>
                            </CardContent>
                        </Card>
                        <Card className="shadow-lg">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Users Referred</CardTitle>
                                <Users className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">0</div>
                                <p className="text-xs text-muted-foreground">+0 this month</p>
                            </CardContent>
                        </Card>
                    </div>

                    <Card className="shadow-lg">
                        <CardHeader>
                            <CardTitle>Your Referred Users</CardTitle>
                            <CardDescription>Here is a list of users you have successfully referred.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="flex flex-col items-center justify-center text-center py-20 h-64 bg-muted/50 rounded-lg border-2 border-dashed">
                                <UserPlus className="h-16 w-16 text-muted-foreground mb-4" />
                                <h3 className="text-xl font-bold text-foreground">No users referred yet</h3>
                                <p className="text-muted-foreground">Share your link to start earning!</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
