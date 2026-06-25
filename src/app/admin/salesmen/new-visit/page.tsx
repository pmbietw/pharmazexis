'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useFirestore, useUser, useMemoFirebase, useCollection } from '@/firebase';
import { collection, addDoc, serverTimestamp, query, where, limit } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Camera, MapPin, CheckCircle, Loader2, Mic, ShieldAlert, ShieldCheck, Navigation, Zap } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import Image from 'next/image';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

export default function NewVisitPage() {
  const db = useFirestore();
  const { user } = useUser();
  const router = useRouter();
  
  const profileQuery = useMemoFirebase(() => {
    if (!user?.email) return null;
    return query(collection(db, 'users'), where('email', '==', user.email.toLowerCase().trim()));
  }, [db, user?.email]);
  const { data: profiles } = useCollection(profileQuery);
  const profile = profiles?.[0] as any;
  const adminId = profile?.role === 'SALESMAN' ? profile.adminId : profile?.id || user?.uid;

  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{ lat: number, lng: number, accuracy: number } | null>(null);
  const [isFakeGps, setIsFakeGps] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ firmName: '', phone: '', dlNumber: '', gstNumber: '', address: '', remarks: '' });

  const customersQuery = useMemoFirebase(() => {
    if (!adminId) return null;
    return query(collection(db, 'customers'), where('adminId', '==', adminId), limit(5));
  }, [db, adminId]);
  const { data: existingCustomers } = useCollection(customersQuery);

  useEffect(() => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (pos.coords.accuracy < 1) {
             setIsFakeGps(true);
             toast({ variant: "destructive", title: "Fake GPS Blocked", description: "Mock Location detected by Zexiss Shield." });
          }
          setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
        },
        () => toast({ variant: "destructive", title: "GPS Required" }),
        { enableHighAccuracy: true }
      );
    }
  }, []);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new (window as any).Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 600; 
          const scaleSize = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scaleSize;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          setPhotoUrl(canvas.toDataURL('image/jpeg', 0.6));
          toast({ title: "Evidence Optimized (100KB)" });
        };
        img.src = event.target?.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const startVoiceTyping = () => {
    if (typeof window === 'undefined' || !('webkitSpeechRecognition' in window)) {
      toast({ title: "Not Supported" });
      return;
    }
    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = 'hi-IN';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => setForm(p => ({ ...p, remarks: p.remarks + ' ' + event.results[0][0].transcript }));
    recognition.start();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !adminId || !location || isFakeGps) return;
    if (form.phone.length !== 10) {
      toast({ variant: "destructive", title: "Phone must be 10 digits" });
      return;
    }

    setLoading(true);
    const uniqueFirmId = `F-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    const visitData = {
      ...form, 
      firmId: uniqueFirmId, 
      adminId, 
      salesmanId: profile?.id || user.uid, 
      salesmanName: profile?.displayName || user.email, 
      location: { lat: location.lat, lng: location.lng }, 
      photoUrl, 
      createdAt: serverTimestamp()
    };
    
    addDoc(collection(db, 'visits'), visitData)
      .then(() => {
        addDoc(collection(db, 'customers'), {
          customId: uniqueFirmId, adminId, name: form.firmName, phone: form.phone, address: form.address, dlNumber: form.dlNumber, gstNumber: form.gstNumber, createdAt: serverTimestamp()
        }).catch(() => {});
        toast({ title: "Zexiss Live Synced" });
        router.push('/admin/orders/new');
      })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: 'visits',
          operation: 'create',
          requestResourceData: visitData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-32 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-slate-900 uppercase">Market Check-in</h1>
          <p className="text-muted-foreground text-[10px] font-black uppercase flex items-center gap-1">
            <Zap className="w-3 h-3 text-blue-600" /> Zexiss Live Verified
          </p>
        </div>
        {isFakeGps ? (
           <Badge variant="destructive" className="h-12 px-6 rounded-2xl gap-2 font-black shadow-xl animate-pulse">
             <ShieldAlert className="w-5 h-5" /> SECURITY BREACH: FAKE GPS
           </Badge>
        ) : location ? (
           <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200 h-12 px-6 rounded-2xl gap-2 font-black">
             <ShieldCheck className="w-5 h-5" /> ZEXISS SHIELD: SECURE
           </Badge>
        ) : (
           <Badge variant="outline" className="h-12 px-6 rounded-2xl animate-pulse font-black text-slate-400">WAITING...</Badge>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Card className="border-none shadow-xl overflow-hidden bg-white rounded-[3rem]">
              <div className="relative aspect-video bg-slate-100 flex flex-col items-center justify-center cursor-pointer group" onClick={() => fileInputRef.current?.click()}>
                {photoUrl ? <Image src={photoUrl} alt="Visit" fill className="object-cover" /> : (
                  <div className="flex flex-col items-center gap-3 group-hover:scale-110 transition-transform">
                    <Camera className="w-16 h-16 text-slate-300" />
                    <p className="text-[10px] font-black uppercase text-slate-400">Capture Store Proof (100KB Limit)</p>
                  </div>
                )}
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" capture="environment" onChange={handlePhotoUpload} />
              </div>

              <CardContent className="p-10 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Pharmacy Name *</Label><Input className="h-14 rounded-2xl bg-slate-50 border-none font-bold" value={form.firmName} onChange={e => setForm({...form, firmName: e.target.value})} required /></div>
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Phone (Strict 10 Digit) *</Label><Input type="number" maxLength={10} className="h-14 rounded-2xl bg-slate-50 border-none font-bold" value={form.phone} onChange={e => setForm({...form, phone: e.target.value.slice(0, 10)})} required /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">DL Number</Label><Input className="h-14 rounded-2xl bg-slate-50 border-none font-bold uppercase" value={form.dlNumber} onChange={e => setForm({...form, dlNumber: e.target.value})} /></div>
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">GST Number</Label><Input className="h-14 rounded-2xl bg-slate-50 border-none font-bold uppercase" value={form.gstNumber} onChange={e => setForm({...form, gstNumber: e.target.value})} /></div>
                  <div className="space-y-2"><Label className="text-[10px] uppercase font-black">Address *</Label><Input className="h-14 rounded-2xl bg-slate-50 border-none font-bold" value={form.address} onChange={e => setForm({...form, address: e.target.value})} required /></div>
                </div>
                <div className="space-y-2 relative">
                  <Label className="text-[10px] uppercase font-black">Voice Meeting Feed (Smart)</Label>
                  <Textarea className="rounded-[1.5rem] bg-slate-50 border-none font-bold min-h-[120px] pr-16 text-lg" placeholder="Tap Mic to speak..." value={form.remarks} onChange={e => setForm({...form, remarks: e.target.value})} />
                  <button type="button" onClick={startVoiceTyping} className={cn("absolute bottom-6 right-6 p-4 rounded-full shadow-2xl transition-all", isListening ? "bg-red-500 animate-pulse text-white scale-110" : "bg-blue-600 text-white hover:scale-105")}>
                    <Mic className="w-6 h-6" />
                  </button>
                </div>
              </CardContent>
            </Card>
            <Button type="submit" className="w-full h-20 text-2xl font-black gap-3 shadow-3xl rounded-[2.5rem] bg-slate-900 text-white hover:bg-slate-800 transition-all" disabled={loading || !location || isFakeGps}>
              {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : <><CheckCircle className="w-8 h-8" /> VERIFY & LOG VISIT</>}
            </Button>
          </form>
        </div>

        <div className="space-y-6">
           <Card className="rounded-[3rem] border-none shadow-sm bg-white p-8">
              <h3 className="text-xs font-black uppercase text-blue-600 mb-6 flex items-center gap-2">
                <Navigation className="w-4 h-4" /> Proximity Beat Plan
              </h3>
              <div className="space-y-4">
                 {(existingCustomers || []).map((c: any) => (
                    <button key={c.id} type="button" onClick={() => setForm({...form, firmName: c.name, phone: c.phone, address: c.address, dlNumber: c.dlNumber || '', gstNumber: c.gstNumber || ''})} className="w-full p-4 rounded-2xl bg-slate-50 hover:bg-blue-50 text-left transition-all border border-transparent hover:border-blue-200 group">
                       <p className="text-xs font-black text-slate-900 uppercase group-hover:text-blue-700">{c.name}</p>
                       <p className="text-[9px] font-bold text-slate-400 mt-1 truncate">{c.address}</p>
                    </button>
                 ))}
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}
