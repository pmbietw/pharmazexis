'use client';

import { useUser, useCollection, useFirestore, useAuth, useMemoFirebase } from '@/firebase';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { ShieldAlert, LogOut, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { signOut } from 'firebase/auth';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useUser();
  const db = useFirestore();
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const normalizedEmail = useMemo(() => user?.email?.toLowerCase() || null, [user?.email]);

  const userQuery = useMemoFirebase(() => {
    if (normalizedEmail) {
      return query(collection(db, 'users'), where('email', '==', normalizedEmail));
    }
    return null;
  }, [db, normalizedEmail]);
  
  const { data: profiles, loading: profileLoading } = useCollection(userQuery);
  
  const profile = useMemo(() => {
    if (!profiles || profiles.length === 0) return null;
    const activeProfile = profiles.find((p: any) => p.status === 'Active');
    return (activeProfile || profiles[0]) as any;
  }, [profiles]);

  useEffect(() => {
    if (!authLoading && !user && pathname !== '/login') {
      router.replace('/login');
    }
  }, [user, authLoading, router, pathname]);

  const isMasterAdmin = normalizedEmail === 'shreesh@zexiss.com';

  if (authLoading || (user && profileLoading && !isMasterAdmin)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest animate-pulse">Checking Security...</p>
      </div>
    );
  }

  if (user && !isMasterAdmin) {
    if (!profile || profile.status !== 'Active') {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
          <div className="max-w-md w-full bg-white rounded-[3rem] p-10 shadow-2xl text-center space-y-6">
            <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 mx-auto">
              <ShieldAlert className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-slate-900">Access Denied</h2>
              <p className="text-slate-500 leading-relaxed">
                नमस्ते **{profile?.displayName || user.email}**, आपका अकाउंट या तो सक्रिय नहीं है या रजिस्टर नहीं है।
              </p>
              <div className="p-4 bg-amber-50 rounded-2xl text-left space-y-2 border border-amber-100">
                <p className="text-xs font-black text-amber-600 uppercase tracking-widest">
                  Status: {profile ? profile.status : 'Record Not Found'}
                </p>
                <p className="text-xs text-amber-700">
                  अगर आप सेल्समैन हैं, तो सुनिश्चित करें कि एडमिन ने आपका ईमेल `Staff Management` में जोड़ा है।
                </p>
              </div>
            </div>
            <Button 
              variant="outline" 
              className="w-full h-12 rounded-2xl gap-2 font-bold" 
              onClick={() => {
                signOut(auth);
                router.replace('/login');
              }}
            >
              <LogOut className="w-4 h-4" /> Try with different account
            </Button>
          </div>
        </div>
      );
    }
  }

  if (!user && pathname !== '/login') return null;

  return <>{children}</>;
}
