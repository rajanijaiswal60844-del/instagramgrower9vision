
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc } from 'firebase/firestore';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { ArrowLeft, Loader2 } from 'lucide-react';

interface AppSettings {
    id: string;
    qrCodeUrl: string;
    dailyOrderLimit: number;
}

export default function AdminSettingsPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { firestore } = useFirebase();
    const { user, loading: authLoading } = useAuth();

    const [qrCodeUrl, setQrCodeUrl] = useState('');
    const [dailyOrderLimit, setDailyOrderLimit] = useState(1000);
    const [isSaving, setIsSaving] = useState(false);

    const settingsDocRef = useMemoFirebase(() => 
        firestore ? doc(firestore, 'settings', 'global') : null
    , [firestore]);

    const { data: settings, isLoading: settingsLoading } = useDoc<AppSettings>(settingsDocRef);
    
    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login'); // Or back to admin login
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        if (settings) {
            setQrCodeUrl(settings.qrCodeUrl || '');
            setDailyOrderLimit(settings.dailyOrderLimit || 1000);
        }
    }, [settings]);

    const handleSaveSettings = async () => {
        if (!firestore) {
            toast({ variant: "destructive", title: "Error", description: "Firestore is not available." });
            return;
        }

        setIsSaving(true);
        try {
            const settingsRef = doc(firestore, "settings", "global");
            await setDoc(settingsRef, {
                qrCodeUrl: qrCodeUrl,
                dailyOrderLimit: Number(dailyOrderLimit),
            }, { merge: true }); // Use merge to avoid overwriting other settings

            toast({ title: "Settings Saved", description: "Your changes have been saved successfully." });
        } catch (error: any) {
            toast({ variant: "destructive", title: "Failed to Save", description: error.message });
        } finally {
            setIsSaving(false);
        }
    };
    
    if (authLoading || settingsLoading) {
        return <div>Loading admin settings...</div>
    }
    
    if (!user) {
        return null;
    }


    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <PageHeader />
            <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl mx-auto">
                     <div className="mb-6">
                        <Button variant="ghost" onClick={() => router.push('/admin')} className="text-foreground">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Admin Dashboard
                        </Button>
                    </div>
                    
                    <div className="space-y-8">
                         <h1 className="text-3xl font-bold">Admin Settings</h1>
                         <Card>
                             <CardHeader>
                                <CardTitle>Payment Settings</CardTitle>
                                <CardDescription>Manage the QR code used for adding funds.</CardDescription>
                            </CardHeader>
                             <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="qr-code-url">QR Code Image URL</Label>
                                    <Input 
                                        id="qr-code-url"
                                        value={qrCodeUrl}
                                        onChange={(e) => setQrCodeUrl(e.target.value)}
                                        placeholder="https://example.com/your-qr-code.png"
                                    />
                                    <p className="text-sm text-muted-foreground">
                                        This image will be displayed on the "Add Funds" page.
                                    </p>
                                </div>
                            </CardContent>
                         </Card>

                         <Card>
                             <CardHeader>
                                <CardTitle>Order Settings</CardTitle>
                                <CardDescription>Configure limits and other order-related settings.</CardDescription>
                            </CardHeader>
                             <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="daily-limit">Daily Order Limit</Label>
                                    <Input 
                                        id="daily-limit"
                                        type="number"
                                        value={dailyOrderLimit}
                                        onChange={(e) => setDailyOrderLimit(Number(e.target.value))}
                                    />
                                    <p className="text-sm text-muted-foreground">
                                       Set the maximum number of orders that can be placed per day.
                                    </p>
                                </div>
                            </CardContent>
                         </Card>
                         
                         <Button onClick={handleSaveSettings} disabled={isSaving}>
                            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save All Settings
                        </Button>
                    </div>
                </div>
            </main>
        </div>
    );
}


    