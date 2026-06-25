'use client';

import React, { useState, useRef } from 'react';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription
} from '@/components/ui/dialog';
import { 
  Plus, 
  Loader2, 
  Trash2, 
  Power, 
  PowerOff, 
  Camera, 
  Download,
  Edit3,
  User,
  Phone,
  QrCode
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import jsPDF from 'jspdf';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

/**
 * Universal Staff Directory & ID Card System.
 * Supports Universal Edit, 10-Digit Phone Validation, and Auto-Compression.
 */
export default function UserManagementPage() {
  const db = useFirestore();
  const { user } = useUser();
  const profileQuery = useMemoFirebase(() => {
    if (!user?.email) return null;
    return query(collection(db, 'users'), where('email', '==', user.email.toLowerCase().trim()));
  }, [db, user?.email]);
  const { data: profiles } = useCollection(profileQuery);
  const profile = profiles?.[0] as any;
  
  const role = profile?.role || (user?.email === 'shreesh@zexiss.com' ? 'SUPER_ADMIN' : 'RETAILER');
  const isMasterAdmin = role === 'SUPER_ADMIN';

  const [isAdding, setIsAdding] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  
  const [newStaff, setNewStaff] = useState({ 
    name: '', email: '', phone: '', fatherName: '', address: '', role: isMasterAdmin ? 'ADMIN' : 'SALESMAN', photoURL: '', emergencyContact: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const usersQuery = useMemoFirebase(() => {
    if (!profile?.id && !isMasterAdmin) return null;
    if (isMasterAdmin) return query(collection(db, 'users'), where('role', 'in', ['ADMIN', 'SALESMAN']));
    return query(collection(db, 'users'), where('adminId', '==', profile?.id));
  }, [db, profile?.id, isMasterAdmin]);

  const { data: staff, loading: usersLoading } = useCollection(usersQuery);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new (window as any).Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 400; // Small size for ID card (Storage Cost 0)
          const scaleSize = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scaleSize;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.6);
          setPhotoPreview(compressed);
          if (editingStaff) setEditingStaff({ ...editingStaff, photoURL: compressed });
          else setNewStaff({ ...newStaff, photoURL: compressed });
        };
        img.src = event.target?.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const downloadIDCard = (s: any) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [55, 85] });
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 55, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('ZEXISS PHARMA', 27.5, 8, { align: 'center' });
    doc.setFontSize(5);
    doc.text('ERP VERIFIED PERSONNEL', 27.5, 11, { align: 'center' });

    if (s.photoURL) {
      try { doc.addImage(s.photoURL, 'JPEG', 17.5, 20, 20, 20); } catch (e) {}
    }

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    doc.text(s.displayName?.toUpperCase() || 'NAME', 27.5, 45, { align: 'center' });
    doc.setFontSize(6);
    doc.setTextColor(37, 99, 235);
    doc.text(s.role === 'ADMIN' ? 'MANAGER' : 'FIELD FORCE / MR', 27.5, 48, { align: 'center' });
    doc.setFillColor(240);
    doc.roundedRect(12.5, 52, 30, 6, 1, 1, 'F');
    doc.setTextColor(0);
    doc.setFontSize(7);
    doc.text(`ID: ${s.customId}`, 27.5, 56, { align: 'center' });
    doc.setTextColor(100);
    doc.setFontSize(5);
    doc.text(`Phone: +91 ${s.phone}`, 5, 68);
    doc.text(`Father: ${s.fatherName || 'N/A'}`, 5, 72);
    doc.save(`${s.customId}_ZEXISS_ID.pdf`);
    toast({ title: "ID Card Downloaded" });
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id && !isMasterAdmin) return;
    if (newStaff.phone.length !== 10) {
      toast({ variant: "destructive", title: "Validation Error", description: "Phone number must be exactly 10 digits." });
      return;
    }

    setIsAdding(true);
    const parentCode = profile?.customId?.split('-')[1] || '505';
    const uniqueId = newStaff.role === 'ADMIN' ? `ADM-${Math.floor(100 + Math.random() * 899)}` : `${parentCode}-U-${((staff?.length || 0) + 1).toString().padStart(2, '0')}`;

    const staffData = {
      displayName: newStaff.name,
      email: newStaff.email.toLowerCase().trim(),
      role: newStaff.role,
      phone: newStaff.phone,
      fatherName: newStaff.fatherName,
      address: newStaff.address,
      emergencyContact: newStaff.emergencyContact,
      status: 'Active',
      customId: uniqueId,
      adminId: profile?.id || user?.uid,
      photoURL: newStaff.photoURL || "https://picsum.photos/seed/z/200",
      createdAt: serverTimestamp()
    };

    addDoc(collection(db, 'users'), staffData)
      .then(() => {
        toast({ title: "Record Created", description: `UID: ${uniqueId}` });
        setNewStaff({ name: '', email: '', phone: '', fatherName: '', address: '', role: isMasterAdmin ? 'ADMIN' : 'SALESMAN', photoURL: '', emergencyContact: '' });
        setPhotoPreview(null);
      })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: 'users',
          operation: 'create',
          requestResourceData: staffData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setIsAdding(false));
  };

  const handleUpdateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setIsUpdating(true);
    const staffRef = doc(db, 'users', editingStaff.id);
    const updateData = {
      displayName: editingStaff.displayName,
      phone: editingStaff.phone,
      fatherName: editingStaff.fatherName,
      address: editingStaff.address,
      emergencyContact: editingStaff.emergencyContact,
      photoURL: editingStaff.photoURL,
      updatedAt: serverTimestamp()
    };

    updateDoc(staffRef, updateData)
      .then(() => {
        toast({ title: "Record Updated" });
        setEditingStaff(null);
      })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: staffRef.path,
          operation: 'update',
          requestResourceData: updateData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setIsUpdating(false));
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">Universal Staff Directory</h1>
          <p className="text-muted-foreground font-black text-[10px] uppercase tracking-widest mt-1">Zexiss ERP: Master Control & Universal Edit Enabled</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="h-16 px-10 rounded-2xl font-black gap-2 shadow-2xl bg-slate-900 text-white">
              <Plus className="w-6 h-6" /> REGISTER NEW PERSONNEL
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-white rounded-[3rem] p-10 max-w-4xl max-h-[90vh] overflow-y-auto border-none shadow-3xl">
            <DialogHeader>
              <DialogTitle className="text-3xl font-black text-primary uppercase">Register Personnel</DialogTitle>
              <DialogDescription className="font-bold">10-Digit Phone Validation Active. Universal Edit will be available after registration.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddStaff} className="space-y-8 py-4">
              <div className="flex flex-col items-center gap-4">
                 <div className="w-32 h-32 rounded-[2.5rem] bg-slate-50 border-2 border-dashed flex items-center justify-center cursor-pointer relative overflow-hidden" onClick={() => fileInputRef.current?.click()}>
                   {photoPreview ? <Image src={photoPreview} alt="Preview" fill className="object-cover" /> : <Camera className="text-slate-300 w-12 h-12" />}
                 </div>
                 <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2"><Label>Full Name *</Label><Input value={newStaff.name} onChange={e => setNewStaff({...newStaff, name: e.target.value})} required className="h-14 rounded-2xl bg-slate-50 border-none font-bold" /></div>
                <div className="space-y-2"><Label>Personal Email *</Label><Input type="email" value={newStaff.email} onChange={e => setNewStaff({...newStaff, email: e.target.value})} required className="h-14 rounded-2xl bg-slate-50 border-none font-bold" /></div>
                <div className="space-y-2"><Label>Phone (Strict 10 Digit) *</Label><Input type="number" maxLength={10} value={newStaff.phone} onChange={e => setNewStaff({...newStaff, phone: e.target.value.slice(0, 10)})} required className="h-14 rounded-2xl bg-slate-50 border-none font-bold" /></div>
                <div className="space-y-2"><Label>Father's Name *</Label><Input value={newStaff.fatherName} onChange={e => setNewStaff({...newStaff, fatherName: e.target.value})} required className="h-14 rounded-2xl bg-slate-50 border-none font-bold" /></div>
                <div className="space-y-2 md:col-span-2"><Label>Permanent Address *</Label><Textarea value={newStaff.address} onChange={e => setNewStaff({...newStaff, address: e.target.value})} required className="rounded-2xl bg-slate-50 border-none font-bold min-h-[100px]" /></div>
              </div>
              <Button type="submit" className="w-full h-20 rounded-[2rem] font-black text-2xl shadow-3xl bg-primary text-white" disabled={isAdding}>
                {isAdding ? <Loader2 className="animate-spin" /> : 'CREATE OFFICIAL RECORD'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {usersLoading ? (
          <div className="col-span-full py-32 text-center"><Loader2 className="animate-spin mx-auto text-primary w-12 h-12" /></div>
        ) : (staff || []).map((s: any) => (
          <Card key={s.id} className="rounded-[4rem] bg-white shadow-sm border-none overflow-hidden hover:shadow-2xl transition-all border-l-[12px] border-l-primary/10">
            <CardContent className="p-10 space-y-8">
              <div className="flex items-center gap-6">
                <Avatar className="h-24 w-24 border-4 border-white shadow-xl relative">
                  <AvatarImage src={s.photoURL} className="object-cover" />
                  <AvatarFallback className="bg-primary text-white font-black">{s.displayName?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-2xl font-black text-slate-900 truncate uppercase leading-none">{s.displayName}</h3>
                  <Badge className="bg-primary/10 text-primary border-none text-[9px] font-black uppercase mt-2 tracking-widest flex gap-1 items-center w-fit">
                    <QrCode className="w-3 h-3" /> ID: {s.customId}
                  </Badge>
                </div>
              </div>

              <div className="bg-slate-50 rounded-[2.5rem] p-6 space-y-4">
                 <div className="flex justify-between items-center text-[10px] font-black uppercase text-slate-400">
                    <span className="flex items-center gap-1"><User className="w-3 h-3" /> Father</span>
                    <span className="text-slate-900">{s.fatherName || 'N/A'}</span>
                 </div>
                 <div className="flex justify-between items-center text-[10px] font-black uppercase text-slate-400">
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> Contact</span>
                    <span className="text-slate-900">{s.phone}</span>
                 </div>
              </div>

              <div className="flex flex-col gap-3">
                <Button variant="outline" className="h-14 rounded-2xl border-primary/20 text-primary font-black text-[10px]" onClick={() => downloadIDCard(s)}>
                  <Download className="w-4 h-4 mr-2" /> GENERATE PDF ID CARD
                </Button>
                <Button variant="outline" className="h-14 rounded-2xl border-amber-200 text-amber-600 font-black text-[10px]" onClick={() => setEditingStaff(s)}>
                  <Edit3 className="w-4 h-4 mr-2" /> UNIVERSAL EDIT
                </Button>
              </div>

              <div className="flex items-center justify-between pt-6 border-t">
                <Badge className={cn("rounded-full px-4 py-1.5 font-black text-[9px] uppercase", s.status === 'Active' ? 'bg-green-500 text-white' : 'bg-slate-300 text-slate-600')}>
                  {s.status}
                </Badge>
                <div className="flex gap-2">
                  <Button variant="ghost" size="icon" className="text-slate-300 hover:text-red-500" onClick={() => { if (confirm("Delete official record?")) deleteDoc(doc(db, 'users', s.id)); }}>
                    <Trash2 className="w-5 h-5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="text-slate-300" onClick={() => { const newStatus = s.status === 'Active' ? 'Inactive' : 'Active'; updateDoc(doc(db, 'users', s.id), { status: newStatus }); }}>
                    {s.status === 'Active' ? <PowerOff className="w-5 h-5 text-amber-500" /> : <Power className="w-5 h-5 text-green-500" />}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!editingStaff} onOpenChange={o => !o && setEditingStaff(null)}>
        <DialogContent className="bg-white rounded-[3rem] p-10 max-w-4xl max-h-[90vh] overflow-y-auto border-none shadow-3xl">
          <DialogHeader><DialogTitle className="text-3xl font-black text-primary uppercase">Universal Record Edit</DialogTitle></DialogHeader>
          {editingStaff && (
            <form onSubmit={handleUpdateStaff} className="space-y-8 py-4">
              <div className="flex flex-col items-center gap-4">
                 <div className="w-32 h-32 rounded-[2.5rem] bg-slate-50 border-2 border-dashed flex items-center justify-center cursor-pointer relative overflow-hidden" onClick={() => fileInputRef.current?.click()}>
                   {editingStaff.photoURL ? <Image src={editingStaff.photoURL} alt="Preview" fill className="object-cover" /> : <Camera className="text-slate-300 w-12 h-12" />}
                 </div>
                 <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2"><Label>Full Name</Label><Input value={editingStaff.displayName} onChange={e => setEditingStaff({...editingStaff, displayName: e.target.value})} className="h-14 rounded-2xl bg-slate-50 border-none font-bold" /></div>
                <div className="space-y-2"><Label>Phone (Strict 10 Digit)</Label><Input type="number" maxLength={10} value={editingStaff.phone} onChange={e => setEditingStaff({...editingStaff, phone: e.target.value.slice(0, 10)})} className="h-14 rounded-2xl bg-slate-50 border-none font-bold" /></div>
                <div className="space-y-2"><Label>Father's Name</Label><Input value={editingStaff.fatherName} onChange={e => setEditingStaff({...editingStaff, fatherName: e.target.value})} className="h-14 rounded-2xl bg-slate-50 border-none font-bold" /></div>
                <div className="space-y-2 md:col-span-2"><Label>Permanent Address</Label><Textarea value={editingStaff.address} onChange={e => setEditingStaff({...editingStaff, address: e.target.value})} className="rounded-2xl bg-slate-50 border-none font-bold" /></div>
              </div>
              <Button type="submit" className="w-full h-20 rounded-[2rem] font-black text-xl bg-primary text-white" disabled={isUpdating}>
                {isUpdating ? <Loader2 className="animate-spin" /> : 'SAVE UPDATED RECORD'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
