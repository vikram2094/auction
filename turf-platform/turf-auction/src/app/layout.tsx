import type { Metadata } from 'next';
import './globals.css';
import { AuctionStoreProvider } from '@/lib/store';
import { PortalStoreProvider } from '@/lib/portal-store';
import { ThemeProvider } from '@/lib/theme';
import { MotionRoot } from '@/components/MotionRoot';

export const metadata: Metadata = {
  title: 'TURF AUCTION & PLAYER PORTAL — Build Your Team. Win The Match.',
  description:
    'IPL-style live cricket player auction and digital player identity platform for turf cricket.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased dark" suppressHydrationWarning>
      <body className="min-h-full flex flex-col stadium-bg font-sans pb-16 md:pb-0">
        <ThemeProvider>
          <MotionRoot>
            <PortalStoreProvider>
              <AuctionStoreProvider>{children}</AuctionStoreProvider>
            </PortalStoreProvider>
          </MotionRoot>
        </ThemeProvider>
      </body>
    </html>
  );
}
