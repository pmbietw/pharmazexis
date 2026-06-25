'use client';

import React, { useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { useAuth, useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ShieldCheck, ArrowLeft, Loader2, UserPlus, LogIn, Pill, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from '@/hooks/use-toast';

type ViewState = 'CHOICE' | 'LOGIN' | 'REGISTER' | 'FORGOT_PASSWORD';

export default function LoginPage() {
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();
  
  const [view, setView] = useState<ViewState>('CHOICE');
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const normalizedEmail = email.toLowerCase().trim();
    try {
      await signInWithEmailAndPassword(auth, normalizedEmail, password);
      toast({ title: 'Welcome', description: 'Accessing Zexiss ERP Portal...' });
      router.push('/admin');
    } catch (err: any) {
      console.error("Login Error:", err.code);
      let msg = "Check your email/password.";
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        msg = "Email या Password गलत है। अगर आप नए स्टाफ हैं, तो पहले 'Register' करें।";
      }
      toast({ variant: 'destructive', title: 'Login Failed', description: msg });
    } finally { setLoading(false); }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const normalizedEmail = email.toLowerCase().trim();

    try {
      const q = query(collection(db, 'users'), where('email', '==', normalizedEmail), limit(1));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty && normalizedEmail !== 'shreesh@zexiss.com') {
        toast({ 
          variant: "destructive", 
          title: "Not Pre-Approved", 
          description: "आपका ईमेल स्टाफ रिकॉर्ड में नहीं है। कृपया एडमिन से संपर्क करें।" 
        });
        setLoading(false);
        return;
      }

      await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      toast({ title: "Account Created", description: "Zexiss Registration successful!" });
      router.push('/admin');
    } catch (err: any) {
      console.error("Reg Error:", err);
      let errorMsg = "Registration विफल रही।";
      if (err.code === 'auth/email-already-in-use') {
        errorMsg = "यह ईमेल पहले से रजिस्टर है। कृपया लॉगिन (Sign In) करें।";
        setView('LOGIN'); 
      }
      toast({ variant: "destructive", title: "Error", description: errorMsg });
    } finally { setLoading(false); }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({ variant: "destructive", title: "Missing Email", description: "Reset link के लिए ईमेल भरें।" });
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.toLowerCase().trim());
      toast({ title: "Email Sent", description: "Password reset link भेज दी गई है।" });
      setView('LOGIN');
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 relative overflow-hidden">
      <Card className="w-full max-w-lg border-none shadow-2xl rounded-[2.5rem] bg-white overflow-hidden">
        <CardHeader className="pt-10 pb-6 text-center space-y-2">
          <div className="flex justify-center">
            <div className="relative w-20 h-20 flex items-center justify-center bg-blue-50 rounded-3xl shadow-xl transition-transform hover:scale-105">
              <Pill className="text-blue-600 w-12 h-12 absolute -rotate-12 opacity-50" />
              <span className="text-4xl font-black text-slate-900 relative z-10">Z</span>
            </div>
          </div>
          <div>
            <CardTitle className="text-4xl font-headline font-black text-slate-900 tracking-tighter uppercase">Zexiss ERP</CardTitle>
            <CardDescription className="text-xs font-black uppercase tracking-widest text-blue-600 mt-1">Market Winner Portal</CardDescription>
          </div>
        </CardHeader>

        <CardContent className="px-8 pb-10">
          {view === 'CHOICE' && (
            <div className="space-y-4 animate-in fade-in duration-500">
              <div className="grid grid-cols-1 gap-4">
                <Button onClick={() => setView('LOGIN')} className="h-28 rounded-[2rem] flex flex-col gap-2 bg-primary shadow-xl">
                  <LogIn className="w-8 h-8 text-white" />
                  <div className="text-center">
                    <span className="block text-lg font-bold">Sign In</span>
                    <p className="text-[10px] opacity-70">Staff Login / लॉगिन करें</p>
                  </div>
                </Button>
                <Button variant="outline" onClick={() => setView('REGISTER')} className="h-28 rounded-[2rem] flex flex-col gap-2 border-2 border-blue-100 bg-blue-50/50">
                  <UserPlus className="w-8 h-8 text-blue-600" />
                  <div className="text-center">
                    <span className="block text-lg font-bold text-blue-700">Staff Register</span>
                    <p className="text-[10px] text-slate-500">First time setup / पहली बार</p>
                  </div>
                </Button>
              </div>
            </div>
          )}

          {view === 'LOGIN' && (
            <form onSubmit={handleLogin} className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <button type="button" onClick={() => setView('CHOICE')} className="flex items-center gap-2 text-primary font-bold text-sm hover:underline"><ArrowLeft className="w-4 h-4" /> Back</button>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Email (Registered with Zexiss)</Label>
                  <Input type="email" placeholder="user@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-12 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required className="h-12 rounded-xl" />
                </div>
                <div className="flex justify-between items-center">
                  <button type="button" onClick={() => setView('FORGOT_PASSWORD')} className="text-xs font-bold text-primary hover:underline">Forgot Password?</button>
                  <button type="button" onClick={() => setView('REGISTER')} className="text-xs font-bold text-slate-500 hover:text-primary">New Staff? Register</button>
                </div>
              </div>
              <Button type="submit" className="w-full h-14 rounded-2xl text-lg font-black" disabled={loading}>
                {loading ? <Loader2 className="animate-spin w-6 h-6" /> : 'SIGN IN TO PORTAL'}
              </Button>
            </form>
          )}

          {view === 'REGISTER' && (
            <form onSubmit={handleRegister} className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <button type="button" onClick={() => setView('CHOICE')} className="flex items-center gap-2 text-primary font-bold text-sm hover:underline"><ArrowLeft className="w-4 h-4" /> Back</button>
              <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex gap-3 mb-4">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                <p className="text-[10px] text-blue-700 font-bold leading-relaxed">
                  वही ईमेल इस्तेमाल करें जो एडमिन ने Zexiss में रजिस्टर किया है।
                </p>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input type="email" placeholder="user@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-12 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label>Set Password</Label>
                  <Input type="password" placeholder="Min 6 characters" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required className="h-12 rounded-xl" />
                </div>
                <div className="flex justify-end">
                  <button type="button" onClick={() => setView('LOGIN')} className="text-xs font-bold text-slate-500 hover:text-primary">Back to Login</button>
                </div>
              </div>
              <Button type="submit" className="w-full h-14 rounded-2xl text-lg font-black bg-blue-600 hover:bg-blue-700 text-white" disabled={loading}>
                {loading ? <Loader2 className="animate-spin w-6 h-6" /> : 'REGISTER & START'}
              </Button>
            </form>
          )}

          {view === 'FORGOT_PASSWORD' && (
            <form onSubmit={handleForgotPassword} className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <button type="button" onClick={() => setView('LOGIN')} className="flex items-center gap-2 text-primary font-bold text-sm hover:underline"><ArrowLeft className="w-4 h-4" /> Back to Login</button>
              <div className="space-y-2">
                <Label>Email Address</Label>
                <Input type="email" placeholder="user@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-12 rounded-xl" />
              </div>
              <Button type="submit" className="w-full h-14 rounded-2xl text-lg font-black shadow-lg" disabled={loading}>
                {loading ? <Loader2 className="animate-spin w-6 h-6" /> : 'SEND RESET LINK'}
              </Button>
            </form>
          )}
        </CardContent>
        <CardFooter className="bg-slate-50 border-t py-4 justify-center text-[10px] text-slate-400 font-bold uppercase tracking-widest">
          © 2024 zexiss.shop ERP • Secure Portal
        </CardFooter>
      </Card>
    </div>
  );
}
