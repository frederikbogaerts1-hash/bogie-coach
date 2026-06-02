'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Camera, Send } from 'lucide-react';
import { apiPost } from '@/lib/api';

interface VoedingAnalyse {
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  insulinScore: number;
  advice: string;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function VoedingModule() {
  const [meal, setMeal] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<VoedingAnalyse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const analyse = async (image?: string) => {
    if (!meal && !image) return;
    setBusy(true);
    setError(null);
    try {
      const data = await apiPost<{ analyse: VoedingAnalyse }>('/api/voeding', { meal, image });
      setResult(data.analyse);
      setMeal('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Er ging iets mis.');
    } finally {
      setBusy(false);
    }
  };

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    await analyse(dataUrl);
  };

  return (
    <div className="flex flex-col min-h-[100dvh] p-6 text-white">
      <header className="flex items-center mb-8">
        <Link href="/" className="p-2 -ml-2 rounded-full hover:bg-zinc-900 active:bg-zinc-800 transition">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-xl font-bold ml-4">Voeding &amp; Tracking</h1>
      </header>

      <div className="flex-1 flex flex-col space-y-6">
        <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800">
          <h2 className="font-semibold text-lg mb-4 text-green-400">Snelle invoer</h2>

          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={onPhoto}
          />
          <button
            onClick={() => fileInput.current?.click()}
            disabled={busy}
            className="w-full bg-zinc-800 p-4 rounded-2xl flex items-center justify-center gap-2 active:bg-zinc-700 transition mb-4 disabled:opacity-50 min-h-[52px]"
          >
            <Camera size={20} />
            <span>Maak foto van maaltijd</span>
          </button>

          <div className="relative">
            <input
              type="text"
              value={meal}
              onChange={(e) => setMeal(e.target.value)}
              placeholder="Of typ wat je eet…"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 px-4 pr-14 focus:outline-none focus:border-green-500 transition"
              onKeyDown={(e) => e.key === 'Enter' && analyse()}
            />
            <button
              onClick={() => analyse()}
              disabled={busy || !meal}
              aria-label="Analyseer"
              className="absolute right-2 top-2 p-2 bg-green-500 disabled:bg-zinc-700 rounded-xl text-black"
            >
              <Send size={18} />
            </button>
          </div>
        </div>

        {busy && (
          <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-center text-sm animate-pulse text-zinc-400">
            Superbrein analyseert insulinerespons…
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
            {error}
          </div>
        )}

        {result && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4">
            <h3 className="font-semibold text-green-400">{result.description}</h3>
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'Kcal', value: result.calories },
                { label: 'Eiwit', value: `${result.protein}g` },
                { label: 'Koolh.', value: `${result.carbs}g` },
                { label: 'Vet', value: `${result.fat}g` },
              ].map((m) => (
                <div key={m.label} className="bg-zinc-950 rounded-xl p-2">
                  <div className="text-xs text-zinc-500">{m.label}</div>
                  <div className="font-bold">{m.value}</div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-zinc-400">Insulinerespons:</span>
              <span className="font-semibold text-green-400">{result.insulinScore}/10</span>
            </div>
            <p className="text-sm leading-relaxed text-green-50/90">{result.advice}</p>
          </div>
        )}
      </div>
    </div>
  );
}
