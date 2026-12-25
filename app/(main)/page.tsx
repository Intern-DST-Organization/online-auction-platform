import Link from "next/link";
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

  // Chỉ lấy các sản phẩm đang đấu giá
  const activeProducts = products.filter((item) => item.status === "active");

  // 4 sản phẩm đang đấu giá mới nhất
  const latestActiveProducts = activeProducts.slice(0, 4);

  // 4 sản phẩm sắp hết hạn đấu giá (endTime gần nhất)
  const endingSoonProducts = [...activeProducts]
    .sort(
      (a, b) => new Date(a.endTime).getTime() - new Date(b.endTime).getTime()
    )
    .slice(0, 4);

  return (
    <>
      <HomeHeroSection categories={activeCategories} />

      {/* Sản phẩm đang đấu giá */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 pt-6 sm:px-6 lg:px-8">
        <h2 className="text-xl font-bold text-slate-900">
          Sản phẩm đang đấu giá
        </h2>
        <Link
          href="/categories"
          className="text-sm font-semibold text-[#006591] transition-colors hover:text-[#004f73] hover:underline"
        >
          Xem thêm →
        </Link>
      </div>
      <AuctionListSection
        products={latestActiveProducts}
        categories={categories}
        showFilters={false}
      />

      {/* Sản phẩm sắp hết hạn đấu giá */}
      {endingSoonProducts.length > 0 && (
        <>
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 pt-6 sm:px-6 lg:px-8">
            <h2 className="text-xl font-bold text-slate-900">
              Sản phẩm sắp hết hạn đấu giá
            </h2>
            <Link
              href="/categories"
              className="text-sm font-semibold text-[#006591] transition-colors hover:text-[#004f73] hover:underline"
            >
              Xem thêm →
            </Link>
          </div>
          <AuctionListSection
            products={endingSoonProducts}
            categories={categories}
            showFilters={false}
          />
        </>
      )}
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