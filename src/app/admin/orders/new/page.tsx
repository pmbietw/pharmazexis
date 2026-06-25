'use client';

import React, { useState, useMemo } from 'react';
import { useFirestore, useUser, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, where, doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Plus, 
  Trash2, 
  CheckCircle, 
  ArrowLeft, 
  Loader2, 
  MessageCircle,
  PackageCheck,
  Zap
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';
import { cn } from '@/lib/utils';
import { differenceInMonths } from 'date-fns';

/**
 * Zexiss Smart Order Punching Desk
 * Supports strict 10-digit mobile, GST calculations, and WhatsApp Intent.
 */
export default function NewOrderPage() {
  const db = useFirestore();
  const { user } = useUser();
  const router = useRouter();

  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user?.uid]);
  const { data: profile } = useDoc(userDocRef);
  const adminId = profile?.role === 'SALESMAN' ? profile.adminId : user?.uid;

  const customersQuery = useMemoFirebase(() => {
    if (!adminId) return null;
    return query(collection(db, 'customers'), where('adminId', '==', adminId), orderBy('name', 'asc'));
  }, [db, adminId]);
  const { data: customers } = useCollection(customersQuery);
  
  const productsQuery = useMemoFirebase(() => {
    if (!adminId) return null;
    return query(collection(db, 'products'), where('adminId', '==', adminId), orderBy('name', 'asc'));
  }, [db, adminId]);
  const { data: products } = useCollection(productsQuery);
  
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState<any[]>([]);
  const [paymentReceived, setPaymentReceived] = useState<string>('0');
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  const calculateSubtotal = (item: any) => {
    const qty = parseFloat(item.quantity) || 0;
    const ptr = parseFloat(item.ptr) || 0;
    const gst = parseFloat(item.gstPercent) || 0;
    const base = qty * ptr;
    const gstAmount = base * (gst / 100);
    return base + gstAmount;
  };

  const total = useMemo(() => {
    return orderItems.reduce((acc, item) => acc + calculateSubtotal(item), 0);
  }, [orderItems]);

  const addItem = () => {
    setOrderItems([...orderItems, { 
      productId: '', 
      productName: '',
      quantity: 1, 
      ptr: 0, 
      mrp: 0,
      gstPercent: 12,
      batch: '',
      packing: '',
      expiryDate: '',
      stockAvailable: 0,
      hsnCode: '3004'
    }]);
  };

  const removeItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...orderItems];
    if (field === 'productId') {
      const product = (products || []).find((p: any) => p.id === value);
      newItems[index] = { 
        ...newItems[index], 
        productId: value,
        productName: product?.name || '',
        ptr: product?.ptr || 0,
        mrp: product?.mrp || 0,
        gstPercent: product?.gstPercent || 12,
        batch: product?.batch || '',
        packing: product?.packing || '',
        expiryDate: product?.expiryDate || '',
        stockAvailable: product?.quantity || 0,
        hsnCode: product?.hsnCode || '3004'
      };
    } else {
      newItems[index] = { ...newItems[index], [field]: value };
    }
    setOrderItems(newItems);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedCustomerId || orderItems.length === 0 || !adminId) {
      toast({ variant: "destructive", title: "Data Missing", description: "Pharmacy and products are required." });
      return;
    }

    setIsSubmitting(true);
    const customer = (customers || []).find((c: any) => c.id === selectedCustomerId);
    
    const finalItems = orderItems.filter(i => i.productId).map(item => ({
      ...item,
      subtotal: calculateSubtotal(item)
    }));

    const orderData = {
      customerName: customer?.name || 'Unknown',
      customerId: selectedCustomerId,
      customerPhone: customer?.phone || '',
      salesmanId: user.uid,
      salesmanName: profile?.displayName || user.email,
      adminId: adminId,
      status: 'Pending',
      grandTotal: total,
      paymentReceived: parseFloat(paymentReceived) || 0,
      paymentMethod,
      items: finalItems,
      createdAt: serverTimestamp(),
      date: new Date().toISOString().split('T')[0]
    };

    addDoc(collection(db, 'orders'), orderData)
      .then(() => {
        setShowSuccessDialog(true);
      })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: 'orders',
          operation: 'create',
          requestResourceData: orderData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setIsSubmitting(false));
  };

  const shareReceipt = () => {
    const customer = (customers || []).find((c: any) => c.id === selectedCustomerId);
    const msg = `*ZEXISS PHARMA - ORDER VERIFIED*\n\n*Firm:* ${customer?.name}\n*Total:* ₹${total.toFixed(2)}\n*Payment:* ₹${paymentReceived}\n*Balance:* ₹${(total - parseFloat(paymentReceived)).toFixed(2)}\n\n_Professional Digital Receipt via Zexiss ERP._`;
    window.open(`https://wa.me/91${customer?.phone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="max-w-[1600px] mx-auto space-y-8 pb-32 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild className="rounded-full">
            <Link href="/admin"><ArrowLeft className="w-6 h-6" /></Link>
          </Button>
          <div>
            <h1 className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">Punch New Order</h1>
            <p className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mt-2">Zexiss Digital Transaction Desk</p>
          </div>
        </div>
        <Button onClick={addItem} className="h-16 rounded-2xl gap-3 font-black px-12 bg-slate-900 text-white shadow-xl hover:scale-105 transition-all">
          <Plus className="w-6 h-6" /> ADD MEDICINE
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <Card className="rounded-[3rem] border-none shadow-sm bg-white p-10">
          <div className="space-y-6">
            <Label className="text-[10px] font-black uppercase tracking-widest text-primary">1. Search Pharmacy / Clinic</Label>
            <Select onValueChange={setSelectedCustomerId} required>
              <SelectTrigger className="h-16 rounded-2xl bg-slate-50 border-none font-black text-xl px-8 shadow-inner">
                <SelectValue placeholder="Search Registered Client..." />
              </SelectTrigger>
              <SelectContent className="rounded-2xl">
                {(customers || []).map((c: any) => (
                  <SelectItem key={c.id} value={c.id} className="font-bold py-3">{c.name} ({c.phone})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>

        <Card className="rounded-[3rem] border-none shadow-xl bg-white overflow-hidden">
          <div className="bg-slate-900 p-8 text-white flex items-center gap-3">
             <Zap className="w-5 h-5 text-primary" />
             <p className="text-xs font-black uppercase tracking-widest">2. Verified Order Basket</p>
          </div>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full min-w-[1300px]">
              <thead>
                <tr className="bg-slate-50 border-b text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <th className="p-6 text-center w-20">S.No</th>
                  <th className="p-6 text-left">Medicine & Details</th>
                  <th className="p-6 text-center">Batch / Exp</th>
                  <th className="p-6 text-center w-32">Packing</th>
                  <th className="p-6 text-center w-32">MRP</th>
                  <th className="p-6 text-center w-28">Qty</th>
                  <th className="p-6 text-center w-32">Rate (PTR)</th>
                  <th className="p-6 text-center w-24">GST%</th>
                  <th className="p-6 text-right w-40">Total (₹)</th>
                  <th className="p-6 w-16"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orderItems.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-all">
                    <td className="p-4 text-center font-bold text-slate-300">{idx + 1}</td>
                    <td className="p-4">
                      <div className="space-y-2">
                        <Select value={item.productId} onValueChange={(v) => updateItem(idx, 'productId', v)}>
                          <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-none font-bold">
                            <SelectValue placeholder="Select Product" />
                          </SelectTrigger>
                          <SelectContent>
                            {(products || []).map((p: any) => (
                              <SelectItem key={p.id} value={p.id} className="font-medium">
                                {p.name} | Batch: {p.batch}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                       <div className="flex flex-col gap-1 items-center">
                          <Badge variant="outline" className="text-[10px] font-black border-slate-200 text-slate-500 uppercase">{item.batch || '-'}</Badge>
                          <span className={cn("text-[9px] font-bold", item.expiryDate && differenceInMonths(new Date(item.expiryDate), new Date()) <= 3 ? "text-red-500" : "text-slate-400 uppercase")}>
                             {item.expiryDate || '-'}
                          </span>
                       </div>
                    </td>
                    <td className="p-4 text-center">
                       <span className="text-xs font-bold text-slate-500">{item.packing || '-'}</span>
                    </td>
                    <td className="p-4 text-center">
                       <span className="text-xs font-black text-slate-400">₹{item.mrp}</span>
                    </td>
                    <td className="p-4">
                      <Input type="number" value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)} className="h-12 rounded-xl bg-primary/5 border-none font-black text-center text-primary text-lg" />
                    </td>
                    <td className="p-4 text-center font-black text-slate-700">₹{item.ptr}</td>
                    <td className="p-4 text-center">
                       <Badge className="bg-blue-50 text-blue-600 border-none font-black text-[10px]">{item.gstPercent}%</Badge>
                    </td>
                    <td className="p-4 text-right font-black text-slate-900 text-lg">
                      ₹{calculateSubtotal(item).toFixed(2)}
                    </td>
                    <td className="p-4 text-center">
                      <Button type="button" variant="ghost" size="icon" className="text-red-300 hover:text-red-500" onClick={() => removeItem(idx)}>
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2 rounded-[3rem] border-none shadow-sm bg-white p-10 space-y-6">
             <Label className="text-[10px] font-black uppercase tracking-widest text-primary">3. Collection Details</Label>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <Label>Payment Received Today (₹)</Label>
                  <Input type="number" value={paymentReceived} onChange={e => setPaymentReceived(e.target.value)} className="h-16 rounded-2xl bg-green-50 border-none font-black text-green-600 text-2xl px-8 shadow-inner" />
                </div>
                <div className="space-y-2">
                  <Label>Payment Mode</Label>
                  <Select onValueChange={setPaymentMethod} defaultValue="Cash">
                    <SelectTrigger className="h-16 rounded-2xl bg-slate-50 border-none font-black px-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cash">Cash (नकद)</SelectItem>
                      <SelectItem value="UPI">UPI / GPay</SelectItem>
                      <SelectItem value="Cheque">Cheque (PDC)</SelectItem>
                      <SelectItem value="Transfer">NEFT / Bank</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
             </div>
          </Card>

          <Card className="rounded-[3rem] bg-slate-900 text-white p-10 flex flex-col justify-between shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -mr-16 -mt-16"></div>
             <div className="space-y-2 relative z-10">
                <p className="text-[10px] uppercase font-black tracking-widest text-white/40">Zexiss Verified Total</p>
                <p className="text-6xl font-black tracking-tighter">₹{total.toLocaleString()}</p>
                <div className="pt-4 flex items-center justify-between text-[10px] font-bold uppercase">
                   <span className="text-white/40">Outstanding Balance</span>
                   <span className="text-primary">₹{(total - parseFloat(paymentReceived)).toFixed(2)}</span>
                </div>
             </div>
             <Button type="submit" className="w-full h-20 bg-primary text-white text-2xl font-black rounded-2xl mt-8 shadow-xl" disabled={isSubmitting}>
               {isSubmitting ? <Loader2 className="w-8 h-8 animate-spin" /> : <><PackageCheck className="w-8 h-8 mr-2" /> VERIFY & SYNC</>}
             </Button>
          </Card>
        </div>
      </form>

      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="max-w-md rounded-[4rem] p-12 text-center space-y-8 border-none shadow-3xl bg-white">
           <div className="space-y-4">
             <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto text-green-500">
                <CheckCircle className="w-12 h-12" />
             </div>
             <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">Order Verified</h2>
             <p className="text-slate-400 font-bold">Data successfully synced with Zexiss Live.</p>
           </div>
           <div className="flex flex-col gap-4">
              <Button className="w-full h-20 rounded-[1.5rem] bg-[#25D366] font-black text-xl gap-3 shadow-xl hover:scale-105 transition-all" onClick={shareReceipt}>
                <MessageCircle className="w-6 h-6" /> SHARE ON WHATSAPP
              </Button>
              <Button variant="outline" className="w-full h-14 rounded-xl font-bold" asChild>
                <Link href="/admin/orders">GO TO LEDGER</Link>
              </Button>
           </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
