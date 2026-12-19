import type { Metadata } from 'next';
import './globals.css';
import { AuctionStoreProvider } from '@/lib/store';
import { ThemeProvider } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'TURF AUCTION — Build Your Team. Win The Match.',
  description:
    'IPL-style live cricket player auction platform for turf cricket friends. Draft balanced teams in 3–5 minutes.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased dark" suppressHydrationWarning>
      <body className="min-h-full flex flex-col stadium-bg font-sans">
        <ThemeProvider>
          <AuctionStoreProvider>{children}</AuctionStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
