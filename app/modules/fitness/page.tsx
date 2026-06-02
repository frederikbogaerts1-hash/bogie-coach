'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, TrendingUp, CheckCircle2 } from 'lucide-react';
import { apiPost } from '@/lib/api';

interface Exercise {
  name: string;
  sets: number;
  reps: number;
  weight: string;
  instructions: string;
}
interface FitnessCoach {
  coachTip: string;
  exercises: Exercise[];
}

const INTENSITIES = ['licht', 'gemiddeld', 'zwaar'] as const;

export default function FitnessModule() {
  const [goal, setGoal] = useState('');
  const [durationMin, setDurationMin] = useState(45);
  const [intensity, setIntensity] = useState<(typeof INTENSITIES)[number]>('gemiddeld');
  const [busy, setBusy] = useState(false);
  const [coach, setCoach] = useState<FitnessCoach | null>(null);
  const [done, setDone] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const data = await apiPost<{ coach: FitnessCoach }>('/api/fitness', {
        goal,
        durationMin,
        intensity,
      });
      setCoach(data.coach);
      setDone({});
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
        <h1 className="text-xl font-bold ml-4">Fitness &amp; Fysiek</h1>
      </header>

      <div className="flex-1 flex flex-col space-y-5">
        <div className="bg-zinc-900 p-5 rounded-3xl border border-zinc-800 space-y-4">
          <input
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Doel (bijv. kracht, vetverlies, full body)"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm focus:outline-none focus:border-orange-500 transition"
          />
          <div className="flex items-center gap-3">
            <label className="text-sm text-zinc-400 flex-1">Duur (min)</label>
            <input
              type="number"
              min={10}
              max={120}
              value={durationMin}
              onChange={(e) => setDurationMin(Number(e.target.value))}
              className="w-24 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-center focus:outline-none focus:border-orange-500"
            />
          </div>
          <div className="flex gap-2">
            {INTENSITIES.map((i) => (
              <button
                key={i}
                onClick={() => setIntensity(i)}
                className={`flex-1 py-3 rounded-xl text-sm capitalize transition ${
                  intensity === i ? 'bg-orange-500 text-black font-medium' : 'bg-zinc-950 text-zinc-400'
                }`}
              >
                {i}
              </button>
            ))}
          </div>
          <button
            onClick={generate}
            disabled={busy}
            className="w-full bg-orange-500 text-black py-3 rounded-xl font-medium active:bg-orange-600 transition disabled:opacity-50"
          >
            {busy ? 'Superbrein stelt workout samen…' : 'Genereer workout'}
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
            {error}
          </div>
        )}

        {coach && (
          <>
            <div className="bg-orange-500/10 border border-orange-500/20 p-4 rounded-2xl flex items-start gap-3">
              <TrendingUp className="text-orange-400 mt-1 shrink-0" size={20} />
              <p className="text-sm text-orange-50/90 leading-tight">{coach.coachTip}</p>
            </div>
            <div className="space-y-3">
              {coach.exercises.map((ex, i) => (
                <div
                  key={i}
                  onClick={() => setDone((d) => ({ ...d, [i]: !d[i] }))}
                  className={`p-4 rounded-2xl border transition-all flex items-center justify-between cursor-pointer active:scale-[0.98] ${
                    done[i] ? 'bg-zinc-900 border-zinc-800 opacity-60' : 'bg-zinc-900 border-zinc-700'
                  }`}
                >
                  <div className="pr-3">
                    <h3 className={`font-semibold ${done[i] ? 'line-through text-zinc-500' : 'text-zinc-100'}`}>
                      {ex.name}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      {ex.sets}×{ex.reps} @ <span className="text-orange-400 font-medium">{ex.weight}</span>
                    </p>
                    {ex.instructions && (
                      <p className="text-xs text-zinc-500 mt-1 leading-tight">{ex.instructions}</p>
                    )}
                  </div>
                  <CheckCircle2 className={done[i] ? 'text-green-500' : 'text-zinc-700'} size={28} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
