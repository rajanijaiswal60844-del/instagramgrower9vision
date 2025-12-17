"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SplashScreen } from "@/components/auth/splash-screen";

export default function Home() {
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
    const redirectTimer = setTimeout(() => {
      router.push("/login");
    }, 3000); // Total splash screen time before redirect

    return () => clearTimeout(redirectTimer);
  }, [router]);
  
  if (!isMounted) {
    return null;
  }

  return <SplashScreen />;
}
