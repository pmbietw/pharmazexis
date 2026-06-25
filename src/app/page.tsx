'use client';

import React from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, 
  ArrowRight, 
  Sparkles, 
  MapPin, 
  Pill, 
  Smartphone,
  Globe,
  Lock,
  MessageCircle,
  Zap,
  TrendingUp,
  Activity,
  CheckCircle2,
  Users2,
  LayoutDashboard
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Image from 'next/image';

/**
 * Zexiss Pharma Premium Landing Page (www.zexiss.shop)
 * Built with Dark Blue & White Tech Theme.
 * Zero-Cost Architecture.
 */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-body selection:bg-primary/10 overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 group cursor-pointer">
            <div className="relative w-12 h-12 flex items-center justify-center bg-blue-600 rounded-2xl shadow-xl transition-transform group-hover:scale-110">
              <Pill className="text-white w-7 h-7 absolute -rotate-12" />
              <span className="text-2xl font-black text-white relative z-10">Z</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-headline font-black tracking-tighter uppercase leading-none text-slate-900">ZEXISS</span>
              <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest leading-none mt-1">Pharma ERP</span>
            </div>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <Link href="#features" className="text-sm font-black text-slate-500 hover:text-blue-600 transition-colors uppercase tracking-widest">Technology</Link>
            <Link href="#how-it-works" className="text-sm font-black text-slate-500 hover:text-blue-600 transition-colors uppercase tracking-widest">Guide</Link>
            <Button asChild className="rounded-full px-8 h-12 font-black bg-slate-900 text-white hover:bg-slate-800 shadow-2xl transition-all hover:scale-105 border-none">
              <Link href="/login">Launch Portal</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-48 pb-32 relative bg-white overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.05)_0%,transparent_70%)] -z-10"></div>
        <div className="max-w-7xl mx-auto px-6 text-center space-y-12">
          <div className="inline-flex items-center gap-2 px-6 py-2 bg-blue-50 rounded-full border border-blue-100 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-600">The Market Winner System v5.0</span>
          </div>
          
          <h1 className="text-6xl md:text-9xl font-headline font-black leading-[0.85] tracking-tighter text-slate-900 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
            Zexiss - Future of Pharma <br />
            <span className="text-blue-600">Sales Automation.</span>
          </h1>
          
          <p className="text-xl text-slate-500 leading-relaxed max-w-2xl mx-auto font-medium animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300">
            Ultimate ERP for Distribution & SFA. Paperless billing, GPS-tracked field force, and 0-cost infrastructure.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center pt-8 animate-in fade-in slide-in-from-bottom-16 duration-1000 delay-500">
            <Button asChild size="lg" className="h-20 px-12 rounded-[2rem] font-black gap-4 text-xl bg-blue-600 text-white hover:bg-blue-500 shadow-3xl shadow-blue-200 transition-all hover:-translate-y-2">
              <Link href="/login">ENTER PORTAL <ArrowRight className="w-6 h-6" /></Link>
            </Button>
            <Button variant="outline" size="lg" className="h-20 px-12 rounded-[2rem] font-black gap-4 text-xl border-slate-200 hover:bg-slate-50 text-slate-900" asChild>
              <Link href="https://wa.me/918923249933">Chat with Owner</Link>
            </Button>
          </div>
          
          <div className="pt-32 relative">
            <div className="relative max-w-6xl mx-auto aspect-[21/9] rounded-[4rem] overflow-hidden shadow-[0_50px_100px_-20px_rgba(0,0,0,0.1)] bg-slate-100 border-8 border-white group">
              <Image 
                src="https://picsum.photos/seed/zexiss-ui/1200/600" 
                alt="Zexiss Interface" 
                fill 
                className="object-cover group-hover:scale-105 transition-transform duration-1000"
                data-ai-hint="pharmaceutical dashboard"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent"></div>
              <div className="absolute bottom-12 left-12 right-12 flex justify-between items-end">
                <div className="text-left">
                  <Badge className="bg-white/20 backdrop-blur-md border-none text-white text-[10px] font-black uppercase px-4 py-2 mb-4">Enterprise Private System</Badge>
                  <p className="text-4xl font-black text-white uppercase tracking-tighter">Zexiss ERP Live</p>
                </div>
                <div className="flex gap-4">
                  <div className="bg-white/90 backdrop-blur-md p-5 rounded-[1.5rem] shadow-xl text-slate-900">
                    <TrendingUp className="w-8 h-8" />
                  </div>
                  <div className="bg-white/90 backdrop-blur-md p-5 rounded-[1.5rem] shadow-xl text-slate-900">
                    <Activity className="w-8 h-8" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-40 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-24">
            <h2 className="text-4xl font-black uppercase tracking-tighter text-slate-900">The Power of Zexiss</h2>
            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-4">Advanced Tech at Zero Server Cost</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              { 
                icon: ShieldCheck, 
                title: "Fake GPS Block", 
                desc: "Advanced logic that detects and blocks mock locations. Genuine market check-ins only.",
                color: "bg-green-50 text-green-600"
              },
              { 
                icon: MapPin, 
                title: "OSM Proximity", 
                desc: "Zero-cost map sorting. Shows nearest customers based on live GPS to save field time.",
                color: "bg-blue-50 text-blue-600"
              },
              { 
                icon: Zap, 
                title: "Auto-Compression", 
                desc: "Visits photos are auto-compressed to 100KB, ensuring zero storage costs for decades.",
                color: "bg-amber-50 text-amber-600"
              },
              { 
                icon: Lock, 
                title: "3-Tier Hierarchy", 
                desc: "Master Owner, Branch Managers, and Field Staff levels with strict data encryption.",
                color: "bg-purple-50 text-purple-600"
              },
              { 
                icon: Smartphone, 
                title: "Offline First", 
                desc: "Works in basements and dead-zones. Auto-syncs to Zexiss Live once signal is back.",
                color: "bg-red-50 text-red-600"
              },
              { 
                icon: MessageCircle, 
                title: "No-Save WA Intent", 
                desc: "Share invoices on WhatsApp without saving numbers. Instant professional communication.",
                color: "bg-emerald-50 text-emerald-600"
              }
            ].map((f, i) => (
              <div key={i} className="p-12 rounded-[3.5rem] bg-white shadow-sm border border-slate-100 hover:shadow-2xl transition-all group">
                <div className={`w-16 h-16 ${f.color} rounded-[1.5rem] flex items-center justify-center mb-8 group-hover:scale-110 transition-transform`}>
                  <f.icon className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black mb-4 uppercase tracking-tighter text-slate-900">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed font-medium">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="py-40 bg-white">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-5xl font-black uppercase tracking-tighter text-slate-900">Zexiss Experience</h2>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs mt-4">User-centric Guide to Automation</p>
          </div>
          
          <Tabs defaultValue="admin" className="w-full">
            <div className="flex justify-center mb-16">
              <TabsList className="bg-slate-100 h-16 p-2 rounded-[2rem] gap-2">
                <TabsTrigger value="admin" className="rounded-full px-12 font-black text-xs uppercase data-[state=active]:bg-slate-900 data-[state=active]:text-white">Admin / Manager</TabsTrigger>
                <TabsTrigger value="user" className="rounded-full px-12 font-black text-xs uppercase data-[state=active]:bg-blue-600 data-[state=active]:text-white">User / Field Staff</TabsTrigger>
              </TabsList>
            </div>
            
            <TabsContent value="admin" className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-4">
                  <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black">01</div>
                  <h4 className="font-black uppercase text-lg">Build Team</h4>
                  <p className="text-xs text-slate-500 font-bold">Add Managers & Salesmen. System auto-generates QR-Verified ID Cards.</p>
                </div>
                <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-4">
                  <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black">02</div>
                  <h4 className="font-black uppercase text-lg">Upload Stock</h4>
                  <p className="text-xs text-slate-500 font-bold">Bulk upload 1000+ meds via Excel with HSN & GST batch controls.</p>
                </div>
                <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-4">
                  <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black">03</div>
                  <h4 className="font-black uppercase text-lg">Live Command</h4>
                  <p className="text-xs text-slate-500 font-bold">Monitor live GPS route playbacks and verify real-time market DCRs.</p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="user" className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="p-8 bg-blue-50 rounded-[2.5rem] border border-blue-100 space-y-4">
                  <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center font-black">01</div>
                  <h4 className="font-black uppercase text-lg">GPS Check-in</h4>
                  <p className="text-xs text-blue-600 font-bold">Start visits at medical stores. GPS proximity shows closest store first.</p>
                </div>
                <div className="p-8 bg-blue-50 rounded-[2.5rem] border border-blue-100 space-y-4">
                  <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center font-black">02</div>
                  <h4 className="font-black uppercase text-lg">Smart Order</h4>
                  <p className="text-xs text-blue-600 font-bold">Take orders via voice typing. Share professional PDF bills on WhatsApp.</p>
                </div>
                <div className="p-8 bg-blue-50 rounded-[2.5rem] border border-blue-100 space-y-4">
                  <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center font-black">03</div>
                  <h4 className="font-black uppercase text-lg">Auto Recovery</h4>
                  <p className="text-xs text-blue-600 font-bold">Log payments. System auto-calculates and tracks outstanding balance.</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-24 border-t border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-12">
            <div className="space-y-4 text-center md:text-left">
              <div className="flex items-center gap-3 justify-center md:justify-start">
                <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white font-black text-xl">Z</div>
                <span className="text-2xl font-black uppercase tracking-tighter">ZEXISS PHARMA</span>
              </div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Ashok Nagar, Etawah (UP) • Professional ERP</p>
            </div>
            
            <div className="flex gap-8">
              <Link href="mailto:zexispharma@gmail.com" className="text-sm font-black text-slate-500 hover:text-blue-600 transition-colors uppercase tracking-widest">Email Support</Link>
              <Link href="tel:+918923249933" className="text-sm font-black text-slate-500 hover:text-blue-600 transition-colors uppercase tracking-widest">Call Desk</Link>
            </div>

            <div className="flex items-center gap-4">
               <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
                 <ShieldCheck className="w-6 h-6" />
               </div>
               <p className="text-[10px] font-black uppercase text-slate-400 leading-tight">Zexiss Verified <br /> Distribution</p>
            </div>
          </div>
          <div className="mt-20 pt-12 border-t border-slate-50 text-center">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">© 2024 Zexiss Pharma SFA Ecosystem. No server cost architecture.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
