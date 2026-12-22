"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatVND } from "@/lib/format";
import type { AuctionProduct } from "../types";

interface AuctionCardProps {
  product: AuctionProduct;
}

function formatRemaining(endTime: string): string {
  const diff = new Date(endTime).getTime() - Date.now();
  if (diff <= 0) return "00:00:00";

  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

export function AuctionCard({ product }: AuctionCardProps) {
  const [timeLeft, setTimeLeft] = useState<string | null>(null);

  useEffect(() => {
    const updateTime = () => {
      setTimeLeft(formatRemaining(product.endTime));
    };

    const initTimer = window.setTimeout(updateTime, 0);
    const timer = window.setInterval(updateTime, 1000);

    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(timer);
    };
  }, [product.endTime]);

  const isEnded = product.status === "ended" || timeLeft === "00:00:00";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <Link
        href={`/auctions/${product.id}`}
        className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-slate-100"
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-slate-400">
            <svg
              className="h-8 w-8"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
            </svg>
            <span className="text-xs">Chưa có ảnh</span>
          </div>
        )}

        <span
          className={`absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-white ${
            isEnded ? "bg-slate-600" : "bg-[#b91a24]"
          }`}
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          {isEnded ? "Đã kết thúc" : (timeLeft ?? "--:--:--")}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {product.category?.name ?? "Chưa phân loại"}
        </span>

        <Link
          href={`/auctions/${product.id}`}
          className="mt-1 line-clamp-2 min-h-[2.75rem] text-[15px] font-semibold leading-snug text-slate-900 transition-colors hover:text-[#006591]"
        >
          {product.title}
        </Link>

        <div className="mt-3">
          <p className="text-xs text-slate-500">Giá cao nhất hiện tại:</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-[#b91a24]">
            {formatVND(product.currentPrice)}
          </p>
        </div>

        <Link
          href={`/auctions/${product.id}`}
          className={`mt-4 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors ${
            isEnded
              ? "bg-slate-400 hover:bg-slate-500"
              : "bg-[#006591] hover:bg-[#004f73]"
          }`}
        >
          {isEnded ? "Xem kết quả" : "Đấu giá"}
        </Link>
      </div>
    </article>
  );
}