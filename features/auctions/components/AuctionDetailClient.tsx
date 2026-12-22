"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatVND } from "@/lib/format";
import type { AuctionProductDetail } from "../types";

interface AuctionDetailClientProps {
  product: AuctionProductDetail;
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

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function shortenUserId(id: string): string {
  if (id.length <= 10) return id;
  return `${id.slice(0, 6)}...${id.slice(-4)}`;
}

export function AuctionDetailClient({ product }: AuctionDetailClientProps) {
  const minValidBid = product.currentPrice + product.bidStep;

  const [timeLeft, setTimeLeft] = useState<string | null>(null);
  const [bidAmount, setBidAmount] = useState<number>(minValidBid);
  const [bidError, setBidError] = useState<string>("");
  const [bidNotice, setBidNotice] = useState<string>("");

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
  const isUpcoming = product.status === "upcoming";
  const canBid = !isEnded && !isUpcoming;

  const handleAdjustBid = (delta: number) => {
    setBidError("");
    setBidNotice("");
    setBidAmount((prev) => Math.max(minValidBid, prev + delta));
  };

  const handleBidSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBidError("");
    setBidNotice("");

    if (!canBid) {
      setBidError("Phiên đấu giá hiện không mở để đặt giá.");
      return;
    }

    if (Number.isNaN(bidAmount) || bidAmount < minValidBid) {
      setBidError(
        `Giá đặt tối thiểu phải từ ${formatVND(minValidBid)} trở lên.`
      );
      return;
    }

    if ((bidAmount - product.startingPrice) % product.bidStep !== 0) {
      setBidError(
        `Giá đặt phải tăng theo bội số của bước giá ${formatVND(product.bidStep)}.`
      );
      return;
    }

    // Chưa gọi RPC ghi vào DB do RPC place_bid() đang chờ chốt (DEC-01 / DEC-15)
    setBidNotice(
      `Giá đặt ${formatVND(bidAmount)} hợp lệ. Chức năng ghi nhận đặt giá sẽ được kích hoạt khi hoàn tất RPC place_bid().`
    );
  };

  const statusBadge = isEnded
    ? { label: "Đã kết thúc", className: "bg-slate-600 text-white" }
    : isUpcoming
      ? { label: "Sắp diễn ra", className: "bg-amber-600 text-white" }
      : { label: "Đang diễn ra (Live)", className: "bg-[#b91a24] text-white" };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb + badge trạng thái */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-sm text-slate-500"
        >
          <Link href="/" className="hover:text-[#006591]">
            Trang chủ
          </Link>
          <span>/</span>
          <span className="text-slate-600">
            {product.category?.name ?? "Chưa phân loại"}
          </span>
          <span>/</span>
          <span className="line-clamp-1 max-w-xs font-medium text-slate-900 sm:max-w-md">
            {product.title}
          </span>
        </nav>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusBadge.className}`}
          >
            {statusBadge.label}
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium tabular-nums text-slate-600">
            Mã: #{product.id.slice(0, 8).toUpperCase()}
          </span>
        </div>
      </div>

      {/* Bố cục 2 cột chính */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cột trái: Ảnh + Vận chuyển + Mô tả */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-slate-100">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <svg
                    className="h-12 w-12"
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
                  <span className="text-sm">Chưa có hình ảnh sản phẩm</span>
                </div>
              )}

              {product.isHot && (
                <span className="absolute left-3 top-3 rounded-full bg-[#b91a24] px-3 py-1 text-xs font-semibold text-white shadow-sm">
                  Hot
                </span>
              )}
            </div>
          </div>

          {/* Thông tin nhận hàng & Vận chuyển */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Thông tin nhận hàng &amp; Vận chuyển
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>• Giao hàng toàn quốc, đóng gói bảo vệ sản phẩm kỹ lưỡng.</li>
              <li>• Cam kết sản phẩm đúng mô tả từ người bán đã xác thực.</li>
              <li>
                • Người thắng đấu giá hoàn tất thanh toán theo hướng dẫn của hệ
                thống sau khi phiên kết thúc.
              </li>
            </ul>
          </section>

          {/* Mô tả chi tiết sản phẩm */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Thông tin chi tiết sản phẩm
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {product.description}
            </p>
          </section>
        </div>

        {/* Cột phải: Khung đặt giá thầu */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-6">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#006591]">
              {product.category?.name ?? "Chưa phân loại"}
            </span>
            <h1 className="mt-1 text-xl font-bold leading-snug text-slate-900">
              {product.title}
            </h1>

            {/* Đồng hồ đếm ngược */}
            <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  {isEnded ? "Phiên đã kết thúc" : "Thời gian còn lại"}
                </span>
                <span
                  className={`text-lg font-bold tabular-nums ${
                    isEnded ? "text-slate-600" : "text-[#b91a24]"
                  }`}
                >
                  {isEnded ? "00:00:00" : (timeLeft ?? "--:--:--")}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-200 pt-2 text-xs text-slate-500">
                <div>
                  <span className="block">Bắt đầu:</span>
                  <span className="font-medium tabular-nums text-slate-700">
                    {formatDateTime(product.startTime)}
                  </span>
                </div>
                <div>
                  <span className="block">Kết thúc:</span>
                  <span className="font-medium tabular-nums text-slate-700">
                    {formatDateTime(product.endTime)}
                  </span>
                </div>
              </div>
            </div>

            {/* Giá khởi điểm / Giá hiện tại / Bước giá */}
            <div className="mt-4 space-y-2.5 border-b border-slate-200 pb-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Giá khởi điểm:</span>
                <span className="font-medium tabular-nums text-slate-800">
                  {formatVND(product.startingPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Giá cao nhất hiện tại:</span>
                <span className="text-xl font-bold tabular-nums text-[#b91a24]">
                  {formatVND(product.currentPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Bước giá tối thiểu:</span>
                <span className="font-semibold tabular-nums text-[#006591]">
                  {formatVND(product.bidStep)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Số lượt đặt giá:</span>
                <span className="font-medium tabular-nums text-slate-800">
                  {product.bidCount} lượt
                </span>
              </div>
            </div>

            {/* Form đặt giá thầu */}
            <form onSubmit={handleBidSubmit} className="mt-4 space-y-3">
              <label className="block text-xs font-medium text-slate-600">
                Nhập giá đặt của bạn (tối thiểu{" "}
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatVND(minValidBid)}
                </span>
                )
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAdjustBid(-product.bidStep)}
                  disabled={!canBid || bidAmount <= minValidBid}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-lg font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label="Giảm 1 bước giá"
                >
                  −
                </button>
                <input
                  type="number"
                  value={bidAmount}
                  onChange={(e) => {
                    setBidAmount(Number(e.target.value));
                    setBidError("");
                    setBidNotice("");
                  }}
                  step={product.bidStep}
                  min={minValidBid}
                  disabled={!canBid}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-center text-base font-bold tabular-nums text-slate-900 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15 disabled:bg-slate-100 disabled:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => handleAdjustBid(product.bidStep)}
                  disabled={!canBid}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-lg font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label="Tăng 1 bước giá"
                >
                  +
                </button>
              </div>

              {/* Nút cộng nhanh bước giá */}
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 4].map((multiplier) => (
                  <button
                    key={multiplier}
                    type="button"
                    disabled={!canBid}
                    onClick={() =>
                      handleAdjustBid(product.bidStep * multiplier)
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium tabular-nums text-slate-700 transition-colors hover:border-[#006591] hover:text-[#006591] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    +{formatVND(product.bidStep * multiplier)}
                  </button>
                ))}
              </div>

              {bidError && (
                <p className="text-xs font-medium text-[#b91a24]">{bidError}</p>
              )}
              {bidNotice && (
                <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800">
                  {bidNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={!canBid}
                className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#006591] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#004f73] disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {isEnded
                  ? "Phiên đấu giá đã kết thúc"
                  : isUpcoming
                    ? "Phiên chưa bắt đầu"
                    : "Đặt giá thầu"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Lịch sử đấu giá */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Lịch sử đấu giá ({product.bids.length})
        </h2>

        {product.bids.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Chưa có lượt đặt giá nào cho sản phẩm này.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 pr-4">STT</th>
                  <th className="py-2.5 pr-4">Thành viên</th>
                  <th className="py-2.5 pr-4">Số tiền</th>
                  <th className="py-2.5">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {product.bids.map((bid, index) => (
                  <tr key={bid.id}>
                    <td className="py-3 pr-4 tabular-nums text-slate-600">
                      {index + 1}
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-800">
                      {shortenUserId(bid.bidderId)}
                    </td>
                    <td className="py-3 pr-4 font-bold tabular-nums text-[#b91a24]">
                      {formatVND(bid.bidAmount)}
                    </td>
                    <td className="py-3 tabular-nums text-slate-600">
                      {formatDateTime(bid.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Bình luận & Thảo luận */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Bình luận &amp; Thảo luận ({product.comments.length})
        </h2>

        {product.comments.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Chưa có bình luận nào cho sản phẩm này.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {product.comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-800">
                    {shortenUserId(comment.userId)}
                  </span>
                  <span className="tabular-nums">
                    {formatDateTime(comment.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">
                  {comment.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}