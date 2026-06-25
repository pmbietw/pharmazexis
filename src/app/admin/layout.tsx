'use client';

import React from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { Search, Bell, ShieldCheck, Hash, UserCircle, Globe, Zap } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import Image from 'next/image';
import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const db = useFirestore();
  
  const profileQuery = useMemoFirebase(() => {
    if (!user?.email) return null;
    return query(collection(db, 'users'), where('email', '==', user.email.toLowerCase().trim()));
  }, [db, user?.email]);
  
  const { data: profiles } = useCollection(profileQuery);
  const profile = profiles?.[0] as any;

  return (
    <AuthGuard>
      <div className="flex h-screen bg-white overflow-hidden font-body">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <header className="h-24 bg-white/80 backdrop-blur-md border-b flex items-center justify-between px-10 z-10 shrink-0">
            <div className="flex-1 max-w-xl">
              <div className="relative group">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                <Input 
                  placeholder="Global Search (Orders, Meds, Fleet)..." 
                  className="pl-12 h-12 bg-slate-50 border-none rounded-2xl focus-visible:ring-blue-600/20 font-bold"
                />
              </div>
            </div>
            <div className="flex items-center gap-8">
              <Link href="/" className="p-3 rounded-2xl hover:bg-slate-50 text-slate-500 hover:text-blue-600 transition-all flex items-center gap-2">
                <Globe className="w-5 h-5" />
                <span className="text-[10px] font-black uppercase hidden lg:block">Zexiss Home</span>
              </Link>
              <button className="p-3 rounded-2xl hover:bg-slate-50 relative group transition-all">
                <Bell className="w-5 h-5 text-slate-500 group-hover:text-blue-600" />
                <span className="absolute top-3.5 right-3.5 w-2 bg-red-500 h-2 rounded-full border-2 border-white shadow-sm"></span>
              </button>
              <div className="flex items-center gap-4 border-l pl-8">
                <div className="text-right">
                  <div className="flex items-center gap-2 justify-end">
                    <p className="text-sm font-black text-slate-900 uppercase tracking-tighter">{profile?.displayName || user?.email?.split('@')[0]}</p>
                    <Badge variant="outline" className="text-[8px] font-black uppercase h-5 px-1.5 border-blue-600/20 text-blue-600 bg-blue-600/5">
                      <Zap className="w-2 h-2 mr-1" /> {profile?.customId || 'ZX-LIVE'}
                    </Badge>
                  </div>
                  <p className="text-[9px] font-black text-blue-600 uppercase tracking-[0.2em] mt-1.5 flex items-center justify-end gap-1">
                    <ShieldCheck className="w-3 h-3" /> {profile?.role || (user?.email === 'shreesh@zexiss.com' ? 'SUPER_ADMIN' : 'MEMBER')}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-white shadow-lg overflow-hidden border-2 border-white relative">
                   {profile?.photoURL ? (
                     <Image src={profile.photoURL} alt="Profile" fill className="object-cover" />
                   ) : (
                     <UserCircle className="w-6 h-6" />
                   )}
                </div>
              </div>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto p-10 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:24px_24px]">
            <div className="max-w-7xl mx-auto pb-32">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
