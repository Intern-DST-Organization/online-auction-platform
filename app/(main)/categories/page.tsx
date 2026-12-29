import { connection } from "next/server";
import { Suspense } from "react";
import { AuctionListSection } from "@/features/auctions/components/AuctionListSection";
import {
  getApprovedAuctionProducts,
  getCategories,
} from "@/features/auctions/queries";

interface CategoriesPageProps {
  searchParams: Promise<{ category?: string }>;
}

async function CategoriesContent({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  await connection();

  const [{ category }, products, categories] = await Promise.all([
    searchParams,
    getApprovedAuctionProducts(),
    getCategories(),
  ]);

  const matchedCategory = category
    ? categories.find((c) => c.slug === category)
    : undefined;

  const initialCategoryId = category
    ? (matchedCategory?.id ?? "__not_found__")
    : "all";

  return (
    <AuctionListSection
      key={initialCategoryId}
      products={products}
      categories={categories}
      showFilters={true}
      initialCategoryId={initialCategoryId}
    />
  );
}

export default function CategoriesPage({ searchParams }: CategoriesPageProps) {
  return (
    <main className="flex-1 bg-[#f9f9f9]">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl px-4 py-12 text-center text-sm text-slate-500 sm:px-6 lg:px-8">
            Đang tải danh mục sản phẩm...
          </div>
        }
      >
        <CategoriesContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}