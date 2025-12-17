
"use client";

import type { User } from "firebase/auth";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignout,
  updateProfile,
} from "firebase/auth";
import { useRouter } from "next/navigation";
import { doc, getDoc, setDoc, getFirestore, onSnapshot, collection, query, where, getDocs } from "firebase/firestore";
import { useFirebase } from "@/firebase";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  interests: string;
  balance: number;
  creationDate: string;
  referralCode: string;
  referralEarnings: number;
  referredBy?: string; // UID of the user who referred this person
}

// Type for the data passed to the signUp function
export interface SignUpData {
    name: string;
    email: string;
    password: string;
    interests: string;
    phone: string;
    referralCode?: string;
}


interface AuthContextType {
  user: User | null;
  loading: boolean;
  userProfile: UserProfile | null;
  signUp: (data: SignUpData) => Promise<any>;
  signIn: (email: string, password: string) => Promise<any>;
  signOut: () => Promise<any>;
  sendPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper to generate a random referral code
const generateReferralCode = (length = 8) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};


export function AuthProvider({ children }: { children: ReactNode }) {
  const { auth, firestore } = useFirebase();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!auth) {
        setLoading(false);
        return;
    };
    
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user && firestore) {
        // Use onSnapshot for real-time updates of the user profile (e.g., balance)
        const userDocRef = doc(firestore, "users", user.uid);
        const unsubscribeProfile = onSnapshot(userDocRef, (doc) => {
          if (doc.exists()) {
            setUserProfile(doc.data() as UserProfile);
          } else {
            // This case might happen briefly if the user document is not created yet.
            setUserProfile(null);
          }
          setLoading(false);
        }, (error) => {
          console.error("Error fetching user profile:", error);
          setUserProfile(null);
          setLoading(false);
        });
        return () => unsubscribeProfile();
      } else {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, [auth, firestore]);

  const signUp = async (data: SignUpData) => {
    if (!auth || !firestore) throw new Error("Firebase not initialized");
    
    const { name, email, password, interests, phone, referralCode } = data;

    let referrerUid: string | undefined = undefined;

    // 1. If a referral code is provided, validate it.
    if (referralCode) {
        const usersRef = collection(firestore, "users");
        const q = query(usersRef, where("referralCode", "==", referralCode));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            throw new Error("Referral code not found.");
        }
        
        referrerUid = querySnapshot.docs[0].id;
    }

    const result = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = result.user;
    if (firebaseUser) {
      await updateProfile(firebaseUser, { displayName: name });
      const userProfileData: UserProfile = { 
        id: firebaseUser.uid,
        name, 
        email, 
        phone, 
        interests,
        balance: 0, // Initialize balance to 0
        creationDate: new Date().toISOString(),
        referralCode: generateReferralCode(),
        referralEarnings: 0,
        ...(referrerUid && { referredBy: referrerUid }),
      };
      await setDoc(doc(firestore, "users", firebaseUser.uid), userProfileData);
      
      // Manually update local state after creation
      setUserProfile(userProfileData);
      setUser({ ...firebaseUser, displayName: name } as User);
    }
    return result;
  };

  const signIn = async (email: string, password: string) => {
    if (!auth) throw new Error("Firebase not initialized");
    return signInWithEmailAndPassword(auth, email, password);
  };

  const signOut = async () => {
    if (!auth) throw new Error("Firebase not initialized");
    await firebaseSignout(auth);
    setUser(null);
    setUserProfile(null);
    router.push("/login");
  };

  const sendPasswordReset = async (email: string) => {
    if (!auth) throw new Error("Firebase not initialized");
    await sendPasswordResetEmail(auth, email);
  };

  const value = {
    user,
    loading,
    userProfile,
    signUp,
    signIn,
    signOut,
    sendPasswordReset,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

    