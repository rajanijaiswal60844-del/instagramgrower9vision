
"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef, FormEvent } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LifeBuoy, User, Mail, FileText, MessageSquare, HelpCircle, Bot, Send, UserCircle, CornerDownLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { supportChat, type SupportChatInput } from "@/ai/flows/support-chat-flow";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";


const faqItems = [
    {
        id: "faq-1",
        question: "How do I add funds to my wallet?",
        answer: "Navigate to the 'Wallet' page from the menu. Click the 'Add Funds' button. You will see a QR code to make a payment. After paying, you must submit the form on that page with the exact amount you paid and the transaction ID from your payment app. Your balance will be updated after an admin approves the request."
    },
    {
        id: "faq-2",
        question: "How long does it take for my fund request to be approved?",
        answer: "Fund requests are manually reviewed and approved by our admin team. This typically takes a few hours, but can sometimes be quicker. You will see the updated balance in your wallet as soon as it's approved."
    },
    {
        id: "faq-3",
        question: "What does an order 'processing' status mean?",
        answer: "When your order status is 'processing', it means we have received your order and our team is actively working on fulfilling it. You can check the 'Your Orders' page for status updates."
    },
    {
        id: "faq-4",
        question: "How does the referral system work?",
        answer: "On the 'Referrals' page, you'll find your unique referral code. Share this code with friends. When they sign up using your code, you will earn a commission from their purchases. Your total earnings are displayed on the referrals page."
    }
];

interface ChatMessage {
    role: 'user' | 'bot';
    content: string;
}


export default function SupportPage() {
    const { user, loading, userProfile } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    // AI Chat state
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [chatInput, setChatInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const chatContainerRef = useRef<HTMLDivElement>(null);


    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        }
    }, [user, loading, router]);
    
    const handleContactFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        toast({
            title: "Message Sent!",
            description: "Our support team has received your message and will get back to you shortly.",
        });
        // In a real app, you would handle form submission here (e.g., send an email or save to a database)
    }

     // Auto-scroll chat to the bottom
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatHistory]);


    const handleChatSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!chatInput.trim() || isThinking) return;

        const newUserMessage: ChatMessage = { role: 'user', content: chatInput };
        setChatHistory(prev => [...prev, newUserMessage]);
        setChatInput('');
        setIsThinking(true);

        const botMessage: ChatMessage = { role: 'bot', content: '' };
        setChatHistory(prev => [...prev, botMessage]);
        
        try {
            await supportChat(
                { message: chatInput },
                {
                    onUpdate: (chunk) => {
                         setChatHistory(prev => {
                            const lastMessage = prev[prev.length - 1];
                            if (lastMessage && lastMessage.role === 'bot') {
                                const updatedMessage = { ...lastMessage, content: lastMessage.content + chunk };
                                return [...prev.slice(0, -1), updatedMessage];
                            }
                            return prev;
                        });
                    }
                }
            );
        } catch (error) {
            console.error("Error with AI chat:", error);
             setChatHistory(prev => {
                const lastMessage = prev[prev.length - 1];
                if (lastMessage && lastMessage.role === 'bot') {
                    const updatedMessage = { ...lastMessage, content: "Sorry, I'm having trouble connecting right now. Please try again later." };
                    return [...prev.slice(0, -1), updatedMessage];
                }
                return prev;
            });
        } finally {
            setIsThinking(false);
        }
    };


    if (loading || !user) {
        return <div>Loading...</div>;
    }

    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <PageHeader />
            <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                 <div className="max-w-4xl mx-auto space-y-8">
                    <div className="text-center space-y-4">
                        <div className="inline-block p-4 bg-primary/10 rounded-full">
                            <LifeBuoy className="h-10 w-10 text-primary" />
                        </div>
                        <h1 className="text-4xl font-bold">Support Center</h1>
                        <p className="text-muted-foreground">Find answers to common questions or contact our team directly.</p>
                    </div>
                    
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Bot />
                                Chat with our AI Assistant
                            </CardTitle>
                             <CardDescription>Get instant answers to your questions.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[400px] flex flex-col">
                                <ScrollArea className="flex-1 p-4 border rounded-lg bg-muted/50" ref={chatContainerRef}>
                                    <div className="space-y-4">
                                        {chatHistory.map((msg, index) => (
                                            <div key={index} className={cn("flex items-start gap-3", msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                                                {msg.role === 'bot' && (
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                                                    </Avatar>
                                                )}
                                                <div className={cn(
                                                    "max-w-xs md:max-w-md rounded-lg px-4 py-2 text-sm",
                                                    msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-background'
                                                )}>
                                                    <p>{msg.content}</p>
                                                </div>
                                                 {msg.role === 'user' && (
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarFallback><UserCircle className="h-5 w-5"/></AvatarFallback>
                                                    </Avatar>
                                                )}
                                            </div>
                                        ))}
                                         {isThinking && chatHistory[chatHistory.length - 1]?.role === 'bot' && chatHistory[chatHistory.length - 1]?.content === '' &&(
                                            <div className="flex items-start gap-3 justify-start">
                                                <Avatar className="h-8 w-8">
                                                     <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                                                </Avatar>
                                                <div className="bg-background rounded-lg px-4 py-2 text-sm flex items-center space-x-2">
                                                    <span className="animate-pulse">.</span>
                                                    <span className="animate-pulse [animation-delay:0.2s]">.</span>
                                                    <span className="animate-pulse [animation-delay:0.4s]">.</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                                <form onSubmit={handleChatSubmit} className="mt-4 flex items-center gap-2">
                                     <div className="relative flex-1">
                                        <Input 
                                            value={chatInput}
                                            onChange={e => setChatInput(e.target.value)}
                                            placeholder="Ask a question..."
                                            className="pr-10"
                                            disabled={isThinking}
                                        />
                                        <button 
                                            type="button" 
                                            onClick={() => setChatInput(prev => prev + " How do I add funds?")} 
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground bg-muted p-1 rounded hover:bg-muted/80"
                                            disabled={isThinking}
                                        >
                                            <CornerDownLeft className="h-3 w-3 inline-block mr-1"/>
                                            Add Funds?
                                        </button>
                                     </div>
                                    <Button type="submit" size="icon" disabled={isThinking || !chatInput.trim()}>
                                        <Send className="h-4 w-4" />
                                    </Button>
                                </form>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <HelpCircle />
                                Frequently Asked Questions
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                             <Accordion type="single" collapsible className="w-full">
                                {faqItems.map((item) => (
                                    <AccordionItem value={item.id} key={item.id}>
                                        <AccordionTrigger>{item.question}</AccordionTrigger>
                                        <AccordionContent className="text-muted-foreground">
                                            {item.answer}
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        </CardContent>
                    </Card>


                    <Card className="shadow-2xl shadow-primary/10 border border-primary/20 bg-card/80 backdrop-blur-lg">
                         <CardHeader>
                            <CardTitle className="font-headline text-3xl font-bold">Still need help?</CardTitle>
                            <CardDescription>Please fill out the form below to contact our human support team.</CardDescription>
                        </CardHeader>
                         <CardContent>
                             <form onSubmit={handleContactFormSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="name"><User className="inline-block mr-2 h-4 w-4"/>Name</Label>
                                        <Input id="name" defaultValue={userProfile?.name ?? ""} placeholder="Your Name" required/>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email"><Mail className="inline-block mr-2 h-4 w-4"/>Email</Label>
                                        <Input id="email" type="email" defaultValue={userProfile?.email ?? ""} placeholder="your@email.com" required/>
                                    </div>
                                </div>
                                 <div className="space-y-2">
                                    <Label htmlFor="subject"><FileText className="inline-block mr-2 h-4 w-4"/>Subject</Label>
                                    <Input id="subject" placeholder="e.g., Issue with my order" required/>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="message"><MessageSquare className="inline-block mr-2 h-4 w-4"/>Message</Label>
                                    <Textarea id="message" placeholder="Please describe your issue in detail..." required rows={5}/>
                                </div>
                                <Button type="submit" className="w-full">Send Message</Button>
                            </form>
                         </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
