
"use client";

import { UserNav } from "@/components/auth/user-nav";
import Link from "next/link";
import { Instagram } from 'lucide-react';
import { ThemeToggle } from "../theme-toggle";

export function PageHeader() {
    return (
        <header className="sticky top-0 z-40 border-b border-primary/10 bg-background/80 backdrop-blur-lg">
            <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
                <Link href="/home" className="flex items-center gap-2">
                    <Instagram className="h-6 w-6" />
                    <h1 className="text-xl font-bold cursor-pointer">Instagram</h1>
                </Link>
                <div className="flex items-center gap-4">
                    <ThemeToggle />
                    <UserNav />
                </div>
            </div>
        </header>
    );
}
