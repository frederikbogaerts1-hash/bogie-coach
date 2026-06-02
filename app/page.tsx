'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Apple, Dumbbell, Moon, Briefcase, Wallet, Brain, LogOut, Camera, Mic } from 'lucide-react';
import { getSupabaseBrowser } from '@/lib/supabase/client';
import { getDashboardData } from '@/lib/dashboard';

const MODULES = [
  { id: 'voeding', title: 'Voeding', icon: Apple, color: 'text-green-400' },
  { id: 'fitness', title: 'Fitness', icon: Dumbbell, color: 'text-orange-400' },
  { id: 'slaap', title: 'Slaap', icon: Moon, color: 'text-indigo-400' },
  { id: 'business', title: 'Business', icon: Briefcase, color: 'text-blue-400' },
  { id: 'financien', title: 'Financiën', icon: Wallet, color: 'text-yellow-400' },
  { id: 'mentaal', title: 'Mentaal', icon: Brain, color: 'text-purple-400' },
] as const;

interface DashboardData {
  sleep: { hours_slept: number; calculated_sleep_debt: number };
  inMyPocket: number;
  priorities: { id: string; action_text: string; is_completed: boolean }[];
}

export default function Home() {
  const router = useRouter();
  const [dashData, setDashData] = useState<DashboardData | null>(null);

  useEffect(() => {
    // Warm up session
    getSupabaseBrowser().auth.getUser().catch(console.error);
    // Fetch metrics
    getDashboardData().then(setDashData).catch(console.error);
  }, []);

  const handleLogout = async () => {
    await getSupabaseBrowser().auth.signOut();
    router.replace('/login');
  };

  return (
    <main className="flex-1 flex flex-col p-6 pt-12 pb-[max(2rem,env(safe-area-inset-bottom))] bg-zinc-950 text-white min-h-[100dvh] font-sans">
      <header className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight mb-1 text-white">Bogie</h1>
          <p className="text-zinc-400 text-sm font-medium">
            Je persoonlijke God App
          </p>
        </div>
        <button
          onClick={handleLogout}
          aria-label="Uitloggen"
          className="p-3 -mr-2 rounded-full text-zinc-500 hover:text-white hover:bg-zinc-900 active:bg-zinc-800 transition"
        >
          <LogOut size={20} />
        </button>
      </header>

      <div className="flex-1 flex flex-col gap-4">
        {/* TOP ROW: In My Pocket & Energy */}
        <div className="grid grid-cols-2 gap-4">
          <Link href="/modules/financien" className="bg-zinc-900 rounded-3xl p-5 border border-zinc-800 shadow-sm active:scale-[0.98] transition">
            <div className="flex items-center gap-2 mb-2 text-yellow-400">
              <Wallet size={18} />
              <span className="text-xs font-bold uppercase tracking-wider">In Pocket</span>
            </div>
            <div className="text-2xl font-bold">€{dashData?.inMyPocket?.toFixed(2) || '0.00'}</div>
            <div className="text-xs text-zinc-500 mt-1">Budget deze week</div>
          </Link>
          
          <Link href="/modules/slaap" className="bg-zinc-900 rounded-3xl p-5 border border-zinc-800 shadow-sm active:scale-[0.98] transition">
            <div className="flex items-center gap-2 mb-2 text-indigo-400">
              <Moon size={18} />
              <span className="text-xs font-bold uppercase tracking-wider">Energie</span>
            </div>
            <div className="text-2xl font-bold">
              {dashData?.sleep?.calculated_sleep_debt && dashData.sleep.calculated_sleep_debt > 0 
                ? `-${dashData.sleep.calculated_sleep_debt}h` 
                : '100%'}
            </div>
            <div className="text-xs text-zinc-500 mt-1">Slaapschuld</div>
          </Link>
        </div>

        {/* MIDDLE: 3 Priorities */}
        <div className="bg-zinc-900 rounded-3xl p-5 border border-zinc-800 shadow-sm">
           <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-blue-400">
                <Briefcase size={18} />
                <span className="text-xs font-bold uppercase tracking-wider">Prioriteiten</span>
              </div>
              <Link href="/modules/business" className="text-xs font-medium bg-blue-500/10 px-3 py-1 rounded-full text-blue-400">Alles zien</Link>
            </div>
            
            <div className="space-y-3">
              {dashData?.priorities && dashData.priorities.length > 0 ? (
                dashData.priorities.map((p, i) => (
                  <div key={p.id} className="flex items-center gap-3 p-3 rounded-2xl bg-zinc-950 border border-zinc-800/50">
                    <div className="w-6 h-6 rounded-full border border-zinc-700 flex items-center justify-center text-xs text-zinc-500 font-medium shrink-0">{i + 1}</div>
                    <span className="text-sm font-medium text-zinc-300 line-clamp-1">{p.action_text}</span>
                  </div>
                ))
              ) : (
                <div className="text-sm text-zinc-500 text-center py-4">Geen actieve prioriteiten.</div>
              )}
            </div>
        </div>

        {/* MODULES GRID */}
        <div className="grid grid-cols-3 gap-3">
          {MODULES.map((mod) => (
            <Link
              key={mod.id}
              href={`/modules/${mod.id}`}
              className="flex flex-col items-center justify-center py-4 px-2 rounded-3xl bg-zinc-900 border border-zinc-800 active:scale-95 active:bg-zinc-800 transition-all shadow-sm"
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              <div className={`mb-2 ${mod.color}`}>
                <mod.icon size={24} strokeWidth={2} />
              </div>
              <h2 className="text-[11px] font-semibold tracking-wide text-zinc-300">{mod.title}</h2>
            </Link>
          ))}
        </div>

        {/* QUICK ADD BUTTON */}
        <div className="mt-auto pt-4">
           <button className="w-full relative group active:scale-[0.98] transition">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-orange-500 rounded-3xl blur opacity-40 group-active:opacity-60 transition duration-300"></div>
              <div className="relative bg-zinc-900 border border-zinc-800 rounded-3xl p-4 flex items-center justify-center gap-4">
                  <div className="p-3 bg-zinc-800 rounded-full text-white"><Camera size={20}/></div>
                  <span className="font-bold text-lg">Brain Dump</span>
                  <div className="p-3 bg-zinc-800 rounded-full text-white"><Mic size={20}/></div>
              </div>
           </button>
        </div>
      </div>
    </main>
  );
}
