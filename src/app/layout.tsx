import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Poppins } from 'next/font/google';
import { ContactProvider } from '@/modules/content';
import { getSiteContent } from '@/modules/content/server';
import { SyncStatus } from '@/modules/sync';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';
import { SITE } from '@/shared/config/site';
import { PwaInstallPrompt } from '@/shared/components/PwaInstallPrompt';
import { Toaster } from '@/shared/components/ui/Toaster';
import './globals.css';

// Poppins comes in separate files per weight, so load only the four the site uses.
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  // Italic is used in one place; the browser slants the regular face there (saves a font download).
  style: ['normal'],
  variable: '--font-poppins',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: 'Vision Designers — Bespoke Menswear & Operations Portal | Ol Kalou, Nyandarua',
    template: '%s | Vision Designers, Ol Kalou',
  },
  description: "Vision Designers — Bespoke men's suit tailoring house in Ol Kalou Town, Nyandarua County, Kenya.",
  openGraph: {
    title: 'Vision Designers — Bespoke Menswear | Ol Kalou, Nyandarua',
    description: 'Hand-drafted bespoke suits, weddings & groomsmen packages, digital measurements, and live order tracking in Ol Kalou Town, Kenya.',
    type: 'website',
    siteName: 'Vision Designers',
    locale: 'en_KE',
  },
  twitter: { card: 'summary_large_image' },
  alternates: { canonical: '/' },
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
export default async function RootLayout({ children }: { children: ReactNode }) {
  const { contact } = await getSiteContent();
  return (
    <html lang="en" className={`scroll-smooth ${poppins.variable}`}>
      <body className="bg-alabaster text-ink antialiased min-h-screen flex flex-col font-sans">
        <ContactProvider contact={contact}>{children}</ContactProvider>
        {/* Non-essential widgets: if they ever crash they disappear instead of taking the page down. */}
        <ModuleErrorBoundary name="Toasts" silent>
          <Toaster />
        </ModuleErrorBoundary>
        <ModuleErrorBoundary name="Sync status" feature="pwa" silent>
          <SyncStatus />
        </ModuleErrorBoundary>
        <ModuleErrorBoundary name="Install prompt" feature="pwa" silent>
          <PwaInstallPrompt />
        </ModuleErrorBoundary>
      </body>
    </html>
  );
}
