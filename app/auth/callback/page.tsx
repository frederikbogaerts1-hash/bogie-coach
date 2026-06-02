'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowser } from '@/lib/supabase/client';

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    const code = new URLSearchParams(window.location.search).get('code');

    if (code) {
      supabase.auth.exchangeCodeForSession(code).then(() => {
        router.replace('/');
      });
    } else {
      supabase.auth.getSession().then(({ data }) => {
        router.replace(data.session ? '/' : '/login');
      });
    }
  }, [router]);

  return (
    <main className="flex-1 flex items-center justify-center">
      <p className="text-zinc-500 text-sm">Bezig met inloggen…</p>
    </main>
  );
}
