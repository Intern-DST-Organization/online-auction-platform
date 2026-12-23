import { connection } from "next/server";
import { Suspense } from "react";
import { AuctionListSection } from "@/features/auctions/components/AuctionListSection";
import { HomeHeroSection } from "@/features/auctions/components/HomeHeroSection";
import {
  getApprovedAuctionProducts,
  getCategories,
} from "@/features/auctions/queries";

async function AuctionHomeContent() {
  await connection();

  const [products, categories] = await Promise.all([
    getApprovedAuctionProducts(),
    getCategories(),
  ]);

  // Chỉ hiển thị các danh mục đang có sản phẩm đã duyệt
  const categoryIdsWithProducts = new Set(
    products
      .filter((item) => item.approvalStatus === "approved" && item.category?.id)
      .map((item) => item.category!.id)
  );
  const activeCategories = categories.filter((cat) =>
    categoryIdsWithProducts.has(cat.id)
  );

  return (
    <>
      <HomeHeroSection categories={activeCategories} />
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <h2 className="text-xl font-bold text-slate-900">
          Sản phẩm đang đấu giá
        </h2>
      </div>
      <AuctionListSection
        products={products}
        categories={categories}
        showFilters={false}
      />
    </>
  );
}

export default function HomePage() {
  return (
    <main className="flex-1 bg-[#f9f9f9]">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl px-4 py-12 text-center text-sm text-slate-500 sm:px-6 lg:px-8">
            Đang tải trang chủ...
          </div>
        }
      >
        <AuctionHomeContent />
      </Suspense>
    </main>
  );
}