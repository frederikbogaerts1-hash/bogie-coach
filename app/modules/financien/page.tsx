'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { apiPost } from '@/lib/api';

interface Tx {
  description: string;
  amount: number;
  category: string;
  isRecurring: boolean;
}

export default function FinancienModule() {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    const parsed = Number(amount);
    if (!description || Number.isNaN(parsed)) {
      setError('Vul een omschrijving en een geldig bedrag in.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const data = await apiPost<{ result: { category: string; isRecurring: boolean } }>(
        '/api/financien',
        { description, amount: parsed },
      );
      setTxs((prev) => [
        { description, amount: parsed, category: data.result.category, isRecurring: data.result.isRecurring },
        ...prev,
      ]);
      setDescription('');
      setAmount('');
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
        <h1 className="text-xl font-bold ml-4">Financiën &amp; Budget</h1>
      </header>

      <div className="flex-1 flex flex-col space-y-6">
        <div className="bg-zinc-900 p-5 rounded-3xl border border-zinc-800 space-y-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Omschrijving (bijv. Albert Heijn)"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm focus:outline-none focus:border-yellow-500 transition"
          />
          <input
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Bedrag (negatief = uitgave)"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm focus:outline-none focus:border-yellow-500 transition"
          />
          <button
            onClick={add}
            disabled={busy}
            className="w-full bg-yellow-500 text-black py-3 rounded-xl font-medium active:bg-yellow-600 transition disabled:opacity-50"
          >
            {busy ? 'Superbrein classificeert…' : 'Toevoegen & classificeren'}
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">
            {error}
          </div>
        )}

        {txs.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider pl-2">
              Transacties
            </h3>
            {txs.map((tx, i) => {
              const isIn = tx.amount >= 0;
              return (
                <div
                  key={i}
                  className="flex items-center justify-between p-4 bg-zinc-900 rounded-2xl border border-zinc-800"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-full ${
                        isIn ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                      }`}
                    >
                      {isIn ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                    </div>
                    <div>
                      <p className="font-semibold text-zinc-100 text-sm">{tx.description}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {tx.category}
                        <span className="text-yellow-500/60"> • Superbrein geclassificeerd</span>
                        {tx.isRecurring && <span className="text-zinc-500"> • terugkerend</span>}
                      </p>
                    </div>
                  </div>
                  <span className={`font-medium ${isIn ? 'text-green-400' : 'text-zinc-100'}`}>
                    {isIn ? '+' : '-'}€{Math.abs(tx.amount).toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
