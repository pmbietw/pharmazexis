'use client';

import React, { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { 
  Loader2, 
  Users, 
  Package, 
  TrendingUp, 
  ShieldCheck, 
  AlertTriangle,
  Trophy,
  IndianRupee,
  ShoppingBag,
  Target,
  Zap
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { query, collection, where, orderBy, limit } from 'firebase/firestore';
import { StatCard } from '@/components/dashboard/StatCard';
import { Badge } from '@/components/ui/badge';
import { differenceInMonths, format } from 'date-fns';
import Link from 'next/link';

export default function RootDashboard() {
  const { user, loading: authLoading } = useUser();
  const db = useFirestore();
  
  const profileQuery = useMemoFirebase(() => {
    if (!user?.email) return null;
    return query(collection(db, 'users'), where('email', '==', user.email.toLowerCase().trim()));
  }, [db, user?.email]);
  
  const { data: profiles, loading: profileLoading } = useCollection(profileQuery);
  const profile = profiles?.[0] as any;
  
  const role = profile?.role || (user?.email === 'shreesh@zexiss.com' ? 'SUPER_ADMIN' : 'SALESMAN');
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
  const adminId = role === 'SALESMAN' ? profile?.adminId : profile?.id || user?.uid;

  const staffQuery = useMemoFirebase(() => {
    if (!profile?.id && role !== 'SUPER_ADMIN') return null;
    if (role === 'SUPER_ADMIN') return query(collection(db, 'users'), where('role', '==', 'ADMIN'));
    return query(collection(db, 'users'), where('adminId', '==', profile?.id));
  }, [db, role, profile?.id]);
  const { data: staffList } = useCollection(staffQuery);

  const productsQuery = useMemoFirebase(() => {
    if (!adminId) return null;
    return query(collection(db, 'products'), where('adminId', '==', adminId));
  }, [db, adminId]);
  const { data: products } = useCollection(productsQuery);

  const ordersQuery = useMemoFirebase(() => {
    if (!adminId && role !== 'SUPER_ADMIN') return null;
    if (role === 'SUPER_ADMIN') return query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(10));
    if (role === 'SALESMAN') return query(collection(db, 'orders'), where('salesmanId', '==', profile?.id), orderBy('createdAt', 'desc'), limit(10));
    return query(collection(db, 'orders'), where('adminId', '==', adminId), orderBy('createdAt', 'desc'), limit(10));
  }, [db, adminId, role, profile?.id]);
  const { data: orders } = useCollection(ordersQuery);

  const alerts = useMemo(() => {
    if (!products) return { lowStock: [], nearExpiry: [] };
    const lowStock = products.filter((p: any) => (p.quantity || 0) < 10);
    const nearExpiry = products.filter((p: any) => {
      if (!p.expiryDate) return false;
      try {
        const expiry = new Date(p.expiryDate);
        return differenceInMonths(expiry, new Date()) <= 3;
      } catch {
        return false;
      }
    });
    return { lowStock, nearExpiry };
  }, [products]);

  const stats = useMemo(() => {
    const totalSales = orders?.reduce((acc, curr: any) => acc + (curr.grandTotal || 0), 0) || 0;
    return { totalSales };
  }, [orders]);

  if (authLoading || profileLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <div className="text-center space-y-4">
          <Loader2 className="animate-spin text-primary w-12 h-12 mx-auto" />
          <p className="text-xs font-black uppercase tracking-widest text-slate-400">Loading Zexiss Systems...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10 animate-in fade-in duration-700 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">
            {role === 'SUPER_ADMIN' ? 'Owner Control Tower' : 
             role === 'ADMIN' ? 'Manager Panel' : 
             `Field: ${profile?.displayName || 'Executive'}`}
          </h1>
          <p className="text-slate-400 font-black text-[10px] uppercase tracking-[0.4em]">
            ZEXISS PHARMA • ENTERPRISE PRIVATE SYSTEM • {role}
          </p>
        </div>
        <div className="flex items-center gap-3 p-4 bg-white rounded-3xl shadow-sm border border-slate-100">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[9px] font-black uppercase text-slate-400">System Verified</p>
            <p className="text-sm font-bold text-slate-900">{profile?.customId || 'ZX-SECURE'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Active Team" value={staffList?.length || 0} icon={Users} colorClassName="bg-blue-50 text-blue-600" />
        <StatCard title="Inventory SKUs" value={products?.length || 0} icon={Package} colorClassName="bg-indigo-50 text-indigo-600" />
        <StatCard title="Alerts" value={alerts.lowStock.length + alerts.nearExpiry.length} icon={AlertTriangle} colorClassName="bg-red-50 text-red-600" />
        <StatCard title="Sales Value" value={`₹${stats.totalSales.toLocaleString()}`} icon={TrendingUp} colorClassName="bg-green-50 text-green-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 rounded-[3rem] border-none shadow-sm bg-white p-10 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black uppercase flex items-center gap-2 leading-none">
              <AlertTriangle className="text-red-500 w-5 h-5" /> Active Alerts
            </h3>
            <Badge variant="outline" className="text-[8px] font-black uppercase bg-red-50 text-red-500 border-red-100 px-3 h-6 rounded-lg">Real-Time Sync</Badge>
          </div>

          <div className="space-y-4">
            {alerts.lowStock.length === 0 && alerts.nearExpiry.length === 0 ? (
              <div className="bg-slate-50 rounded-[2.5rem] p-12 text-center border-2 border-dashed border-slate-200">
                <p className="text-slate-300 font-black uppercase text-xs tracking-widest">Inventory Healthy</p>
              </div>
            ) : (
              <>
                {alerts.lowStock.slice(0, 5).map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between p-6 bg-red-50 rounded-2xl border border-red-100 group hover:bg-red-100 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-red-600 font-black shadow-sm group-hover:scale-110 transition-transform">!</div>
                      <div>
                        <p className="font-bold text-slate-900 uppercase text-sm tracking-tight">{p.name}</p>
                        <p className="text-[10px] font-black text-red-400 uppercase tracking-widest mt-1">Stock Alert: {p.quantity} Units Left</p>
                      </div>
                    </div>
                    <Button asChild variant="ghost" className="text-red-600 font-black text-[10px] tracking-widest hover:bg-red-200 rounded-xl px-6">
                      <Link href="/admin/products">RESTOCK</Link>
                    </Button>
                  </div>
                ))}
              </>
            )}
          </div>
        </Card>

        <div className="space-y-8">
          <Card className="rounded-[3rem] border-none shadow-xl bg-slate-900 text-white p-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-primary/30 transition-all duration-500"></div>
            <CardHeader className="px-0 pt-0 pb-6 border-b border-white/10">
              <CardTitle className="text-lg font-black uppercase flex items-center gap-2 leading-none tracking-tight">
                <Trophy className="text-amber-400 w-5 h-5" /> Team Ranking
              </CardTitle>
            </CardHeader>
            <div className="pt-8 space-y-6">
              {(staffList || []).slice(0, 1).map((s: any) => (
                <div key={s.id} className="text-center space-y-4 animate-in zoom-in duration-500">
                  <div className="relative w-24 h-24 mx-auto">
                    <img 
                      src={s.photoURL || `https://picsum.photos/seed/${s.id}/200`} 
                      className="w-24 h-24 rounded-[2rem] border-4 border-amber-400/50 object-cover shadow-2xl" 
                      alt="Top Staff"
                    />
                    <div className="absolute -bottom-2 -right-2 bg-amber-400 text-slate-900 w-8 h-8 rounded-full flex items-center justify-center font-black shadow-lg">#1</div>
                  </div>
                  <div>
                    <h4 className="text-xl font-black uppercase leading-tight">{s.displayName}</h4>
                    <p className="text-[10px] font-bold text-amber-400 uppercase tracking-[0.2em] mt-1">Market Winner #01</p>
                  </div>
                </div>
              ))}
              {!staffList?.length && <p className="text-center opacity-30 italic text-xs py-10 uppercase font-black">Performance Data Waiting...</p>}
            </div>
          </Card>

          <Card className="rounded-[3rem] border-none shadow-sm bg-white p-8 border border-slate-50">
            <div className="space-y-6">
              <h3 className="text-xs font-black uppercase tracking-widest text-primary leading-none">Quick Actions</h3>
              <div className="grid gap-3">
                {role === 'SALESMAN' ? (
                  <>
                    <Button asChild className="h-14 rounded-2xl font-black text-xs bg-slate-900 hover:bg-slate-800 transition-all shadow-lg shadow-slate-200">
                      <Link href="/admin/salesmen/new-visit">START VISIT</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-14 rounded-2xl font-black text-xs border-slate-100 hover:bg-slate-50">
                      <Link href="/admin/orders/new">PUNCH ORDER</Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild className="h-14 rounded-2xl font-black text-xs bg-primary hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
                      <Link href="/admin/salesmen">MANAGE TEAM</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-14 rounded-2xl font-black text-xs border-slate-100 hover:bg-slate-50">
                      <Link href="/admin/reports">GENERATE REPORTS</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
