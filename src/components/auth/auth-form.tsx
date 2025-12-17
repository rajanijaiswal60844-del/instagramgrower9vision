
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Mail, Lock, User as UserIcon, Heart, Phone, Gift } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";


const signUpSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }),
  phone: z.string().min(10, { message: "Please enter a valid phone number." }),
  password: z.string().min(8, { message: "Password must be at least 8 characters." }),
  interests: z.string().min(3, { message: "Please list at least one interest." }),
  referralCode: z.string().optional(),
});

const signInSchema = z.object({
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(1, { message: "Password is required." }),
});

const passwordResetSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
});


export function AuthForm() {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const { signUp, signIn, sendPasswordReset } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [resetEmail, setResetEmail] = useState("");
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  const form = useForm({
    resolver: zodResolver(isLogin ? signInSchema : signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      interests: "",
      referralCode: "",
    },
  });


  const onSubmit = async (values: z.infer<typeof signUpSchema | typeof signInSchema>) => {
    setIsLoading(true);
    try {
      if (isLogin) {
        await signIn(values.email, values.password);
      } else {
        const signUpValues = values as z.infer<typeof signUpSchema>;
        await signUp(signUpValues);
      }
      router.push("/home");
    } catch (error: any) {
        let description = "An unexpected error occurred. Please try again.";
        if (isLogin) {
            if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
                description = "Invalid email or password. Please check your credentials and try again.";
            } else {
                description = error.message;
            }
        } else {
            if (error.code === 'auth/email-already-in-use') {
                description = "This email is already in use. Please try signing in.";
            } else if (error.message === 'Referral code not found.') {
                description = "The referral code you entered is not valid. Please check it or leave it blank."
            }
            else {
                description = error.message;
            }
        }
      toast({
        variant: "destructive",
        title: "Authentication Failed",
        description: description,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    try {
      const parsed = passwordResetSchema.safeParse({ email: resetEmail });
      if (!parsed.success) {
        toast({
          variant: "destructive",
          title: "Invalid Email",
          description: parsed.error.errors[0].message,
        });
        return;
      }

      setIsLoading(true);
      await sendPasswordReset(resetEmail);
      toast({
        title: "Password Reset Email Sent",
        description: `If an account exists for ${resetEmail}, you will receive a password reset link.`,
      });
      setIsResetDialogOpen(false);
      setResetEmail("");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error Sending Reset Email",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleForm = () => {
    setIsLogin(!isLogin);
    form.reset();
  };
  
  const formTitle = isLogin ? "Welcome Back" : "Create an Account";
  const formDescription = isLogin ? "Sign in to continue to your dashboard." : "Join us and explore what's new.";


  return (
    <Card className="w-full max-w-md bg-white/10 dark:bg-slate-900/10 backdrop-blur-xl shadow-2xl border-white/20 dark:border-slate-800/50">
      <CardHeader className="text-center">
        <CardTitle className="font-bold text-2xl text-gray-800 dark:text-white transition-all">
          {formTitle}
          </CardTitle>
        <CardDescription className="text-gray-600 dark:text-gray-300">{formDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {!isLogin && (
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-300" />
                        <Input placeholder="John Doe" {...field} disabled={isLoading} className="pl-10 bg-white/20 dark:bg-slate-800/30 border-gray-300/50 dark:border-slate-700/50 text-gray-800 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400" />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-300" />
                        <Input placeholder="name@example.com" {...field} disabled={isLoading} className="pl-10 bg-white/20 dark:bg-slate-800/30 border-gray-300/50 dark:border-slate-700/50 text-gray-800 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400" />
                      </div>
                    </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

             {!isLogin && (
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-300" />
                        <Input placeholder="Phone Number" {...field} disabled={isLoading} className="pl-10 bg-white/20 dark:bg-slate-800/30 border-gray-300/50 dark:border-slate-700/50 text-gray-800 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400" />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-300" />
                        <Input type="password" placeholder="••••••••" {...field} disabled={isLoading} className="pl-10 bg-white/20 dark:bg-slate-800/30 border-gray-300/50 dark:border-slate-700/50 text-gray-800 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400" />
                      </div>
                    </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {isLogin && (
                <div className="flex justify-end">
                    <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
                        <AlertDialogTrigger asChild>
                            <Button variant="link" className="px-0 text-sm h-auto text-gray-600 dark:text-gray-300 font-normal">Forgot Password?</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Reset Your Password</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Enter your email address below and we'll send you a link to reset your password.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="space-y-2">
                                <Label htmlFor="reset-email">Email Address</Label>
                                <Input 
                                    id="reset-email" 
                                    placeholder="name@example.com" 
                                    value={resetEmail}
                                    onChange={(e) => setResetEmail(e.target.value)}
                                    disabled={isLoading}
                                />
                            </div>
                            <AlertDialogFooter>
                                <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handlePasswordReset} disabled={isLoading}>
                                    {isLoading ? "Sending..." : "Send Reset Link"}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            )}
            {!isLogin && (
              <>
                <FormField
                  control={form.control}
                  name="interests"
                  render={({ field }) => (
                    <FormItem>
                    <FormControl>
                        <div className="relative">
                          <Heart className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-300" />
                          <Input placeholder="e.g., AI, design, startups" {...field} disabled={isLoading} className="pl-10 bg-white/20 dark:bg-slate-800/30 border-gray-300/50 dark:border-slate-700/50 text-gray-800 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="referralCode"
                  render={({ field }) => (
                    <FormItem>
                    <FormControl>
                        <div className="relative">
                          <Gift className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-300" />
                          <Input placeholder="Referral Code (Optional)" {...field} disabled={isLoading} className="pl-10 bg-white/20 dark:bg-slate-800/30 border-gray-300/50 dark:border-slate-700/50 text-gray-800 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
            <Button type="submit" className="w-full font-bold text-base py-6 transition-all duration-300 shadow-lg" disabled={isLoading}>
              {isLoading ? "Processing..." : (isLogin ? "Sign In" : "Sign Up")}
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="flex justify-center pt-6">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {isLogin ? "Don't have an account?" : "Already have an account?"}
          <Button variant="link" onClick={toggleForm} className="font-semibold text-gray-800 dark:text-white">
            {isLogin ? "Sign up" : "Sign in"}
          </Button>
        </p>
      </CardFooter>
    </Card>
  );
}
