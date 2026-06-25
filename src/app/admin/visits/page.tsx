'use client';

import React, { useMemo, useState } from 'react';
import { useFirestore, useCollection, useUser, useDoc, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc, query, orderBy, where } from 'firebase/firestore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Trash2, 
  MapPin, 
  Loader2, 
  Phone,
  User,
  Hash,
  Calendar,
  Building,
  Camera
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import Image from 'next/image';

export default function VisitsManagementPage() {
  const db = useFirestore();
  const { user } = useUser();
  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user?.uid]);
  const { data: profile } = useDoc(userDocRef);
  const adminId = profile?.role === 'SALESMAN' ? profile.adminId : user?.uid;
  const isMasterAdmin = user?.email === 'shreesh@zexiss.com';

  const visitsQuery = useMemoFirebase(() => {
    if (!adminId && !isMasterAdmin) return null;
    if (isMasterAdmin) return query(collection(db, 'visits'), orderBy('createdAt', 'desc'));
    return query(collection(db, 'visits'), where('adminId', '==', adminId), orderBy('createdAt', 'desc'));
  }, [db, adminId, isMasterAdmin]);

  const { data: visits, loading } = useCollection(visitsQuery);
  
  const [searchQuery, setSearchQuery] = useState('');

  const filteredVisits = (visits || []).filter((v: any) => 
    v.firmName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.firmId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.salesmanName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Evidence Log</h1>
          <p className="text-muted-foreground font-black uppercase tracking-widest text-[10px]">Territory Validation & GPS Evidence</p>
        </div>
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
          <Input 
            placeholder="Search Firm or Executive..." 
            className="pl-12 h-14 bg-white rounded-2xl shadow-sm border-none font-bold" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredVisits.map((visit: any) => (
            <Card key={visit.id} className="rounded-[3rem] overflow-hidden border-none shadow-sm hover:shadow-2xl transition-all bg-white group">
              <div className="relative aspect-video">
                <Image src={visit.photoUrl || "https://picsum.photos/seed/visit/600/400"} alt="Visit" fill className="object-cover" />
                <div className="absolute top-4 left-4 bg-primary text-white font-black px-4 py-2 rounded-xl text-xs shadow-2xl">
                  {visit.firmId}
                </div>
              </div>
              <CardContent className="p-8 space-y-6">
                <div>
                  <h3 className="text-xl font-black text-slate-900 leading-tight flex items-center gap-2 uppercase">
                    <Building className="w-5 h-5 text-primary" /> {visit.firmName}
                  </h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">{visit.address}</p>
                </div>
                
                <div className="bg-slate-50 p-4 rounded-2xl space-y-2">
                   <div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400">
                      <span>Executive</span>
                      <span className="text-primary">{visit.salesmanName}</span>
                   </div>
                   <div className="flex justify-between items-center text-[9px] font-black uppercase text-slate-400">
                      <span>Time</span>
                      <span className="text-slate-900">{visit.createdAt?.toDate ? visit.createdAt.toDate().toLocaleString() : 'New'}</span>
                   </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1 rounded-xl h-12 font-black text-[10px]" asChild>
                    <a href={`https://www.google.com/maps?q=${visit.location.lat},${visit.location.lng}`} target="_blank">
                      <MapPin className="w-4 h-4 mr-2" /> MAP LOCATION
                    </a>
                  </Button>
                  <Button variant="ghost" size="icon" className="text-red-300 hover:text-red-500 rounded-xl" onClick={async () => {
                    if (confirm("Delete evidence?")) await deleteDoc(doc(db, 'visits', visit.id));
                  }}>
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
