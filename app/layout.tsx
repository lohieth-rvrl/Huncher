import type { Metadata } from 'next';
import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Huncher · Hunchy POP Studio',
  description: 'Make music videos from audio and artwork, then post them to YouTube.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
