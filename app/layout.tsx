import type { Metadata } from 'next';
import '@fontsource/archivo/400.css';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/800.css';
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
