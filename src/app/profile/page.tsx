
"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Mail, Phone, Heart } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";

export default function ProfilePage() {
  const { user, userProfile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading || !user || !userProfile) {
    return (
       <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg">
          <div className="container mx-auto flex h-20 items-center justify-between px-4 sm:px-6 lg:px-8">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </header>
        <main className="flex-1 container mx-auto p-4 sm:p-6 lg:p-8">
            <div className="max-w-4xl mx-auto">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-10 w-48" />
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex items-center space-x-4">
                            <Skeleton className="h-24 w-24 rounded-full" />
                            <div className="space-y-2">
                                <Skeleton className="h-6 w-40" />
                                <Skeleton className="h-5 w-56" />
                            </div>
                        </div>
                        <div className="space-y-4">
                            <Skeleton className="h-8 w-full" />
                            <Skeleton className="h-8 w-full" />
                            <Skeleton className="h-8 w-full" />
                        </div>
                    </CardContent>
                </Card>
            </div>
        </main>
      </div>
    );
  }
  
  const getInitials = (name: string | null) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  }

  return (
    <div className="flex min-h-screen flex-col bg-muted/40">
        <PageHeader />
        <main className="flex-1 container mx-auto py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                 <Card className="shadow-2xl shadow-primary/10 border border-primary/20 bg-card/80 backdrop-blur-lg">
                    <CardHeader className="border-b border-primary/20 p-6">
                        <CardTitle className="font-headline text-3xl font-bold">Your Profile</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 md:p-8 space-y-8">
                        <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6">
                             <Avatar className="h-28 w-28 border-4 border-primary/50">
                                <AvatarImage src={user.photoURL ?? ''} alt={userProfile.name} />
                                <AvatarFallback className="text-4xl font-bold">{getInitials(userProfile.name)}</AvatarFallback>
                            </Avatar>
                            <div className="text-center sm:text-left">
                                <h2 className="text-3xl font-bold text-foreground">{userProfile.name}</h2>
                                <p className="text-lg text-muted-foreground">{userProfile.email}</p>
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-primary/20">
                            <div className="flex items-center space-x-4">
                                <User className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Full Name</p>
                                    <p className="font-semibold text-lg text-foreground">{userProfile.name}</p>
                                </div>
                            </div>
                             <div className="flex items-center space-x-4">
                                <Mail className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Email Address</p>
                                    <p className="font-semibold text-lg text-foreground">{userProfile.email}</p>
                                </div>
                            </div>
                             <div className="flex items-center space-x-4">
                                <Phone className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Phone Number</p>
                                    <p className="font-semibold text-lg text-foreground">{userProfile.phone}</p>
                                </div>
                            </div>
                            <div className="flex items-center space-x-4">
                                <Heart className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Interests</p>
                                    <p className="font-semibold text-lg text-foreground capitalize">{userProfile.interests}</p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                 </Card>
            </div>
        </main>
    </div>
  );
}
