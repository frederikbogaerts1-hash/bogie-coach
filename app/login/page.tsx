'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Brain } from 'lucide-react';
import { getSupabaseBrowser } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email || !password) {
      setMessage('Vul e-mail en wachtwoord in.');
      return;
    }
    setBusy(true);
    setMessage(null);
    const supabase = getSupabaseBrowser();

    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        setMessage('Account aangemaakt. Check eventueel je e-mail en log daarna in.');
        setMode('login');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace('/');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Er ging iets mis.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex-1 flex flex-col justify-center p-8">
      <div className="flex flex-col items-center mb-10">
        <div className="p-4 rounded-full bg-zinc-900 text-purple-400 mb-4">
          <Brain size={36} strokeWidth={1.5} />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">Bogie AI</h1>
        <p className="text-zinc-500 text-sm mt-1">
          {mode === 'login' ? 'Log in om verder te gaan' : 'Maak een account aan'}
        </p>
      </div>

      <div className="space-y-4">
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-mail"
          className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 focus:outline-none focus:border-purple-500 transition"
        />
        <input
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="Wachtwoord"
          className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-4 px-4 focus:outline-none focus:border-purple-500 transition"
        />

        {message && (
          <p className="text-sm text-zinc-400 bg-zinc-900/60 border border-zinc-800 rounded-xl p-3">
            {message}
          </p>
        )}

        <button
          onClick={handleSubmit}
          disabled={busy}
          className="w-full bg-purple-600 disabled:bg-zinc-800 text-white py-4 rounded-2xl font-semibold active:bg-purple-700 transition"
        >
          {busy ? 'Bezig…' : mode === 'login' ? 'Inloggen' : 'Account aanmaken'}
        </button>

        <button
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setMessage(null);
          }}
          className="w-full text-sm text-zinc-500 py-2"
        >
          {mode === 'login'
            ? 'Nog geen account? Registreer'
            : 'Al een account? Log in'}
        </button>
      </div>
    </main>
  );
}
