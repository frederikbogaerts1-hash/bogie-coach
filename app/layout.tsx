import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { SWRegister } from './sw-register';
import { AuthGate } from './components/AuthGate';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const viewport: Viewport = {
  themeColor: '#09090b', // zinc-950 for seamless notch
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Bogie AI',
  description: 'Je autonome 6-in-1 God App voor focus, fitness, slaap, business en financiën.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Bogie',
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl">
      <body className={`${inter.variable} font-sans bg-black text-white antialiased touch-pan-y`}>
        <div className="mx-auto max-w-md min-h-[100dvh] flex flex-col relative bg-zinc-950 shadow-2xl overflow-hidden">
          <AuthGate>{children}</AuthGate>
        </div>
        <SWRegister />
      </body>
    </html>
  );
}
