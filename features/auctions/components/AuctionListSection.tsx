"use client";

import { useEffect, useMemo, useState } from "react";
import * as yup from "yup";
import { auctionFilterSchema } from "../schemas";
import type {
  AuctionProduct,
  AuctionTab,
  CategoryItem,
  PriceRangeKey,
} from "../types";
import { AuctionCard } from "./AuctionCard";

interface AuctionListSectionProps {
  products: AuctionProduct[];
  categories: CategoryItem[];
  showFilters?: boolean;
  initialCategoryId?: string;
}

interface DateFilterErrors {
  dateFrom?: string;
  dateTo?: string;
}

const ITEMS_PER_PAGE = 8;

const PRICE_RANGE_OPTIONS: { value: PriceRangeKey; label: string }[] = [
  { value: "all", label: "Mức giá: Tất cả" },
  { value: "0-100k", label: "0 – 100.000 ₫" },
  { value: "100k-500k", label: "100.000 – 500.000 ₫" },
  { value: "500k-1m", label: "500.000 – 1.000.000 ₫" },
  { value: "1m-5m", label: "1.000.000 – 5.000.000 ₫" },
  { value: "over-5m", label: "Trên 5.000.000 ₫" },
];

const TABS: { value: AuctionTab; label: string }[] = [
  { value: "active", label: "Đang đấu giá" },
  { value: "ended", label: "Đã kết thúc" },
  { value: "results", label: "Kết quả" },
  { value: "top", label: "Top đấu giá" },
];

function matchPriceRange(price: number, range: PriceRangeKey): boolean {
  switch (range) {
    case "0-100k":
      return price >= 0 && price <= 100_000;
    case "100k-500k":
      return price > 100_000 && price <= 500_000;
    case "500k-1m":
      return price > 500_000 && price <= 1_000_000;
    case "1m-5m":
      return price > 1_000_000 && price <= 5_000_000;
    case "over-5m":
      return price > 5_000_000;
    default:
      return true;
  }
}

export function AuctionListSection({
  products,
  categories,
  showFilters = true,
  initialCategoryId = "all",
}: AuctionListSectionProps) {
  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [priceRange, setPriceRange] = useState<PriceRangeKey>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Chỉ giữ riêng date đã qua validate Yup để không áp dụng khoảng ngày lỗi
  const [appliedDateFrom, setAppliedDateFrom] = useState("");
  const [appliedDateTo, setAppliedDateTo] = useState("");
  const [dateErrors, setDateErrors] = useState<DateFilterErrors>({});

  const [activeTab, setActiveTab] = useState<AuctionTab>("active");
  const [quickFilter, setQuickFilter] = useState<string>(initialCategoryId);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const hasActiveFilters = Boolean(
    keyword.trim() ||
      categoryId !== "all" ||
      priceRange !== "all" ||
      dateFrom ||
      dateTo ||
      quickFilter !== "all"
  );

  // Tự động validate Yup và áp dụng ngày ngay khi người dùng thay đổi
  useEffect(() => {
    let active = true;

    const syncDateFilter = async () => {
      try {
        await auctionFilterSchema.validate(
          { dateFrom, dateTo },
          { abortEarly: false }
        );
        if (!active) return;
        setDateErrors({});
        setAppliedDateFrom(dateFrom);
        setAppliedDateTo(dateTo);
      } catch (err) {
        if (!active) return;
        if (err instanceof yup.ValidationError) {
          const nextErrors: DateFilterErrors = {};
          for (const issue of err.inner) {
            if (issue.path === "dateFrom" && !nextErrors.dateFrom) {
              nextErrors.dateFrom = issue.message;
            }
            if (issue.path === "dateTo" && !nextErrors.dateTo) {
              nextErrors.dateTo = issue.message;
            }
          }
          setDateErrors(nextErrors);
        }
      }
    };

    syncDateFilter();
    return () => {
      active = false;
    };
  }, [dateFrom, dateTo]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await auctionFilterSchema.validate(
        { dateFrom, dateTo },
        { abortEarly: false }
      );
      setDateErrors({});
      setAppliedDateFrom(dateFrom);
      setAppliedDateTo(dateTo);
      setCurrentPage(1);
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const nextErrors: DateFilterErrors = {};
        for (const issue of err.inner) {
          if (issue.path === "dateFrom" && !nextErrors.dateFrom) {
            nextErrors.dateFrom = issue.message;
          }
          if (issue.path === "dateTo" && !nextErrors.dateTo) {
            nextErrors.dateTo = issue.message;
          }
        }
        setDateErrors(nextErrors);
      }
    }
  };

  const handleResetFilters = () => {
    setKeyword("");
    setCategoryId("all");
    setPriceRange("all");
    setDateFrom("");
    setDateTo("");
    setAppliedDateFrom("");
    setAppliedDateTo("");
    setDateErrors({});
    setQuickFilter("all");
    setCurrentPage(1);
  };

  // Chỉ hiển thị các danh mục thực sự có sản phẩm đã duyệt
  const availableCategories = useMemo(() => {
    const categoryIdsWithProducts = new Set(
      products
        .filter((item) => item.approvalStatus === "approved" && item.category?.id)
        .map((item) => item.category!.id)
    );

    return categories.filter((cat) => categoryIdsWithProducts.has(cat.id));
  }, [products, categories]);

  const filteredProducts = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    const fromMs = appliedDateFrom
      ? new Date(`${appliedDateFrom}T00:00:00`).getTime()
      : null;
    const toMs = appliedDateTo
      ? new Date(`${appliedDateTo}T23:59:59.999`).getTime()
      : null;

    const list = products.filter((item) => {
      if (item.approvalStatus !== "approved") return false;

      // Tab trạng thái
      if (activeTab === "active" && item.status !== "active") return false;
      if (
        (activeTab === "ended" || activeTab === "results") &&
        item.status !== "ended"
      ) {
        return false;
      }

      // Chip lọc nhanh
      if (quickFilter === "hot" && !item.isHot) return false;
      if (
        quickFilter !== "all" &&
        quickFilter !== "hot" &&
        item.category?.id !== quickFilter
      ) {
        return false;
      }

      // 1. Tên sản phẩm (tự lọc ngay, bỏ qua nếu để trống)
      if (
        normalizedKeyword &&
        !item.title.toLowerCase().includes(normalizedKeyword)
      ) {
        return false;
      }

      // 2. Danh mục (tự lọc ngay, bỏ qua nếu "all")
      if (categoryId !== "all" && item.category?.id !== categoryId) {
        return false;
      }

      // 3. Mức giá (tự lọc ngay, bỏ qua nếu "all")
      if (!matchPriceRange(item.currentPrice, priceRange)) {
        return false;
      }

      // 4. Thời gian (lọc khoảng chuẩn theo ngày kết thúc phiên)
      const endMs = new Date(item.endTime).getTime();

      if (fromMs !== null && endMs < fromMs) {
        return false;
      }
      if (toMs !== null && endMs > toMs) {
        return false;
      }

      return true;
    });

    if (activeTab === "top") {
      return [...list].sort((a, b) => b.bidCount - a.bidCount);
    }

    return list;
  }, [
    products,
    activeTab,
    quickFilter,
    keyword,
    categoryId,
    priceRange,
    appliedDateFrom,
    appliedDateTo,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredProducts, safeCurrentPage]);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {showFilters && (
        <>
          {/* Khung tìm kiếm & bộ lọc */}
          <form
            onSubmit={handleSearch}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              {/* Ô tìm kiếm tên sản phẩm */}
              <div className="relative md:col-span-5">
                <svg
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Tìm kiếm tên sản phẩm (không bắt buộc)"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15"
                />
              </div>

              {/* Chọn danh mục */}
              <div className="md:col-span-4">
                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15"
                >
                  <option value="all">Tất cả danh mục</option>
                  {availableCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Chọn mức giá */}
              <div className="md:col-span-3">
                <select
                  value={priceRange}
                  onChange={(e) => {
                    setPriceRange(e.target.value as PriceRangeKey);
                    setCurrentPage(1);
                  }}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15"
                >
                  {PRICE_RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Từ ngày */}
              <div className="md:col-span-4">
                <div className="flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-[#006591] focus-within:ring-2 focus-within:ring-[#006591]/15">
                  <span className="shrink-0 text-xs font-medium text-slate-500">
                    Từ ngày
                  </span>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-transparent text-sm text-slate-800 focus:outline-none"
                  />
                </div>
                {dateErrors.dateFrom && (
                  <p className="mt-1 text-xs font-medium text-[#b91a24]">
                    {dateErrors.dateFrom}
                  </p>
                )}
              </div>

              {/* Đến ngày */}
              <div className="md:col-span-4">
                <div className="flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-[#006591] focus-within:ring-2 focus-within:ring-[#006591]/15">
                  <span className="shrink-0 text-xs font-medium text-slate-500">
                    Đến ngày
                  </span>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-transparent text-sm text-slate-800 focus:outline-none"
                  />
                </div>
                {dateErrors.dateTo && (
                  <p className="mt-1 text-xs font-medium text-[#b91a24]">
                    {dateErrors.dateTo}
                  </p>
                )}
              </div>

              {/* Nút Tìm kiếm + Xóa bộ lọc */}
              <div className="flex items-center gap-2 md:col-span-4">
                <button
                  type="submit"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#006591] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#004f73]"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  Tìm kiếm
                </button>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  disabled={!hasActiveFilters}
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg border border-[#b91a24] bg-[#b91a24] px-4 text-sm font-medium text-white transition-colors hover:bg-[#96141d] disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-white disabled:text-slate-400"
                >
                  Xóa bộ lọc
                </button>
              </div>
            </div>
          </form>

          {/* Tab trạng thái */}
          <div className="mt-6 flex flex-wrap items-center gap-6 border-b border-slate-200">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.value);
                    setCurrentPage(1);
                  }}
                  className={`relative pb-3 text-sm font-medium transition-colors ${
                    isActive
                      ? "text-[#006591]"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#006591]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Hàng chip lọc nhanh */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setQuickFilter("all");
                setCurrentPage(1);
              }}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                quickFilter === "all"
                  ? "border-[#006591] bg-[#006591] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              Tất cả
            </button>

            {availableCategories.map((cat) => {
              const isActive = quickFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setQuickFilter(cat.id);
                    setCurrentPage(1);
                  }}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "border-[#006591] bg-[#006591] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setQuickFilter("hot");
                setCurrentPage(1);
              }}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                quickFilter === "hot"
                  ? "border-[#b91a24] bg-[#b91a24] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              Hot
            </button>
          </div>
        </>
      )}

      {/* Lưới sản phẩm đấu giá */}
      {filteredProducts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <p className="text-sm font-medium text-slate-600">
            Không tìm thấy sản phẩm đấu giá phù hợp.
          </p>
        </div>
      ) : (
        <>
          <div
            className={`${
              showFilters ? "mt-6" : "mt-0"
            } grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4`}
          >
            {paginatedProducts.map((product) => (
              <AuctionCard key={product.id} product={product} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Phân trang sản phẩm đấu giá"
              className="mt-8 flex flex-wrap items-center justify-center gap-2"
            >
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((prev) => Math.max(1, prev - 1))
                }
                disabled={safeCurrentPage === 1}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Trước
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (page) => {
                  const isActive = page === safeCurrentPage;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      aria-current={isActive ? "page" : undefined}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border text-sm font-semibold tabular-nums transition-colors ${
                        isActive
                          ? "border-[#006591] bg-[#006591] text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {page}
                    </button>
                  );
                }
              )}

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={safeCurrentPage === totalPages}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Sau
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}