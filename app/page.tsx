import { Suspense } from "react";
import { AuctionListSection } from "@/features/auctions/components/AuctionListSection";
import {
  getApprovedAuctionProducts,
  getCategories,
} from "@/features/auctions/queries";

async function AuctionHomeContent() {
  const [products, categories] = await Promise.all([
    getApprovedAuctionProducts(),
    getCategories(),
  ]);

  return <AuctionListSection products={products} categories={categories} />;
}

export default function HomePage() {
  return (
    <main className="flex-1 bg-[#f9f9f9]">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl px-4 py-12 text-center text-sm text-slate-500 sm:px-6 lg:px-8">
            Đang tải danh sách đấu giá...
          </div>
        }
      >
        <AuctionHomeContent />
      </Suspense>
    </main>
  );
}