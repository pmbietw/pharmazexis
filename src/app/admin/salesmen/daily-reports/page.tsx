
'use client';

import React, { useState, useMemo } from 'react';
import { useFirestore, useUser, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, where, doc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Send, IndianRupee, MapPin, ClipboardList, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export default function DailyReportsPage() {
  const db = useFirestore();
  const { user } = useUser();
  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user?.uid]);
  const { data: profile } = useDoc(userDocRef);
  const adminId = profile?.role === 'SALESMAN' ? profile.adminId : user?.uid;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [report, setReport] = useState({
    visitsCount: '',
    newOrdersCount: '',
    collectionAmount: '',
    travelExpense: '',
    summary: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !adminId) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'daily_reports'), {
        salesmanId: user.uid,
        salesmanName: profile?.displayName || user.email,
        adminId: adminId,
        date: format(new Date(), 'yyyy-MM-dd'),
        visitsCount: parseInt(report.visitsCount) || 0,
        newOrdersCount: parseInt(report.newOrdersCount) || 0,
        collectionAmount: parseFloat(report.collectionAmount) || 0,
        travelExpense: parseFloat(report.travelExpense) || 0,
        summary: report.summary,
        status: 'Submitted',
        createdAt: serverTimestamp()
      });

      toast({ title: "DCR Submitted Successfully" });
      setReport({ visitsCount: '', newOrdersCount: '', collectionAmount: '', travelExpense: '', summary: '' });
    } catch (error) {
      toast({ variant: "destructive", title: "Error Submitting Report" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-32 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">End of Day (DCR)</h1>
        <p className="text-muted-foreground text-xs font-black uppercase tracking-widest mt-1">Final Summary & TA/DA Claim</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <Card className="rounded-[3rem] border-none shadow-sm bg-white p-10">
          <CardContent className="p-0 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase">Total Visits Today *</Label>
                <Input type="number" className="h-14 rounded-2xl bg-slate-50 border-none font-black text-xl" value={report.visitsCount} onChange={e => setReport({...report, visitsCount: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase">New Orders Booked</Label>
                <Input type="number" className="h-14 rounded-2xl bg-slate-50 border-none font-black text-xl" value={report.newOrdersCount} onChange={e => setReport({...report, newOrdersCount: e.target.value})} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase">Total Collection (₹)</Label>
                <Input type="number" className="h-14 rounded-2xl bg-green-50 border-none font-black text-green-600 text-xl" value={report.collectionAmount} onChange={e => setReport({...report, collectionAmount: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase">Travel Expense / TA-DA (₹)</Label>
                <Input type="number" className="h-14 rounded-2xl bg-amber-50 border-none font-black text-amber-600 text-xl" value={report.travelExpense} onChange={e => setReport({...report, travelExpense: e.target.value})} />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase">Daily Summary / Challenges</Label>
              <Textarea className="rounded-2xl bg-slate-50 border-none font-bold min-h-[120px]" placeholder="Explain market feedback or issues..." value={report.summary} onChange={e => setReport({...report, summary: e.target.value})} required />
            </div>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full h-20 text-2xl font-black gap-3 shadow-2xl rounded-[2rem] bg-slate-900 text-white" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="w-8 h-8 animate-spin" /> : <><Send className="w-8 h-8" /> SUBMIT DAILY CALL REPORT</>}
        </Button>
      </form>
    </div>
  );
}
