"use client";

import Image from "next/image";
import Link from "next/link";
import type { CategoryItem } from "../types";

interface HomeHeroSectionProps {
  categories: CategoryItem[];
}

function getCategoryIcon(slug: string) {
  switch (slug) {
    case "bat-dong-san":
      return (
        <svg className="h-7 w-7 text-[#006591]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
        </svg>
      );
    case "sim-so-dep":
      return (
        <svg className="h-7 w-7 text-[#006591]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="6" y="3" width="12" height="18" rx="2" />
          <rect x="9" y="10" width="6" height="7" rx="1" />
          <path d="M12 10v7M9 13.5h6" />
        </svg>
      );
    case "bien-so-dep":
      return (
        <svg className="h-7 w-7 text-[#006591]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <path d="M7 10h2v4M13 10h4v4h-4z" />
        </svg>
      );
    case "xe-co":
      return (
        <svg className="h-7 w-7 text-[#006591]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M5 16h14l-1.5-5.5A2 2 0 0 0 15.6 9H8.4a2 2 0 0 0-1.9 1.5L5 16Z" />
          <circle cx="7.5" cy="17.5" r="1.5" />
          <circle cx="16.5" cy="17.5" r="1.5" />
        </svg>
      );
    default:
      return (
        <svg className="h-7 w-7 text-[#006591]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3 4 9l8 12 8-12-8-6Z" />
          <path d="M4 9h16" />
        </svg>
      );
  }
}

export function HomeHeroSection({ categories }: HomeHeroSectionProps) {
  return (
    <div className="bg-white">
      {/* Banner ảnh gọn gàng, hòa lẫn vào nền trắng của Header & Website */}
      <section className="relative w-full bg-white border-b border-slate-100">
        <div className="relative mx-auto w-full max-w-7xl aspect-[21/7] overflow-hidden">
          <Image
            src="/images/hero-banner.png"
            alt="Nền tảng đấu giá tập trung - AuctionHub"
            fill
            priority
            className="object-contain object-right md:object-cover"
            sizes="(max-width: 1280px) 100vw, 1280px"
          />
        </div>
      </section>

      {/* Danh mục tài sản */}
      <section className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Danh mục tài sản
          </h2>
          {categories.length > 3 && (
            <Link
              href="/categories"
              className="text-sm font-semibold text-[#006591] hover:underline"
            >
              Xem tất cả →
            </Link>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.slice(0, 3).map((cat) => (
            <Link
              key={cat.id}
              href={`/categories?category=${cat.slug}`}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-all hover:border-[#006591]/40 hover:bg-white hover:shadow-sm"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#e6f3f8] transition-transform group-hover:scale-105">
                {getCategoryIcon(cat.slug)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-slate-900">
                  {cat.name}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#006591] group-hover:underline">
                  Xem thêm →
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}