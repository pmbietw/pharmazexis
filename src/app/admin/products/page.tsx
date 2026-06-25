'use client';

import React, { useState, useRef } from 'react';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, serverTimestamp, addDoc, doc, query, deleteDoc, writeBatch, where, updateDoc, orderBy } from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Search, 
  Camera, 
  Loader2, 
  Trash2,
  Upload,
  Edit3,
  PackageCheck,
  Calendar,
  Layers,
  IndianRupee,
  Activity,
  FileSpreadsheet,
  Zap
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Image from 'next/image';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger
} from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import { differenceInMonths } from 'date-fns';
import { cn } from '@/lib/utils';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

export default function ProductsPage() {
  const db = useFirestore();
  const { user } = useUser();
  
  const profileQuery = useMemoFirebase(() => {
    if (!user?.email) return null;
    return query(collection(db, 'users'), where('email', '==', user.email.toLowerCase().trim()));
  }, [db, user?.email]);
  const { data: profiles } = useCollection(profileQuery);
  const profile = profiles?.[0] as any;
  
  const adminId = profile?.role === 'SALESMAN' ? profile.adminId : profile?.id || user?.uid;
  const isAdmin = profile?.role === 'ADMIN' || profile?.role === 'SUPER_ADMIN' || user?.email === 'shreesh@zexiss.com';

  const productsQuery = useMemoFirebase(() => {
    if (!adminId) return null;
    return query(collection(db, 'products'), where('adminId', '==', adminId), orderBy('updatedAt', 'desc'));
  }, [db, adminId]);
  const { data: products, loading } = useCollection(productsQuery);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const productPhotoRef = useRef<HTMLInputElement>(null);
  const bulkFileRef = useRef<HTMLInputElement>(null);

  const [newProduct, setNewProduct] = useState({
    name: '', formula: '', hsnCode: '3004', mrp: '', ptr: '', packing: '', gstPercent: '12', batch: '', quantity: '0', expiryDate: '', image: ''
  });

  const filteredProducts = (products || []).filter((p: any) => 
    p.name?.toLowerCase().includes(searchQuery.toLowerCase()) || p.formula?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleProductPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event: any) => {
        const img = new (window as any).Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 400; 
          const scaleSize = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scaleSize;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.6);
          if (editingProduct) setEditingProduct({ ...editingProduct, image: compressed });
          else setNewProduct({ ...newProduct, image: compressed });
        };
        img.src = event.target?.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminId) return;
    setIsSaving(true);
    const productData = {
      ...newProduct,
      mrp: parseFloat(newProduct.mrp) || 0,
      ptr: parseFloat(newProduct.ptr) || 0,
      gstPercent: parseInt(newProduct.gstPercent),
      quantity: parseInt(newProduct.quantity) || 0,
      adminId: adminId,
      updatedAt: serverTimestamp(),
      image: newProduct.image || "https://picsum.photos/seed/med/400/300"
    };
    addDoc(collection(db, 'products'), productData)
      .then(() => {
        toast({ title: "Inventory Updated", description: "Product saved to Zexiss System." });
        setShowAddDialog(false);
        setNewProduct({ name: '', formula: '', hsnCode: '3004', mrp: '', ptr: '', packing: '', gstPercent: '12', batch: '', quantity: '0', expiryDate: '', image: '' });
      })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: 'products',
          operation: 'create',
          requestResourceData: productData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setIsSaving(false));
  };

  const handleUpdateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setIsSaving(true);
    const productRef = doc(db, 'products', editingProduct.id);
    const updateData = {
      ...editingProduct,
      mrp: parseFloat(editingProduct.mrp) || 0,
      ptr: parseFloat(editingProduct.ptr) || 0,
      gstPercent: parseInt(editingProduct.gstPercent),
      quantity: parseInt(editingProduct.quantity) || 0,
      updatedAt: serverTimestamp()
    };

    updateDoc(productRef, updateData)
      .then(() => {
        toast({ title: "Product Updated" });
        setEditingProduct(null);
      })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: productRef.path,
          operation: 'update',
          requestResourceData: updateData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setIsSaving(false));
  };

  const handleBulkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !adminId) return;
    setIsSaving(true);
    const reader = new FileReader();
    reader.onload = (event: any) => {
      try {
        const bstr = event.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data: any[] = XLSX.utils.sheet_to_json(ws);
        const batch = writeBatch(db);
        data.forEach((row: any) => {
          if (!row.name) return;
          const newDocRef = doc(collection(db, 'products'));
          batch.set(newDocRef, {
            name: String(row.name), 
            formula: String(row.formula || ''), 
            hsnCode: String(row.hsnCode || '3004'), 
            batch: String(row.batch || ''), 
            quantity: parseInt(row.quantity) || 0, 
            packing: String(row.packing || 'N/A'), 
            mrp: parseFloat(row.mrp) || 0, 
            ptr: parseFloat(row.ptr) || 0, 
            gstPercent: parseInt(row.gstPercent) || 12, 
            expiryDate: row.expiryDate || '', 
            adminId: adminId, 
            image: "https://picsum.photos/seed/med/400/300", 
            updatedAt: serverTimestamp()
          });
        });
        batch.commit()
          .then(() => toast({ title: "Bulk Upload Success", description: "All products synced with Zexiss System." }))
          .catch(() => toast({ variant: "destructive", title: "Sync Denied" }));
      } catch (err) { toast({ variant: "destructive", title: "Parse Error" }); } finally { setIsSaving(false); }
    };
    reader.readAsBinaryString(file);
  };

  const getAlertStatus = (p: any) => {
    const isLowStock = (p.quantity || 0) < 10;
    const isNearExpiry = p.expiryDate && differenceInMonths(new Date(p.expiryDate), new Date()) <= 3;
    return { isLowStock, isNearExpiry };
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">Global Inventory</h1>
          <p className="text-muted-foreground font-black text-[10px] uppercase tracking-widest mt-1">Universal Zexiss Control Center</p>
        </div>
        {isAdmin && (
          <div className="flex gap-4">
             <input type="file" ref={bulkFileRef} className="hidden" accept=".xlsx, .xls" onChange={handleBulkUpload} />
             <Button variant="outline" onClick={() => bulkFileRef.current?.click()} className="h-16 px-8 rounded-2xl font-black gap-2 border-blue-200 text-blue-600 bg-blue-50">
               <FileSpreadsheet className="w-5 h-5" /> BULK IMPORT
             </Button>
             <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button className="h-16 px-10 rounded-2xl font-black gap-2 shadow-2xl bg-slate-900 text-white"><Plus className="w-6 h-6" /> NEW PRODUCT</Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl rounded-[3rem] p-10 border-none bg-white shadow-3xl overflow-y-auto max-h-[90vh]">
                <DialogHeader><DialogTitle className="text-3xl font-black text-primary uppercase">Add Medicine to Zexiss</DialogTitle></DialogHeader>
                <form onSubmit={handleSaveProduct} className="space-y-8 py-4">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-32 h-32 rounded-3xl bg-slate-50 border-2 border-dashed flex items-center justify-center cursor-pointer relative overflow-hidden" onClick={() => productPhotoRef.current?.click()}>
                      {newProduct.image ? <Image src={newProduct.image} alt="Preview" fill className="object-cover" /> : <Camera className="text-slate-300 w-10 h-10" />}
                    </div>
                    <input type="file" ref={productPhotoRef} className="hidden" accept="image/*" onChange={handleProductPhotoChange} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2"><Label>Product Name *</Label><Input value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} required className="h-16 rounded-2xl bg-slate-50 border-none font-bold px-8 shadow-sm" /></div>
                    <div className="space-y-2"><Label>Formula *</Label><Input value={newProduct.formula} onChange={e => setNewProduct({...newProduct, formula: e.target.value})} required className="h-16 rounded-2xl bg-slate-50 border-none font-bold px-8 shadow-sm" /></div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div className="space-y-2"><Label>Packing</Label><Input value={newProduct.packing} onChange={e => setNewProduct({...newProduct, packing: e.target.value})} className="h-14 rounded-2xl bg-slate-50" placeholder="e.g. 10x10 Strips" /></div>
                    <div className="space-y-2"><Label>Batch No. *</Label><Input value={newProduct.batch} onChange={e => setNewProduct({...newProduct, batch: e.target.value})} required className="h-14 rounded-2xl bg-slate-50" /></div>
                    <div className="space-y-2"><Label>Expiry Date *</Label><Input type="date" value={newProduct.expiryDate} onChange={e => setNewProduct({...newProduct, expiryDate: e.target.value})} required className="h-14 rounded-2xl bg-slate-50" /></div>
                    <div className="space-y-2">
                      <Label>GST% *</Label>
                      <Select value={newProduct.gstPercent} onValueChange={(v) => setNewProduct({...newProduct, gstPercent: v})}>
                        <SelectTrigger className="h-14 rounded-2xl bg-slate-50"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">5% GST</SelectItem>
                          <SelectItem value="12">12% GST</SelectItem>
                          <SelectItem value="18">18% GST</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    <div className="space-y-2"><Label>MRP (₹) *</Label><Input type="number" value={newProduct.mrp} onChange={e => setNewProduct({...newProduct, mrp: e.target.value})} required className="h-14 rounded-2xl bg-slate-50 font-bold" /></div>
                    <div className="space-y-2"><Label>Rate (PTR ₹) *</Label><Input type="number" value={newProduct.ptr} onChange={e => setNewProduct({...newProduct, ptr: e.target.value})} required className="h-14 rounded-2xl bg-blue-50 font-black text-blue-600" /></div>
                    <div className="space-y-2"><Label>Opening Qty *</Label><Input type="number" value={newProduct.quantity} onChange={e => setNewProduct({...newProduct, quantity: e.target.value})} required className="h-14 rounded-2xl bg-primary/5 font-black text-primary text-xl" /></div>
                  </div>
                  <Button type="submit" className="w-full h-20 rounded-[2rem] font-black text-2xl bg-primary text-white" disabled={isSaving}>{isSaving ? <Loader2 className="animate-spin mr-3 w-8 h-8" /> : <PackageCheck className="mr-3 w-8 h-8" />} SAVE TO SYSTEM</Button>
                </form>
              </DialogContent>
             </Dialog>
          </div>
        )}
      </div>

      <div className="bg-white p-6 rounded-[3rem] shadow-sm flex flex-col md:flex-row gap-6 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-8 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-300" />
          <Input placeholder="Search (Name, Formula or Batch)..." className="pl-16 h-16 rounded-[1.5rem] bg-slate-50 border-none font-bold text-xl shadow-inner" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {(filteredProducts || []).map((p: any) => {
          const { isLowStock, isNearExpiry } = getAlertStatus(p);
          return (
            <Card key={p.id} className={cn("rounded-[3rem] overflow-hidden border-none shadow-sm hover:shadow-xl transition-all bg-white group", (isLowStock || isNearExpiry) && "ring-2 ring-red-500/40")}>
               <div className="flex h-full">
                 <div className="w-40 relative bg-slate-50 border-r shrink-0">
                    <Image src={p.image || "https://picsum.photos/seed/med/400/300"} alt="Med" fill className="object-cover" />
                    {isLowStock && <div className="absolute top-2 left-2 bg-red-600 text-white text-[8px] font-black uppercase px-2 py-1 rounded-lg">Low Stock</div>}
                    {isNearExpiry && <div className="absolute bottom-2 left-2 bg-amber-500 text-white text-[8px] font-black uppercase px-2 py-1 rounded-lg">Expiry Alert</div>}
                 </div>
                 <div className="flex-1 p-8 space-y-4">
                    <div className="flex justify-between items-start">
                      <div className="min-w-0">
                        <h3 className="text-2xl font-black text-slate-900 truncate uppercase">{p.name}</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{p.formula}</p>
                        <div className="flex items-center gap-2 mt-2">
                           <Badge variant="outline" className="text-[8px] font-black uppercase h-5 px-1.5 border-slate-200 text-slate-500">
                             <Layers className="w-2 h-2 mr-1" /> {p.packing}
                           </Badge>
                           <Badge className="bg-blue-50 text-blue-600 border-none text-[8px] font-black uppercase h-5 px-1.5">
                             GST: {p.gstPercent}%
                           </Badge>
                        </div>
                      </div>
                      <Badge className={cn("border-none font-black px-4 py-1 rounded-xl", isLowStock ? "bg-red-100 text-red-600" : "bg-primary/10 text-primary")}>
                        {p.quantity} Units
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl">
                      <div className="text-center"><p className="text-[8px] font-black text-slate-400 uppercase">Batch</p><p className="text-xs font-bold truncate">{p.batch || '-'}</p></div>
                      <div className="text-center"><p className="text-[8px] font-black text-slate-400 uppercase">Expiry</p><p className={cn("text-xs font-bold", isNearExpiry ? "text-red-500" : "")}>{p.expiryDate || '-'}</p></div>
                      <div className="text-center"><p className="text-[8px] font-black text-slate-400 uppercase">MRP</p><p className="text-xs font-bold text-slate-600">₹{p.mrp}</p></div>
                      <div className="text-center"><p className="text-[8px] font-black text-slate-400 uppercase">PTR</p><p className="text-xs font-black text-primary">₹{p.ptr}</p></div>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                       <div className="flex items-center gap-1">
                          <Zap className="w-3 h-3 text-primary" />
                          <p className="text-[9px] font-black text-slate-300 uppercase">ZEXISS LIVE VERIFIED</p>
                       </div>
                       <div className="flex gap-2">
                          <Button variant="ghost" size="icon" className="text-slate-300 hover:text-blue-600 rounded-xl" onClick={() => setEditingProduct(p)}><Edit3 className="w-5 h-5" /></Button>
                          {isAdmin && <Button variant="ghost" size="icon" className="text-slate-300 hover:text-red-500 rounded-xl" onClick={() => { if (confirm("Delete product?")) deleteDoc(doc(db, 'products', p.id)); }}><Trash2 className="w-5 h-5" /></Button>}
                       </div>
                    </div>
                 </div>
               </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
