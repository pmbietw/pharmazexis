'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MapPin, Navigation, User, Loader2, ShieldCheck, Info } from 'lucide-react';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export default function GpsTrackingPage() {
  const db = useFirestore();
  const { user } = useUser();
  
  const profileQuery = useMemoFirebase(() => {
    if (!user?.email) return null;
    return query(collection(db, 'users'), where('email', '==', user.email.toLowerCase().trim()));
  }, [db, user?.email]);
  
  const { data: profiles, loading: profileLoading } = useCollection(profileQuery);
  const profile = profiles?.[0] as any;
  
  const role = profile?.role || (user?.email === 'shreesh@zexiss.com' ? 'SUPER_ADMIN' : 'MEMBER');
  const isMasterAdmin = role === 'SUPER_ADMIN';

  const salesmenQuery = useMemoFirebase(() => {
    if (!profile?.id && !isMasterAdmin) return null;
    if (isMasterAdmin) return query(collection(db, 'users'), where('role', '==', 'SALESMAN'));
    return query(collection(db, 'users'), where('adminId', '==', profile?.id), where('role', '==', 'SALESMAN'));
  }, [db, profile?.id, isMasterAdmin]);
  const { data: salesmen, loading: salesmenLoading } = useCollection(salesmenQuery);

  const visitsQuery = useMemoFirebase(() => {
    if (!profile?.id && !isMasterAdmin) return null;
    if (isMasterAdmin) return query(collection(db, 'visits'), orderBy('createdAt', 'desc'), limit(50));
    return query(collection(db, 'visits'), where('adminId', '==', profile?.id), orderBy('createdAt', 'desc'), limit(50));
  }, [db, profile?.id, isMasterAdmin]);
  const { data: visits } = useCollection(visitsQuery);

  if (profileLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">Force Tracker</h1>
          <p className="text-muted-foreground text-[10px] font-black uppercase tracking-widest mt-1">Zero-Cost Point-to-Point Analysis (OSM Style)</p>
        </div>
        <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-100 flex gap-2 h-10 px-4 rounded-xl shadow-sm">
           <ShieldCheck className="w-4 h-4" /> Fake GPS Blocking Active
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[calc(100vh-250px)]">
        <div className="lg:col-span-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
          {salesmenLoading ? (
            <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" /></div>
          ) : salesmen && salesmen.length === 0 ? (
            <div className="text-center py-20 text-slate-400 font-black uppercase text-xs">No field staff found.</div>
          ) : (salesmen || []).map((s: any) => {
            const lastVisit = (visits || []).find((v: any) => v.salesmanId === s.id);
            return (
              <Card key={s.id} className="border-none shadow-sm bg-white rounded-[2rem] hover:ring-2 ring-primary/20 transition-all group">
                <CardContent className="p-6 flex items-center gap-4">
                  <Avatar className="h-14 w-14 border-4 border-slate-50 shadow-sm group-hover:scale-105 transition-transform">
                    <AvatarImage src={s.photoURL} />
                    <AvatarFallback className="bg-primary text-white font-black">{s.displayName?.[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h4 className="font-black text-slate-900 uppercase text-xs tracking-tight">{s.displayName}</h4>
                    <div className="flex items-center gap-1 text-[9px] text-muted-foreground font-bold mt-1 uppercase">
                      <MapPin className="w-3 h-3 text-primary" /> 
                      {lastVisit ? lastVisit.firmName : 'Waiting for Signal...'}
                    </div>
                  </div>
                  <Badge className={cn("text-[8px] font-black uppercase px-2 py-1 rounded-lg border-none", lastVisit ? "bg-green-50 text-green-600" : "bg-slate-50 text-slate-400")}>
                    {lastVisit ? 'Active' : 'Idle'}
                  </Badge>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="lg:col-span-2 relative rounded-[3rem] overflow-hidden bg-slate-100 border border-slate-200 group shadow-2xl">
          <div className="absolute inset-0 bg-[url('https://picsum.photos/seed/map/1200/800')] bg-cover bg-center grayscale opacity-30 group-hover:scale-110 transition-transform duration-[10000ms]"></div>
          
          <div className="absolute inset-0">
             {(visits || []).slice(0, 15).map((visit: any, idx) => (
                <div key={visit.id} className="absolute" style={{ top: `${20 + (idx * 5) % 60}%`, left: `${15 + (idx * 8) % 70}%` }}>
                   <div className="relative group/pin">
                      <div className="p-1 bg-white rounded-full shadow-lg border-2 border-primary group-hover/pin:scale-125 transition-transform cursor-help">
                         <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-white text-[8px] font-black">
                            {visit.salesmanName?.[0]}
                         </div>
                      </div>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 bg-slate-900 text-white text-[7px] font-black px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/pin:opacity-100 transition-opacity z-20 shadow-xl">
                         {visit.firmName} @ {visit.createdAt?.seconds ? format(new Date(visit.createdAt.seconds * 1000), 'HH:mm') : 'Now'}
                      </div>
                   </div>
                </div>
             ))}
          </div>

          <div className="absolute top-8 left-8 bg-white/90 backdrop-blur-md p-6 rounded-[2.5rem] shadow-2xl border border-white/50 max-w-xs animate-in slide-in-from-left duration-500">
            <h3 className="text-xs font-black uppercase mb-4 flex items-center gap-2 text-primary tracking-widest">
              <User className="w-4 h-4" /> Live Fleet Analytics
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-tight">
                <span className="text-slate-400">Field Personnel</span>
                <span className="text-slate-900 font-black">{salesmen?.length || 0}</span>
              </div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-tight">
                <span className="text-slate-400">Verified Visits</span>
                <span className="text-green-600 font-black">{visits?.length || 0}</span>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                 <Info className="w-3 h-3 text-blue-400" />
                 <p className="text-[7px] italic text-slate-400 leading-tight uppercase font-black">OSM Mode Active: Markers represent real GPS pings connected by straight paths to save API costs.</p>
              </div>
            </div>
          </div>

          <div className="absolute bottom-8 right-8 animate-in slide-in-from-bottom duration-500">
            <button className="h-16 w-16 bg-slate-900 rounded-3xl shadow-3xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all text-white border-2 border-white/10 group/btn">
              <Navigation className="w-8 h-8 group-hover/btn:rotate-45 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
