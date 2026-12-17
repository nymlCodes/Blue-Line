import type { Metadata } from 'next';
import { JetBrains_Mono, Space_Grotesk, Syne } from 'next/font/google';
import type { ReactNode } from 'react';
import { PersistentCanvasShell } from '@/canvas/PersistentCanvasShell';
import { PocNavAndTelemetry } from '@/components/layout/PocNavAndTelemetry';
import { RuntimeLifecycleBridge } from '@/components/layout/RuntimeLifecycleBridge';
import { BRAND_IDENTITY, Z_INDEX_TOKENS } from '@/config/tokens';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-syne',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: `${BRAND_IDENTITY.name} — ${BRAND_IDENTITY.tagline}`,
    template: `%s | ${BRAND_IDENTITY.name}`,
  },
  description:
    'An exclusive dark cinematic 3D automotive universe showcasing rare hypercars, icons, and track machines.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${syne.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-deep-black text-pure-white font-sans antialiased">
        <RuntimeLifecycleBridge />
        <PersistentCanvasShell />
        <PocNavAndTelemetry />
        <div
          className="pointer-events-none relative min-h-dvh"
          style={{ zIndex: Z_INDEX_TOKENS.routeDom }}
        >
          {children}
        </div>
      </body>
    </html>
  );
}
