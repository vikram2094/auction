import type { Metadata } from 'next';
import './globals.css';
import { PortalStoreProvider } from '@/lib/portal-store';
import { ThemeProvider } from '@/lib/theme';
import { MotionRoot } from '@/components/MotionRoot';

export const metadata: Metadata = {
  title: 'TURF PLAYER PORTAL — Your Game. Your Identity.',
  description:
    'Premium cricket player identity, verified Player ID, career statistics, and performance analytics platform.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased dark" suppressHydrationWarning>
      <body className="min-h-full flex flex-col portal-backdrop font-sans pb-16 md:pb-0">
        <ThemeProvider>
          <MotionRoot>
            <PortalStoreProvider>{children}</PortalStoreProvider>
          </MotionRoot>
        </ThemeProvider>
      </body>
    </html>
  );
}
