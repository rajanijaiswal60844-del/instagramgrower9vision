
"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Mail, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";


interface Message {
    id: string;
    title: string;
    date: string;
    content: string;
    read: boolean;
}


export default function InboxPage() {
    const { user, loading } = useAuth();
    const router = useRouter();

    const [messages, setMessages] = useState<Message[]>([
        {
            id: 'welcome-message',
            title: 'Welcome to Instagram!',
            date: '2025-12-16', // Changed to a valid date format for Date object
            content: 'We are so happy to have you here. Explore our services and start growing your social media presence today!',
            read: false,
        }
    ]);

    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        }
    }, [user, loading, router]);

    if (loading || !user) {
        return <div>Loading...</div>; // Or a proper skeleton loader
    }

    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <PageHeader />
            <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                 <div className="max-w-4xl mx-auto">

                    <div className="flex justify-between items-center mb-8">
                        <h1 className="text-4xl font-bold">Inbox</h1>
                        <Button variant="destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete All Messages
                        </Button>
                    </div>

                     <Card className="shadow-2xl shadow-primary/10 border border-primary/20 bg-card/80 backdrop-blur-lg">
                        <CardHeader>
                            <CardTitle className="font-headline text-3xl font-bold">Messages</CardTitle>
                            <CardDescription>Your notifications and messages will appear here.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <Accordion type="single" collapsible className="w-full space-y-2">
                                {messages.map((message) => (
                                     <AccordionItem value={message.id} key={message.id} className="border-b">
                                        <AccordionTrigger className="font-semibold text-lg hover:no-underline py-4 px-2">
                                            <div className="flex items-center justify-between w-full">
                                                <div className="flex items-center space-x-4">
                                                    <Mail className="h-6 w-6 text-muted-foreground"/>
                                                    <span className={cn(!message.read && "font-bold")}>{message.title}</span>
                                                </div>
                                                <div className="flex items-center space-x-4">
                                                    <span className="text-sm text-muted-foreground">{new Date(message.date).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-4 px-2 text-muted-foreground">
                                           {message.content}
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                            {messages.length === 0 && (
                                <div className="flex flex-col items-center justify-center text-center py-20 h-64 bg-muted/50 rounded-lg">
                                    <Mail className="h-24 w-24 text-muted-foreground mb-4" />
                                    <h3 className="text-2xl font-bold text-foreground">Your Inbox is Empty</h3>
                                    <p className="text-muted-foreground">You have no new messages or notifications.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
