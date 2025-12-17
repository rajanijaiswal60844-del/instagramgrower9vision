
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { AuthForm } from '@/components/auth/auth-form';
import { ThemeToggle } from '@/components/theme-toggle';
import { Instagram } from 'lucide-react';
import { Skeleton } from "@/components/ui/skeleton";

export default function LoginPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.push("/home");
    }
  }, [user, loading, router]);

  if (loading || user) {
    return (
       <div className="flex flex-col justify-center items-center p-4 min-h-screen">
        <div className="absolute top-4 right-4 z-20">
          <ThemeToggle />
        </div>
        <div className="z-10 w-full max-w-md space-y-8">
            <div className="text-center mb-10">
                <div className="inline-block p-4 bg-white/20 rounded-full mb-4">
                    <Instagram className="h-12 w-12 text-gray-800 dark:text-white" />
                </div>
                <h1 className="text-5xl font-bold text-gray-800 dark:text-white">Instagram</h1>
                <p className="text-gray-600 dark:text-gray-300 mt-2">The best place to boost your social presence.</p>
            </div>
            <Skeleton className="h-96 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
        <div className="absolute top-4 right-4 z-20">
            <ThemeToggle />
        </div>
        <div className="w-full max-w-md">
            <div className="relative z-10 text-center mb-10">
                <div className="inline-block p-4 bg-white/20 rounded-full mb-4">
                    <Instagram className="h-12 w-12 text-gray-800 dark:text-white" />
                </div>
                <h1 className="text-5xl font-bold text-gray-800 dark:text-white">Instagram</h1>
                <p className="text-gray-600 dark:text-gray-300 mt-2">The best place to boost your social presence.</p>
            </div>
            <div className="relative z-10">
              <AuthForm />
            </div>
        </div>
    </div>
  );
}

