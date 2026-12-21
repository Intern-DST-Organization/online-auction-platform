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
}

interface DateFilterErrors {
  dateFrom?: string;
  dateTo?: string;
}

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
}: AuctionListSectionProps) {
  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [priceRange, setPriceRange] = useState<PriceRangeKey>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Chỉ giữ riêng date đã qua validate Yup để không áp dụng khoảng ngày lỗi
  const [appliedDateFrom, setAppliedDateFrom] = useState("");
  const [appliedDateTo, setAppliedDateTo] = useState("");
  const [dateErrors, setDateErrors] = useState<DateFilterErrors>({});

  const [activeTab, setActiveTab] = useState<AuctionTab>("active");
  const [quickFilter, setQuickFilter] = useState<string>("all");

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
  };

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

      // 4. Thời gian (lọc theo ngày kết thúc phiên đấu giá)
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

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Thanh tìm kiếm & bộ lọc kết hợp (AND) */}
      <form
        onSubmit={handleSearch}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Tên sản phẩm (không bắt buộc) */}
          <div className="relative md:col-span-5">
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm kiếm tên sản phẩm (không bắt buộc)"
              className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15"
            />
          </div>

          {/* Danh mục */}
          <div className="md:col-span-4">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Chọn danh mục"
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15"
            >
              <option value="all">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Mức giá */}
          <div className="md:col-span-3">
            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value as PriceRangeKey)}
              aria-label="Chọn mức giá"
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15"
            >
              {PRICE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Hàng lọc thời gian + nút Tìm kiếm & Xóa bộ lọc */}
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label
              className={`flex h-11 items-center gap-2 rounded-lg border bg-white px-3 text-sm text-slate-600 focus-within:ring-2 ${
                dateErrors.dateFrom
                  ? "border-[#ba1a1a] focus-within:border-[#ba1a1a] focus-within:ring-[#ba1a1a]/15"
                  : "border-slate-300 focus-within:border-[#006591] focus-within:ring-[#006591]/15"
              }`}
            >
              <span className="shrink-0 text-xs font-medium text-slate-500">
                Từ ngày
              </span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  if (dateErrors.dateFrom || dateErrors.dateTo) {
                    setDateErrors({});
                  }
                }}
                aria-invalid={Boolean(dateErrors.dateFrom)}
                className="w-full bg-transparent text-sm text-slate-900 focus:outline-none"
              />
            </label>
            {dateErrors.dateFrom && (
              <p className="mt-1 text-xs font-medium text-[#ba1a1a]">
                {dateErrors.dateFrom}
              </p>
            )}
          </div>

          <div className="md:col-span-4">
            <label
              className={`flex h-11 items-center gap-2 rounded-lg border bg-white px-3 text-sm text-slate-600 focus-within:ring-2 ${
                dateErrors.dateTo
                  ? "border-[#ba1a1a] focus-within:border-[#ba1a1a] focus-within:ring-[#ba1a1a]/15"
                  : "border-slate-300 focus-within:border-[#006591] focus-within:ring-[#006591]/15"
              }`}
            >
              <span className="shrink-0 text-xs font-medium text-slate-500">
                Đến ngày
              </span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  if (dateErrors.dateTo) {
                    setDateErrors((prev) => ({ ...prev, dateTo: undefined }));
                  }
                }}
                aria-invalid={Boolean(dateErrors.dateTo)}
                className="w-full bg-transparent text-sm text-slate-900 focus:outline-none"
              />
            </label>
            {dateErrors.dateTo && (
              <p className="mt-1 text-xs font-medium text-[#ba1a1a]">
                {dateErrors.dateTo}
              </p>
            )}
          </div>

          <div className="flex gap-2 md:col-span-4">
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
                strokeLinecap="round"
                strokeLinejoin="round"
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

      {/* Tabs trạng thái */}
      <div className="mt-6 flex items-center gap-6 overflow-x-auto border-b border-slate-200">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setActiveTab(tab.value)}
              className={`relative inline-flex shrink-0 items-center gap-1.5 pb-3 text-sm font-medium transition-colors ${
                isActive
                  ? "text-[#006591]"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
              {isActive && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#006591]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Hàng chip lọc nhanh */}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setQuickFilter("all")}
          className={`inline-flex items-center rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
            quickFilter === "all"
              ? "bg-[#006591] text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
          }`}
        >
          Tất cả
        </button>

        {categories.map((cat) => {
          const isSelected = quickFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setQuickFilter(cat.id)}
              className={`inline-flex items-center rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                isSelected
                  ? "bg-[#006591] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              {cat.name}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setQuickFilter("hot")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
            quickFilter === "hot"
              ? "bg-[#006591] text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
          }`}
        >
          Hot
        </button>
      </div>

      {/* Lưới sản phẩm 4 cột */}
      {filteredProducts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-base font-semibold text-slate-800">
            Không tìm thấy sản phẩm đấu giá phù hợp
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Hãy thử thay đổi điều kiện tìm kiếm hoặc bấm &quot;Xóa bộ lọc&quot;.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <AuctionCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}