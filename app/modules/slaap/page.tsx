'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { apiPost } from '@/lib/api';

interface SlaapAdvies {
  advice: string;
  recommendedDeepWorkBlocks: number;
  sleepDebtNote: string;
}

export default function SlaapModule() {
  const [hoursSlept, setHoursSlept] = useState(7);
  const [qualityScore, setQualityScore] = useState(7);
  const [busy, setBusy] = useState(false);
  const [advies, setAdvies] = useState<SlaapAdvies | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const data = await apiPost<{ advies: SlaapAdvies }>('/api/slaap', {
        hoursSlept,
        qualityScore,
      });
      setAdvies(data.advies);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Er ging iets mis.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col min-h-[100dvh] p-6 text-white">
      <header className="flex items-center mb-8">
        <Link href="/" className="p-2 -ml-2 rounded-full hover:bg-zinc-900 active:bg-zinc-800 transition">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-xl font-bold ml-4">Slaap &amp; Energie</h1>
      </header>

      <div className="flex-1 flex flex-col space-y-6">
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl space-y-5">
          <div className="flex items-center gap-3">
            <Moon className="text-indigo-400 shrink-0" size={22} />
            <label className="text-sm text-zinc-400 flex-1">Uren geslapen: {hoursSlept}h</label>
            <input
              type="range"
              min={3}
              max={12}
              step={0.5}
              value={hoursSlept}
              onChange={(e) => setHoursSlept(Number(e.target.value))}
              className="w-40 accent-indigo-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <Sun className="text-indigo-400 shrink-0" size={22} />
            <label className="text-sm text-zinc-400 flex-1">Kwaliteit: {qualityScore}/10</label>
            <input
              type="range"
              min={1}
              max={10}
              value={qualityScore}
              onChange={(e) => setQualityScore(Number(e.target.value))}
              className="w-40 accent-indigo-500"
            />
          </div>
          <button
            onClick={submit}
            disabled={busy}
            className="w-full py-3 bg-indigo-500 text-white rounded-xl font-medium active:bg-indigo-600 transition disabled:opacity-50"
          >
            {busy ? 'Superbrein berekent circadiaans ritme…' : 'Vraag advies'}
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
            {error}
          </div>
        )}

        {advies && (
          <div className="bg-indigo-500/10 border border-indigo-500/20 p-5 rounded-3xl space-y-3">
            <h2 className="text-indigo-400 font-semibold">Circadiaans advies</h2>
            <p className="text-sm leading-relaxed text-indigo-50/80">{advies.advice}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="bg-indigo-500/20 px-3 py-1.5 rounded-lg text-xs">
                Deep work blokken: {advies.recommendedDeepWorkBlocks}
              </span>
            </div>
            <p className="text-xs text-indigo-200/60">{advies.sleepDebtNote}</p>
          </div>
        )}
      </div>
    </div>
  );
}
