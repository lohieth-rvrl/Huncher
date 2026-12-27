import type { Metadata } from 'next';
import '@fontsource/archivo/400.css';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/800.css';
import './globals.css';
import { SessionProvider } from '@/components/Session';
import ThemeToggle from '@/components/ThemeToggle';
import { hasSupabase } from '@/lib/env';
import { currentUser } from '@/lib/supabase-server';

export const metadata: Metadata = {
  title: 'Huncher · Hunchy POP Studio',
  description: 'Make music videos from audio and artwork, then post them to YouTube.',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { user, approved } = hasSupabase ? await currentUser() : { user: null, approved: false };
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'dark'}catch(e){}" }} />
      </head>
      <body>
        <SessionProvider user={user?.email ?? null} approved={approved}>{children}</SessionProvider>
        <ThemeToggle />
      </body>
    </html>
  );
}
