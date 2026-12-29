import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getUserBidHistory } from '@/features/bidding/bid-history/queries';
import { BidHistoryClient } from '@/features/bidding/components/BidHistoryClient';

async function BidHistoryContent() {
  const data = await getUserBidHistory();

  if (!data) {
    redirect('/login?next=/auctions/bid-history');
  }

  return (
    <BidHistoryClient
      summary={data.summary}
      rows={data.rows}
      referenceTimeMs={data.referenceTimeMs}
    />
  );
}

export default function BidHistoryPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <Suspense
        fallback={
          <div className="space-y-4 py-8 text-sm text-slate-500">
            Đang tải lịch sử đấu giá...
          </div>
        }
      >
        <BidHistoryContent />
      </Suspense>
    </main>
  );
}
