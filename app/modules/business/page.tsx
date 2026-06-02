'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Play, Target, CheckSquare } from 'lucide-react';
import { apiPost } from '@/lib/api';

export default function BusinessModule() {
  const [goal, setGoal] = useState('');
  const [busy, setBusy] = useState(false);
  const [actions, setActions] = useState<{ text: string; done: boolean }[]>([]);
  const [error, setError] = useState<string | null>(null);

  const breakdown = async () => {
    if (!goal) return;
    setBusy(true);
    setError(null);
    try {
      const data = await apiPost<{ breakdown: { actions: string[] } }>('/api/business', { goal });
      setActions((data.breakdown.actions ?? []).map((text) => ({ text, done: false })));
      setGoal('');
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
        <h1 className="text-xl font-bold ml-4">Business &amp; Executie</h1>
      </header>

      <div className="flex-1 flex flex-col space-y-6">
        <div className="bg-zinc-900 p-5 rounded-3xl border border-zinc-800">
          <label className="text-sm text-zinc-400 font-medium mb-2 flex items-center">
            <Target size={16} className="mr-2" /> Nieuw project / doel
          </label>
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Bijv: Lanceer de nieuwe marketingcampagne…"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm focus:outline-none focus:border-blue-500 transition min-h-[100px] resize-none"
          />
          <button
            onClick={breakdown}
            disabled={busy}
            className="mt-3 w-full bg-blue-500 text-white py-3 rounded-xl font-medium active:bg-blue-600 transition flex justify-center items-center disabled:opacity-50"
          >
            {busy ? (
              <span className="animate-pulse">Superbrein ontleedt het doel…</span>
            ) : (
              <>
                Breek op in acties <Play size={16} className="ml-2" fill="currentColor" />
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
            {error}
          </div>
        )}

        {actions.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider pl-2">
              Directe acties
            </h3>
            {actions.map((action, i) => (
              <div
                key={i}
                onClick={() =>
                  setActions((prev) =>
                    prev.map((a, idx) => (idx === i ? { ...a, done: !a.done } : a)),
                  )
                }
                className={`p-4 rounded-2xl border transition flex items-start gap-3 cursor-pointer ${
                  action.done ? 'bg-zinc-900/50 border-zinc-800 opacity-50' : 'bg-zinc-900 border-zinc-700'
                }`}
              >
                <CheckSquare
                  className={`mt-0.5 shrink-0 ${action.done ? 'text-blue-500' : 'text-zinc-600'}`}
                  size={20}
                />
                <span className={`text-sm ${action.done ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                  {action.text}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
