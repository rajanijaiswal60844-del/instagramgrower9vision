
"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThumbsUp, MessageCircle, Eye, Users } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";


export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  
  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);


  const dashboardHeroImage = PlaceHolderImages.find(p => p.id === 'dashboard-hero');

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

  // Logic for the long-press admin access
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);

  const handleButtonPress = () => {
    longPressTimer.current = setTimeout(() => {
        router.push('/admin');
    }, 5000); // 5 seconds
  };

  const handleButtonRelease = () => {
    if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
    }
  };


  if (loading || !user) {
    return (
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 border-b bg-background">
          <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </header>
        <main className="flex-1 container mx-auto p-4 sm:p-6 lg:p-8">
          <div className="space-y-8">
            <Skeleton className="h-[400px] w-full rounded-lg" />
            <Card>
              <CardHeader>
                <Skeleton className="h-8 w-1/2" />
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <PageHeader />
      <main className="flex-1 container mx-auto p-4 sm:p-6 lg:p-8">
        <div className="space-y-12">
          {dashboardHeroImage && (
            <div className="relative w-full h-[30rem] rounded-2xl overflow-hidden shadow-2xl shadow-primary/10 border border-primary/20">
              <Image
                src={dashboardHeroImage.imageUrl}
                alt={dashboardHeroImage.description}
                fill
                className="object-cover"
                data-ai-hint={dashboardHeroImage.imageHint}
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute bottom-0 left-0 p-8 md:p-12">
                <h2 className="font-headline text-5xl md:text-6xl font-black text-white"
                  style={{ textShadow: '0 4px 15px rgba(0,0,0,0.5)' }}>
                  Welcome, {user.displayName || user.email?.split('@')[0]}
                </h2>
                <p className="mt-4 text-xl text-gray-200">Your personalized space awaits.</p>
              </div>
            </div>
          )}
          
          <div className="max-w-2xl mx-auto">
              <h1 className="text-4xl font-bold text-center mb-8">Place an Order</h1>
                <Accordion type="single" collapsible className="w-full space-y-4" defaultValue={typeof window !== 'undefined' ? window.location.hash.substring(1) : ''}>
                  {services.map((service) => {
                      const isCommentsButton = service.value === 'comments';
                      const triggerProps = isCommentsButton ? {
                          onMouseDown: handleButtonPress,
                          onMouseUp: handleButtonRelease,
                          onTouchStart: handleButtonPress,
                          onTouchEnd: handleButtonRelease,
                      } : {};
                      
                      return (
                        <AccordionItem value={service.value} key={service.value} id={service.value} className="bg-card/80 backdrop-blur-lg border border-primary/20 rounded-2xl shadow-lg shadow-primary/10 overflow-hidden">
                            <AccordionTrigger {...triggerProps} className="p-6 text-xl font-bold hover:no-underline">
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
                      )
                  })}
              </Accordion>
          </div>
        </div>
      </main>
    </div>
  );
}
