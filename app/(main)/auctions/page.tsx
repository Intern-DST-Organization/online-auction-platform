import { Suspense } from 'react';
import { connection } from 'next/server';
import { AuctionListSection } from '@/features/auctions/components/AuctionListSection';
import {
  getApprovedAuctionProducts,
  getCategories,
} from '@/features/auctions/queries';

interface AuctionsPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    status?: string;
    sort?: string;
  }>;
}

async function AuctionsContent({ searchParams }: AuctionsPageProps) {
  await connection();

  const [{ q, category, status, sort }, products, categories] = await Promise.all([
    searchParams,
    getApprovedAuctionProducts(),
    getCategories(),
  ]);

  const keyword = (q ?? '').trim().toLowerCase();
  let filtered = products;

  if (keyword) {
    filtered = filtered.filter((p) =>
      p.title.toLowerCase().includes(keyword),
    );
  }

  if (status === 'active' || status === 'upcoming' || status === 'ended') {
    filtered = filtered.filter((p) => p.status === status);
  }

  if (sort === 'ending-soon') {
    filtered = [...filtered].sort(
      (a, b) => new Date(a.endTime).getTime() - new Date(b.endTime).getTime(),
    );
  }

  const matchedCategory = category
    ? categories.find((c) => c.slug === category)
    : undefined;
  const initialCategoryId = category
    ? (matchedCategory?.id ?? '__not_found__')
    : 'all';

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {keyword && (
        <p className="mb-4 text-sm text-[#3e4850]">
          Kết quả tìm kiếm cho:{' '}
          <span className="font-semibold text-[#1a1c1c]">&quot;{q}&quot;</span>{' '}
          ({filtered.length} sản phẩm)
        </p>
      )}
      <AuctionListSection
        key={`${initialCategoryId}-${keyword}-${status ?? ''}`}
        products={filtered}
        categories={categories}
        showFilters={true}
        initialCategoryId={initialCategoryId}
      />
    </div>
  );
}

export default function AuctionsPage(props: AuctionsPageProps) {
  return (
    <main className="flex-1 bg-[#f9f9f9]">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl px-4 py-12 text-center text-sm text-slate-500">
            Đang tải danh sách phiên đấu giá...
          </div>
        }
      >
        <AuctionsContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
