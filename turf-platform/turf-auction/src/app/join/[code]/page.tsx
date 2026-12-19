import React, { Suspense } from 'react';
import JoinAuctionPage from '@/app/join/page';

async function JoinByCodeInner({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <JoinAuctionPage initialCode={code} />;
}

export default function JoinByCodePage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07090d] p-8 text-slate-400">Loading room...</div>}>
      <JoinByCodeInner params={params} />
    </Suspense>
  );
}
