'use client';

import React, { useState } from 'react';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, updateDoc, doc, query, orderBy, where, runTransaction } from 'firebase/firestore';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search, CheckCircle, MessageCircle, Download, Loader2, FileText, Printer } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

export default function OrdersPage() {
  const db = useFirestore();
  const { user } = useUser();
  
  const profileQuery = useMemoFirebase(() => {
    if (!user?.email) return null;
    return query(collection(db, 'users'), where('email', '==', user.email.toLowerCase().trim()));
  }, [db, user?.email]);
  
  const { data: profileList } = useCollection(profileQuery);
  const profile = profileList?.[0] as any;

  const role = profile?.role || (user?.email === 'shreesh@zexiss.com' ? 'SUPER_ADMIN' : 'MEMBER');
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
  const adminId = role === 'SALESMAN' ? profile?.adminId : profile?.id || user?.uid;

  const ordersQuery = useMemoFirebase(() => {
    if (!adminId && role !== 'SUPER_ADMIN') return null;
    if (role === 'SUPER_ADMIN') return query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    return query(collection(db, 'orders'), where('adminId', '==', adminId), orderBy('createdAt', 'desc'));
  }, [db, adminId, role]);

  const { data: orders, loading } = useCollection(ordersQuery);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOrders = (orders || []).filter((o: any) => 
    o.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    o.id?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const updateStatus = (order: any, newStatus: string) => {
    if (newStatus === 'Approved') {
      runTransaction(db, async (transaction) => {
        const orderRef = doc(db, 'orders', order.id);
        transaction.update(orderRef, { status: newStatus });
        
        for (const item of (order.items || [])) {
          if (item.productId) {
            const productRef = doc(db, 'products', item.productId);
            const pSnap = await transaction.get(productRef);
            if (pSnap.exists()) {
              const currentQty = pSnap.data().quantity || 0;
              const newQty = Math.max(0, currentQty - (item.quantity || 0));
              transaction.update(productRef, { quantity: newQty });
            }
          }
        }
      })
      .then(() => toast({ title: "Order Approved", description: "Zexiss inventory updated automatically." }))
      .catch((err) => {
        toast({ variant: "destructive", title: "Error", description: "Could not approve order. Please check stock." });
      });
    } else {
      const orderRef = doc(db, 'orders', order.id);
      updateDoc(orderRef, { status: newStatus })
        .then(() => toast({ title: `Status: ${newStatus}` }))
        .catch(async (serverError) => {
          const permissionError = new FirestorePermissionError({
            path: orderRef.path,
            operation: 'update',
            requestResourceData: { status: newStatus },
          } satisfies SecurityRuleContext);
          errorEmitter.emit('permission-error', permissionError);
        });
    }
  };

  const generatePDFInvoice = (order: any) => {
    const doc = new jsPDF() as any;
    
    // Header Branding
    doc.setFontSize(22);
    doc.setTextColor(48, 82, 229); // Zexiss Blue
    doc.text('ZEXISS PHARMA', 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text('ASHOK NAGAR, ETAWAH (UP)', 14, 26);
    doc.text(`GSTIN: ${profile?.gstNumber || '09XXXXX0000X1Z'}`, 14, 31);
    
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.text('TAX INVOICE', 140, 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Inv No: #ZX-${order.id.slice(-6).toUpperCase()}`, 140, 26);
    doc.text(`Date: ${order.date}`, 140, 31);
    
    // Billing Info
    doc.setFont('helvetica', 'bold');
    doc.text('Bill To:', 14, 42);
    doc.setFont('helvetica', 'normal');
    doc.text(order.customerName.toUpperCase(), 14, 47);
    doc.text(`Phone: ${order.customerPhone || 'N/A'}`, 14, 52);

    doc.autoTable({
      head: [['S.No', 'Product', 'Batch', 'Exp', 'Qty', 'PTR', 'GST%', 'Total']],
      body: (order.items || []).map((i: any, idx: number) => [
        idx + 1, 
        i.productName, 
        i.batch || '-', 
        i.expiryDate || '-',
        i.quantity, 
        `₹${i.ptr}`, 
        `${i.gstPercent}%`, 
        `₹${(i.subtotal || 0).toFixed(2)}`
      ]),
      startY: 60,
      theme: 'grid',
      headStyles: { fillColor: [48, 82, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 8 }
    });

    const finalY = (doc as any).lastAutoTable.finalY;
    
    // Summary
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Invoice Summary:', 120, finalY + 15);
    doc.setFont('helvetica', 'normal');
    doc.text(`Grand Total: ₹${(order.grandTotal || 0).toFixed(2)}`, 120, finalY + 22);
    doc.text(`Received: ₹${(order.paymentReceived || 0).toFixed(2)}`, 120, finalY + 27);
    
    doc.setTextColor(255, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.text(`Outstanding: ₹${((order.grandTotal || 0) - (order.paymentReceived || 0)).toFixed(2)}`, 120, finalY + 32);

    // Footer
    doc.setTextColor(150);
    doc.setFontSize(7);
    doc.text('Thank you for your business with Zexiss Pharma.', 14, finalY + 45);
    doc.text('Computer generated invoice - No signature required.', 14, finalY + 49);

    doc.save(`Zexiss_Invoice_${order.id.slice(-6)}.pdf`);
    toast({ title: "PDF Ready", description: "Invoice saved successfully." });
  };

  const shareWhatsApp = (order: any) => {
    const msg = `*ZEXISS PHARMA*\n*Invoice:* #ZX-${order.id.slice(-6).toUpperCase()}\n*Firm:* ${order.customerName}\n*Total:* ₹${(order.grandTotal || 0).toFixed(2)}\n*Payment:* ₹${order.paymentReceived || 0}\n*Balance:* ₹${((order.grandTotal || 0) - (order.paymentReceived || 0)).toFixed(2)}\n\n_Professional Digital Receipt via Zexiss ERP._`;
    const phone = order.customerPhone || '';
    window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 uppercase">Billing Ledger</h1>
          <p className="text-muted-foreground font-black text-[10px] uppercase tracking-widest mt-1">Zexiss Smart Distribution Ledger</p>
        </div>
        <div className="relative max-w-sm w-full">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
           <Input 
             placeholder="Search Pharmacy or Order ID..." 
             className="pl-12 h-14 bg-white rounded-2xl border-none shadow-sm font-bold" 
             value={searchQuery} 
             onChange={e => setSearchQuery(e.target.value)} 
           />
        </div>
      </div>

      <Card className="rounded-[2.5rem] shadow-xl overflow-hidden border-none bg-white">
        <Table>
          <TableHeader className="bg-slate-900">
            <TableRow className="hover:bg-slate-900 border-none h-16">
              <TableHead className="text-white font-black uppercase text-[10px]">Pharmacy / Firm</TableHead>
              <TableHead className="text-white font-black uppercase text-[10px]">Total Bill</TableHead>
              <TableHead className="text-white font-black uppercase text-[10px]">Balance</TableHead>
              <TableHead className="text-white font-black uppercase text-[10px]">Current Status</TableHead>
              <TableHead className="text-right text-white font-black uppercase text-[10px]">Zexiss Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-20">
                  <Loader2 className="animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-20 text-slate-400 font-black uppercase text-xs">
                  No billing records found.
                </TableCell>
              </TableRow>
            ) : filteredOrders.map((order: any) => (
              <TableRow key={order.id} className="hover:bg-slate-50 border-slate-50 h-24">
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-black text-slate-900 uppercase">{order.customerName}</span>
                    <span className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">ID: {order.id.slice(-6).toUpperCase()}</span>
                  </div>
                </TableCell>
                <TableCell className="font-black text-primary text-lg">₹{(order.grandTotal || 0).toLocaleString()}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn("font-black px-3 py-1 rounded-lg", ((order.grandTotal || 0) - (order.paymentReceived || 0)) > 0 ? "text-red-500 bg-red-50 border-red-100" : "text-green-600 bg-green-50 border-green-100")}>
                    ₹{((order.grandTotal || 0) - (order.paymentReceived || 0)).toLocaleString()}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge className={cn("px-4 py-1.5 rounded-full font-black text-[9px] uppercase", 
                    order.status === 'Pending' ? 'bg-amber-100 text-amber-600' : 
                    order.status === 'Approved' ? 'bg-blue-100 text-blue-600' :
                    'bg-green-100 text-green-600')}>
                    {order.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right space-x-2">
                   <Button size="sm" variant="outline" className="rounded-xl border-slate-200 text-slate-600 font-black text-[9px]" onClick={() => generatePDFInvoice(order)}>
                     <Download className="w-3 h-3 mr-1" /> PDF INV
                   </Button>
                   <Button size="sm" className="bg-[#25D366] text-white rounded-xl hover:bg-[#128C7E] shadow-sm" onClick={() => shareWhatsApp(order)}>
                     <MessageCircle className="w-4 h-4" />
                   </Button>
                   {isAdmin && order.status === 'Pending' && (
                     <Button size="icon" variant="ghost" className="text-green-600 hover:bg-green-50 rounded-xl" onClick={() => updateStatus(order, 'Approved')}>
                       <CheckCircle className="w-5 h-5" />
                     </Button>
                   )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
