'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileText, 
  Package, 
  TrendingUp,
  Users,
  FileSpreadsheet,
  Globe,
  Loader2
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function ReportsPage() {
  const db = useFirestore();
  const { user } = useUser();
  
  const profileQuery = useMemoFirebase(() => {
    if (!user?.email) return null;
    return query(collection(db, 'users'), where('email', '==', user.email.toLowerCase().trim()));
  }, [db, user?.email]);
  
  const { data: profileList, loading: profileLoading } = useCollection(profileQuery);
  const profile = profileList?.[0] as any;
  
  const adminId = profile?.role === 'SALESMAN' ? profile.adminId : profile?.id || user?.uid;
  const isMasterAdmin = user?.email === 'shreesh@zexiss.com' || profile?.role === 'SUPER_ADMIN';

  const productsQuery = useMemoFirebase(() => {
    if (!adminId && !isMasterAdmin) return null;
    if (isMasterAdmin) return query(collection(db, 'products'), orderBy('name', 'asc'));
    return query(collection(db, 'products'), where('adminId', '==', adminId), orderBy('name', 'asc'));
  }, [db, adminId, isMasterAdmin]);
  const { data: products } = useCollection(productsQuery);

  const ordersQuery = useMemoFirebase(() => {
    if (!adminId && !isMasterAdmin) return null;
    if (isMasterAdmin) return query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    return query(collection(db, 'orders'), where('adminId', '==', adminId), orderBy('createdAt', 'desc'));
  }, [db, adminId, isMasterAdmin]);
  const { data: orders } = useCollection(ordersQuery);

  const staffQuery = useMemoFirebase(() => {
    if (!adminId && !isMasterAdmin) return null;
    if (isMasterAdmin) return query(collection(db, 'users'), where('role', '==', 'ADMIN'));
    return query(collection(db, 'users'), where('adminId', '==', adminId));
  }, [db, adminId, isMasterAdmin]);
  const { data: staff } = useCollection(staffQuery);

  const exportToExcel = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
      toast({ variant: "destructive", title: "No Data Available", description: "Cannot generate report without data." });
      return;
    }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    XLSX.writeFile(wb, `${filename}.xlsx`);
    toast({ title: "Excel Report Generated", description: `File ${filename}.xlsx is ready.` });
  };

  const exportToPDF = (type: string) => {
    const doc = new jsPDF() as any;
    const companyName = 'ZEXISS PHARMA - ASHOK NAGAR, ETAWAH';
    doc.setFontSize(20);
    doc.setTextColor(48, 82, 229);
    doc.text(companyName, 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`EXECUTIVE BI REPORT: ${type.toUpperCase()}`, 14, 28);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 34);

    let tableData = [];
    let headers = [];
    if (type === 'inventory') {
      headers = [['Name', 'Formula', 'Batch', 'Stock', 'PTR']];
      tableData = (products || []).map((p: any) => [p.name, p.formula, p.batch, p.quantity, p.ptr]);
    } else if (type === 'sales') {
      headers = [['Date', 'Customer', 'Total', 'Status']];
      tableData = (orders || []).map((o: any) => [o.date, o.customerName, o.grandTotal, o.status]);
    } else if (type === 'staff') {
      headers = [['Name', 'UID', 'Role', 'Status']];
      tableData = (staff || []).map((s: any) => [s.displayName, s.customId, s.role, s.status]);
    }

    if (tableData.length === 0) {
      toast({ variant: "destructive", title: "No Data", description: "Nothing to export for this category." });
      return;
    }

    doc.autoTable({ 
      head: headers, 
      body: tableData, 
      startY: 40, 
      theme: 'grid', 
      headStyles: { fillColor: [48, 82, 229] } 
    });
    doc.save(`Zexiss_${type}_${new Date().getTime()}.pdf`);
    toast({ title: "PDF Executive Report Ready", description: "Downloaded successfully." });
  };

  const reportTypes = [
    { id: 'sales', title: 'Sales Analytics', desc: 'Billing history & recovery logs.', icon: TrendingUp, color: 'text-blue-600 bg-blue-50', data: orders },
    { id: 'inventory', title: 'Stock Audit', desc: 'Medicine inventory & expiry details.', icon: Package, color: 'text-amber-600 bg-amber-50', data: products },
    { id: 'staff', title: 'Force Insight', desc: 'Staff activity & performance metrics.', icon: Users, color: 'text-purple-600 bg-purple-50', data: staff },
  ];

  if (profileLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin text-primary w-12 h-12" />
      </div>
    );
  }

  return (
    <div className="space-y-12 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">Executive Intelligence</h1>
          <p className="text-muted-foreground font-black text-[10px] uppercase tracking-widest mt-1">Zexiss Enterprise Analytics (ZEXISS ERP)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {reportTypes.map((report) => (
          <Card key={report.id} className="rounded-[4rem] border-none shadow-sm hover:shadow-2xl transition-all bg-white overflow-hidden group">
            <CardContent className="p-12 space-y-8">
              <div className={cn("p-6 rounded-[2.5rem] w-20 h-20 flex items-center justify-center mb-4 transition-transform group-hover:scale-110", report.color)}>
                <report.icon className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-3xl font-black tracking-tighter uppercase leading-tight">{report.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed font-bold">{report.desc}</p>
              </div>
              <div className="flex flex-col gap-3 pt-4">
                <Button onClick={() => exportToPDF(report.id)} className="h-16 rounded-2xl gap-3 font-black text-xs bg-slate-900 text-white hover:bg-slate-800 transition-all">
                  <FileText className="w-5 h-5" /> GENERATE PDF
                </Button>
                <Button variant="outline" onClick={() => exportToExcel(report.data || [], `Zexiss_${report.id}`)} className="h-16 rounded-2xl gap-3 font-black text-xs border-slate-100 hover:bg-green-50 hover:text-green-600 transition-all">
                  <FileSpreadsheet className="w-5 h-5 text-green-600" /> EXPORT EXCEL
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="rounded-[5rem] bg-slate-900 text-white p-20 relative overflow-hidden shadow-3xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-primary/20 rounded-full blur-[120px] -mr-40 -mt-40"></div>
        <div className="relative z-10 space-y-10">
          <div className="space-y-4">
            <h2 className="text-5xl font-black tracking-tighter uppercase leading-none">Zexiss Overview</h2>
            <p className="text-slate-400 font-bold max-w-xl text-lg uppercase tracking-widest">Real-time enterprise synchronization active.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
             <div className="bg-white/5 backdrop-blur-md p-10 rounded-[3.5rem] border border-white/10 group hover:bg-white/10 transition-all">
                <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-3">Total SKUs</p>
                <p className="text-6xl font-black tracking-tighter group-hover:scale-110 transition-transform">{products?.length || 0}</p>
             </div>
             <div className="bg-white/5 backdrop-blur-md p-10 rounded-[3.5rem] border border-white/10 group hover:bg-white/10 transition-all">
                <p className="text-[10px] font-black uppercase tracking-widest text-green-400 mb-3">Orders (MTD)</p>
                <p className="text-6xl font-black tracking-tighter group-hover:scale-110 transition-transform">{orders?.length || 0}</p>
             </div>
             <div className="bg-white/5 backdrop-blur-md p-10 rounded-[3.5rem] border border-white/10 group hover:bg-white/10 transition-all">
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-400 mb-3">Active Staff</p>
                <p className="text-6xl font-black tracking-tighter group-hover:scale-110 transition-transform">{staff?.length || 0}</p>
             </div>
          </div>
        </div>
      </Card>
    </div>
  );
}