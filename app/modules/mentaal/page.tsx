'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Send } from 'lucide-react';
import { apiPost } from '@/lib/api';
import type { AiMessage } from '@/lib/ai/types';

interface Msg {
  text: string;
  sender: 'user' | 'ai';
}

const GREETING: Msg = {
  text: 'Zeg makker, wat spookt er door je hoofd vandaag? Laat het los, we pakken het objectief aan.',
  sender: 'ai',
};

export default function MentaalModule() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { text, sender: 'user' }]);
    setBusy(true);

    const history: AiMessage[] = messages
      .filter((m) => m !== GREETING)
      .map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));

    try {
      const data = await apiPost<{ reflectie: { response: string } }>('/api/mentaal', {
        message: text,
        history,
      });
      setMessages((prev) => [...prev, { text: data.reflectie.response, sender: 'ai' }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { text: e instanceof Error ? e.message : 'Er ging iets mis.', sender: 'ai' },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] text-white">
      <header className="flex items-center p-6 pb-4 border-b border-zinc-900 shrink-0">
        <Link href="/" className="p-2 -ml-2 rounded-full hover:bg-zinc-900 active:bg-zinc-800 transition">
          <ArrowLeft size={24} />
        </Link>
        <div className="ml-4">
          <h1 className="text-xl font-bold">Mentaal &amp; Persoonlijk</h1>
          <p className="text-xs text-purple-400">Stoïcijnse coach</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-purple-600 text-white rounded-tr-sm'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-tl-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl rounded-tl-sm p-4 flex gap-1">
              {[0, 150, 300].map((d) => (
                <div
                  key={d}
                  className="w-2 h-2 bg-purple-500 rounded-full animate-bounce"
                  style={{ animationDelay: `${d}ms` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="p-4 border-t border-zinc-900 shrink-0 pb-safe">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="Wat zit je dwars?"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-full py-3 pl-5 pr-12 text-sm focus:outline-none focus:border-purple-500 transition"
          />
          <button
            onClick={send}
            disabled={!input.trim() || busy}
            aria-label="Verstuur"
            className="absolute right-1.5 p-2 bg-purple-600 disabled:bg-zinc-800 text-white rounded-full transition"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
