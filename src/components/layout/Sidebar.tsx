"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  LogOut, 
  ChevronRight, 
  PlusCircle, 
  ShieldCheck, 
  Pill, 
  MapPin,
  ClipboardList,
  FileText,
  IndianRupee,
  Navigation,
  Globe,
  Settings
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useAuth } from '@/firebase';

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const db = useFirestore();
  const auth = useAuth();
  
  const profileQuery = useMemoFirebase(() => {
    if (!user?.email) return null;
    return query(collection(db, 'users'), where('email', '==', user.email.toLowerCase().trim()));
  }, [db, user?.email]);
  
  const { data: profiles } = useCollection(profileQuery);
  const profile = profiles?.[0] as any;
  
  const isMasterAdmin = user?.email === 'shreesh@zexiss.com' || profile?.role === 'SUPER_ADMIN';
  const role = isMasterAdmin ? 'SUPER_ADMIN' : (profile?.role || 'SALESMAN');

  const menuItems = [
    { name: 'Global Command', icon: LayoutDashboard, href: '/admin', roles: ['SUPER_ADMIN'] },
    { name: 'Manager Panel', icon: LayoutDashboard, href: '/admin', roles: ['ADMIN'] },
    { name: 'Field Dashboard', icon: LayoutDashboard, href: '/admin', roles: ['SALESMAN'] },
    { name: 'Admins & Branch', icon: ShieldCheck, href: '/admin/salesmen', roles: ['SUPER_ADMIN'] },
    { name: 'Team Directory', icon: Users, href: '/admin/salesmen', roles: ['ADMIN'] },
    { name: 'Global Inventory', icon: Package, href: '/admin/products', roles: ['SUPER_ADMIN', 'ADMIN'] },
    { name: 'Digital Catalogue', icon: Package, href: '/admin/products', roles: ['SALESMAN'] },
    { name: 'Start Visit', icon: MapPin, href: '/admin/salesmen/new-visit', roles: ['SALESMAN'] },
    { name: 'Punch Order', icon: PlusCircle, href: '/admin/orders/new', roles: ['SALESMAN'] },
    { name: 'Daily DCR', icon: ClipboardList, href: '/admin/salesmen/daily-reports', roles: ['SALESMAN'] },
    { name: 'Force GPS', icon: Navigation, href: '/admin/gps', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { name: 'Evidence Log', icon: MapPin, href: '/admin/visits', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { name: 'Tax Invoices', icon: IndianRupee, href: '/admin/orders', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { name: 'BI Intelligence', icon: FileText, href: '/admin/reports', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { name: 'Dynamic Site', icon: Globe, href: '/', roles: ['SUPER_ADMIN', 'ADMIN'] },
  ].filter(item => item.roles.includes(role));

  return (
    <div className="flex flex-col h-full w-72 bg-white border-r border-slate-100 shrink-0">
      <div className="p-8 flex items-center gap-3 group">
        <div className="relative w-12 h-12 flex items-center justify-center bg-blue-600 rounded-2xl shadow-xl transition-all group-hover:scale-110">
           <Pill className="text-white w-7 h-7 absolute -rotate-12" />
           <span className="text-2xl font-black text-white relative z-10">Z</span>
        </div>
        <div>
          <h1 className="text-xl font-headline font-black text-slate-900 leading-none tracking-tighter uppercase">ZEXISS</h1>
          <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-1">Enterprise ERP</p>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.name} href={item.href} className={cn(
              "group flex items-center justify-between px-4 py-3.5 rounded-2xl text-sm font-bold transition-all",
              isActive ? "bg-blue-600 text-white shadow-lg shadow-blue-200" : "text-slate-500 hover:bg-slate-50 hover:text-blue-600"
            )}>
              <div className="flex items-center gap-4">
                <item.icon className={cn("w-5 h-5", isActive ? "text-white" : "text-slate-400 group-hover:text-blue-600")} />
                {item.name}
              </div>
              {isActive && <ChevronRight className="w-4 h-4 opacity-50" />}
            </Link>
          );
        })}
      </nav>

      <div className="p-6">
        <div className="p-5 bg-slate-50 rounded-[2.5rem] space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-600 font-bold text-xs uppercase overflow-hidden border-2 border-white shadow-sm">
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt="User" className="w-full h-full object-cover" />
              ) : (
                user?.email?.[0]?.toUpperCase()
              )}
            </div>
            <div className="min-w-0 text-left">
              <p className="text-xs font-black truncate text-slate-900 uppercase">{profile?.displayName || user?.email?.split('@')[0]}</p>
              <p className="text-[9px] text-blue-600 uppercase font-black tracking-widest">{profile?.customId || role}</p>
            </div>
          </div>
          <button 
            onClick={() => signOut(auth)}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-white rounded-xl text-red-600 text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-red-50 transition-colors border border-red-50"
          >
            <LogOut className="w-4 h-4" /> Terminate Session
          </button>
        </div>
      </div>
    </div>
  );
}
