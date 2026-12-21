import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AuctionDetailClient } from "@/features/auctions/components/AuctionDetailClient";
import { getAuctionProductById } from "@/features/auctions/queries";

interface AuctionDetailPageProps {
  params: Promise<{ id: string }>;
}

async function AuctionDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getAuctionProductById(id);

  if (!product) {
    notFound();
  }

  return <AuctionDetailClient product={product} />;
}

export default function AuctionDetailPage({ params }: AuctionDetailPageProps) {
  return (
    <main className="flex-1 bg-[#f9f9f9]">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl px-4 py-12 text-center text-sm text-slate-500 sm:px-6 lg:px-8">
            Đang tải chi tiết sản phẩm...
          </div>
        }
      >
        <AuctionDetailContent params={params} />
      </Suspense>
    </main>
  );
}