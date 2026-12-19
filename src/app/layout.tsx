import type { Metadata } from 'next';
import './globals.css';
import { AuctionStoreProvider } from '@/lib/store';

export const metadata: Metadata = {
  title: 'TURF AUCTION — Build Your Team. Win The Match.',
  description:
    'IPL-style live cricket player auction platform for turf cricket friends. Draft balanced teams in 3–5 minutes.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col stadium-bg text-slate-100 font-sans">
        <AuctionStoreProvider>{children}</AuctionStoreProvider>
      </body>
    </html>
  );
}
