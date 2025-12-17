
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ThumbsUp, MessageCircle, Eye, Users } from 'lucide-react';
import Link from 'next/link';
import { motion } from "framer-motion";


export default function OrderPage() {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);
    
    if (loading || !user) {
        return <div>Loading...</div>; // Or a proper skeleton loader
    }

    const services = [
        {
            value: "followers",
            title: "Get Followers",
            description: "Order new get followers for your content.",
            icon: <Users className="h-6 w-6 text-primary" />,
            href: "/order/followers"
        },
        {
            value: "likes",
            title: "Get Likes",
            description: "Order new get likes for your content.",
            icon: <ThumbsUp className="h-6 w-6 text-primary" />,
            href: "/order/likes"
        },
        {
            value: "comments",
            title: "Get Comments",
            description: "Order new get comments for your content.",
            icon: <MessageCircle className="h-6 w-6 text-primary" />,
            href: "/order/comments"
        },
        {
            value: "views",
            title: "Get Views",
            description: "Order new get views for your content.",
            icon: <Eye className="h-6 w-6 text-primary" />,
            href: "/order/views"
        },
    ];

    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <PageHeader />
            <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl mx-auto">
                    <h1 className="text-4xl font-bold text-center mb-8">Place an Order</h1>
                     <Accordion type="single" collapsible className="w-full space-y-4" defaultValue={typeof window !== 'undefined' ? window.location.hash.substring(1) : ''}>
                        {services.map((service) => (
                            <AccordionItem value={service.value} key={service.value} id={service.value} className="bg-card/80 backdrop-blur-lg border border-primary/20 rounded-2xl shadow-lg shadow-primary/10 overflow-hidden">
                                <AccordionTrigger className="p-6 text-xl font-bold hover:no-underline">
                                    <div className="flex items-center space-x-4">
                                        {service.icon}
                                        <span>{service.title}</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-6 pb-6">
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.5, ease: "easeOut" }}
                                    >
                                        <p className="text-muted-foreground mb-4">{service.description}</p>
                                        <Link href={service.href}>
                                            <Button className="w-full" size="lg">Proceed</Button>
                                        </Link>
                                    </motion.div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </main>
        </div>
    );
}
