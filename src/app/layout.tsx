import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Josefin_Sans } from 'next/font/google';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';
import { PwaInstallPrompt } from '@/shared/components/PwaInstallPrompt';
import { Toaster } from '@/shared/components/ui/Toaster';
import './globals.css';

const josefin = Josefin_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-josefin',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Vision Designers — Bespoke Menswear & Operations Portal | Ol Kalou, Nyandarua',
    template: '%s | Vision Designers, Ol Kalou',
  },
  description: "Vision Designers — Bespoke men's suit tailoring house in Ol Kalou Town, Nyandarua County, Kenya.",
  openGraph: {
    title: 'Vision Designers — Bespoke Menswear | Ol Kalou, Nyandarua',
    description: 'Hand-drafted bespoke suits, weddings & groomsmen packages, digital measurements, and live order tracking in Ol Kalou Town, Kenya.',
    type: 'website',
  },
  manifest: '/manifest.json',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Vision Designers' },
  icons: {
    icon: [{ url: '/icons/icon.svg', type: 'image/svg+xml' }, { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: '/icons/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F4C3A',
};

/** Root layout. Crashes in any route are caught by app/error.tsx; crashes here by app/global-error.tsx. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`scroll-smooth ${josefin.variable}`}>
      <body className="bg-alabaster text-ink antialiased min-h-screen flex flex-col font-sans">
        {children}
        {/* Non-essential widgets: if they ever crash they disappear instead of taking the page down. */}
        <ModuleErrorBoundary name="Toasts" silent>
          <Toaster />
        </ModuleErrorBoundary>
        <ModuleErrorBoundary name="Install prompt" feature="pwa" silent>
          <PwaInstallPrompt />
        </ModuleErrorBoundary>
      </body>
    </html>
  );
}
