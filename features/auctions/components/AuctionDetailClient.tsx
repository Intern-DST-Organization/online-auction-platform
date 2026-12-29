"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import * as yup from "yup";
import { createCommentAction } from "@/features/auctions/actions";
import { placeBidAction } from "@/features/bidding/actions";
import { createPlaceBidSchema } from "@/features/bidding/schemas";
import { formatVND } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { AuctionBid, AuctionComment, AuctionProductDetail } from "../types";

interface AuctionDetailClientProps {
  product: AuctionProductDetail;
  currentUserId: string | null;
  isLocked: boolean;
  dateOfBirth: string | null;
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

function formatRelativeTime(iso: string, nowMs: number | null): string {
  if (nowMs === null) return formatDateTime(iso);
  const diffSec = Math.floor((nowMs - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return "Vừa xong";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return formatDateTime(iso);
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "ND";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatBidderName(
  bid: AuctionBid,
  currentUserId: string | null
): string {
  const raw = (bid.bidderUsername ?? "").trim();
  const baseName = raw || bid.bidderId.slice(0, 6);
  if (currentUserId && bid.bidderId === currentUserId) {
    return baseName;
  }
  return `${baseName.slice(0, 3)}***`;
}

function isAtLeast18(dateOfBirth: string | null): boolean {
  if (!dateOfBirth) return false;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return false;
  const today = new Date();
  const age18 = new Date(
    today.getFullYear() - 18,
    today.getMonth(),
    today.getDate()
  );
  return dob <= age18;
}

function calcMinValidBid(
  currentPrice: number,
  startingPrice: number,
  bidStep: number
): number {
  const rawMin = currentPrice + bidStep;
  const diff = rawMin - startingPrice;
  const remainder = ((diff % bidStep) + bidStep) % bidStep;
  return remainder === 0 ? rawMin : rawMin + (bidStep - remainder);
}

function sortBidsDesc(list: AuctionBid[]): AuctionBid[] {
  return [...list].sort((a, b) => {
    if (b.bidAmount !== a.bidAmount) return b.bidAmount - a.bidAmount;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function AuctionDetailClient({
  product,
  currentUserId,
  isLocked,
  dateOfBirth,
}: AuctionDetailClientProps) {
  const [currentPrice, setCurrentPrice] = useState<number>(product.currentPrice);
  const [bids, setBids] = useState<AuctionBid[]>(() =>
    sortBidsDesc(product.bids)
  );
  const [comments, setComments] = useState<AuctionComment[]>(product.comments);
  const [commentInput, setCommentInput] = useState<string>("");
  const [commentError, setCommentError] = useState<string>("");
  const [isSubmittingComment, setIsSubmittingComment] =
    useState<boolean>(false);

  const minValidBid = calcMinValidBid(
    currentPrice,
    product.startingPrice,
    product.bidStep
  );

  const [timeLeft, setTimeLeft] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [isAdult, setIsAdult] = useState<boolean | null>(null);
  const [bidAmountInput, setBidAmountInput] = useState<string>(
    String(minValidBid)
  );
  const [bidError, setBidError] = useState<string>("");
  const [bidNotice, setBidNotice] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);

  // Kiểm tra tuổi và khởi tạo mốc thời gian ở phía client để tránh gọi Date khi SSR/prerender
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsAdult(isAtLeast18(dateOfBirth));
      setNowMs(Date.now());
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [dateOfBirth]);

  // Đồng hồ đếm ngược phiên đấu giá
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

  // Đếm ngược cooldown 3 giây sau mỗi lượt đặt giá
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const t = window.setTimeout(() => {
      setCooldownSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [cooldownSeconds]);

  // Lắng nghe Supabase Realtime để tự cập nhật giá & bảng lịch sử cho mọi người xem
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`auction-${product.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "bids",
          filter: `product_id=eq.${product.id}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            bidder_id: string;
            bidder_username: string | null;
            bid_amount: number;
            created_at: string;
          };

          const newBid: AuctionBid = {
            id: row.id,
            bidderId: row.bidder_id,
            bidderUsername: row.bidder_username ?? null,
            bidAmount: Number(row.bid_amount),
            createdAt: row.created_at,
          };

          setBids((prev) => {
            if (prev.some((b) => b.id === newBid.id)) return prev;
            return sortBidsDesc([newBid, ...prev]);
          });

          setCurrentPrice((prev) => {
            const nextPrice = Math.max(prev, newBid.bidAmount);
            if (nextPrice > prev) {
              const nextMin = calcMinValidBid(
                nextPrice,
                product.startingPrice,
                product.bidStep
              );
              setBidAmountInput(String(nextMin));
            }
            return nextPrice;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [product.id, product.startingPrice, product.bidStep]);

  const isEnded = product.status === "ended" || timeLeft === "00:00:00";
  const isUpcoming = product.status === "upcoming";

  const eligibilityError = (() => {
    if (!currentUserId) return "Vui lòng đăng nhập để tham gia đặt giá.";
    if (isLocked) return "Tài khoản của bạn đang bị khóa, không thể đặt giá.";
    if (currentUserId === product.sellerId)
      return "Bạn không thể tự đặt giá sản phẩm của chính mình.";
    if (isUpcoming) return "Phiên đấu giá chưa bắt đầu.";
    if (isEnded) return "Phiên đấu giá đã kết thúc.";
    if (isAdult === false)
      return "Bạn cần đủ 18 tuổi (cập nhật đúng ngày sinh) để đặt giá.";
    return "";
  })();

  const canInteractInput = !eligibilityError && isAdult === true && !isSubmitting;
  const canSubmitBid = canInteractInput && cooldownSeconds === 0;
  const numericBidAmount = Number(bidAmountInput);

  const handleAdjustBid = (delta: number) => {
    setBidError("");
    setBidNotice("");
    const base =
      Number.isFinite(numericBidAmount) && numericBidAmount > 0
        ? numericBidAmount
        : minValidBid;
    setBidAmountInput(String(Math.max(minValidBid, base + delta)));
  };

  const handleBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBidError("");
    setBidNotice("");

    if (eligibilityError) {
      setBidError(eligibilityError);
      return;
    }

    if (isAdult !== true) {
      setBidError("Bạn cần đủ 18 tuổi (cập nhật đúng ngày sinh) để đặt giá.");
      return;
    }

    if (cooldownSeconds > 0) {
      setBidError(
        `Bạn thao tác quá nhanh. Vui lòng đợi ${cooldownSeconds} giây.`
      );
      return;
    }

    const rawTrimmed = bidAmountInput.trim();
    const isDigitsOnly = /^\d+$/.test(rawTrimmed);
    const parsedAmount = isDigitsOnly ? Number(rawTrimmed) : NaN;

    const schema = createPlaceBidSchema({
      currentPrice,
      startingPrice: product.startingPrice,
      bidStep: product.bidStep,
    });

    try {
      await schema.validate({ bidAmount: parsedAmount }, { abortEarly: true });
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        setBidError(err.message);
      } else {
        setBidError("Giá đấu giá không hợp lệ.");
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await placeBidAction(product.id, parsedAmount);
      if (!res.ok || !res.data) {
        setBidError(res.error ?? "Đặt giá thất bại. Vui lòng thử lại.");
        return;
      }

      const newBid: AuctionBid = {
        id: res.data.bidId,
        bidderId: res.data.bidderId,
        bidderUsername: res.data.bidderUsername,
        bidAmount: res.data.bidAmount,
        createdAt: res.data.createdAt,
      };

      setCurrentPrice(res.data.newCurrentPrice);
      setBids((prev) =>
        prev.some((b) => b.id === newBid.id)
          ? prev
          : sortBidsDesc([newBid, ...prev])
      );
      const nextMin = calcMinValidBid(
        res.data.newCurrentPrice,
        product.startingPrice,
        product.bidStep
      );
      setBidAmountInput(String(nextMin));
      setBidNotice(`Đặt giá ${formatVND(res.data.bidAmount)} thành công!`);
      setCooldownSeconds(3);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError("");

    if (!currentUserId) {
      setCommentError("Vui lòng đăng nhập để gửi bình luận.");
      return;
    }

    if (isLocked) {
      setCommentError("Tài khoản của bạn đang bị khóa, không thể bình luận.");
      return;
    }

    const trimmed = commentInput.trim();
    if (trimmed.length < 2) {
      setCommentError("Vui lòng nhập bình luận (tối thiểu 2 ký tự).");
      return;
    }

    setIsSubmittingComment(true);
    try {
      const res = await createCommentAction(product.id, trimmed);
      if (!res.ok || !res.data) {
        setCommentError(
          res.error ?? "Không thể gửi bình luận. Vui lòng thử lại."
        );
        return;
      }

      setComments((prev) => [res.data!, ...prev]);
      setCommentInput("");
      setNowMs(Date.now());
    } finally {
      setIsSubmittingComment(false);
    }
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

      {/* Bố cục 2 cột chính: Ảnh + Đặt giá */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cột trái: Ảnh + Vận chuyển */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="relative flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-xl bg-slate-100">
              {product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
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

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Thông tin nhận hàng &amp; Vận chuyển
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>• Giao hàng toàn quốc, đóng gói bảo vệ sản phẩm kỹ lưỡng.</li>
              <li>• Cam kết sản phẩm đúng mô tả từ người bán đã xác thực.</li>
              <li>
                • Người thắng đấu giá hoàn tất thanh toán trong vòng 24 giờ sau
                khi phiên kết thúc.
              </li>
            </ul>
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
                  {formatVND(currentPrice)}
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
                  {bids.length} lượt
                </span>
              </div>
            </div>

            {/* Form đặt giá thầu */}
            <form onSubmit={handleBidSubmit} className="mt-4 space-y-3">
              <label className="block text-xs font-medium text-slate-600">
                Giá đấu giá (tối thiểu{" "}
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatVND(minValidBid)}
                </span>
                )
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAdjustBid(-product.bidStep)}
                  disabled={
                    !canInteractInput || numericBidAmount <= minValidBid
                  }
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-lg font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label="Giảm 1 bước giá"
                >
                  −
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  value={bidAmountInput}
                  onChange={(e) => {
                    setBidAmountInput(e.target.value);
                    setBidError("");
                    setBidNotice("");
                  }}
                  disabled={!canInteractInput}
                  placeholder="Nhập giá đấu giá"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-center text-base font-bold tabular-nums text-slate-900 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15 disabled:bg-slate-100 disabled:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => handleAdjustBid(product.bidStep)}
                  disabled={!canInteractInput}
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
                    disabled={!canInteractInput}
                    onClick={() =>
                      handleAdjustBid(product.bidStep * multiplier)
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium tabular-nums text-slate-700 transition-colors hover:border-[#006591] hover:text-[#006591] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    +{formatVND(product.bidStep * multiplier)}
                  </button>
                ))}
              </div>

              {bidNotice && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  {bidNotice}
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  type="submit"
                  disabled={!canSubmitBid}
                  className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-[#006591] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#004f73] disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {isSubmitting
                    ? "Đang gửi..."
                    : cooldownSeconds > 0
                      ? `Vui lòng đợi (${cooldownSeconds}s)`
                      : "Đặt giá thầu"}
                </button>

                {(eligibilityError || bidError) && (
                  <div role="alert" className="text-xs font-medium text-[#b91a24] space-y-1">
                    <p>{bidError || eligibilityError}</p>
                    {(bidError || eligibilityError).includes('18 tuổi') && (
                      <Link
                        href="/profile"
                        className="inline-block font-semibold text-[#006591] underline hover:text-[#004c6e]"
                      >
                        Cập nhật ngày sinh trong Hồ sơ ngay →
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Lịch sử đấu giá */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Lịch sử đấu giá ({bids.length})
        </h2>

        {bids.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Chưa có lượt đặt giá nào cho sản phẩm này.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-130 border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 pr-4">STT</th>
                  <th className="py-2.5 pr-4">Thành viên</th>
                  <th className="py-2.5 pr-4">Số tiền</th>
                  <th className="py-2.5">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bids.map((bid, index) => (
                  <tr key={bid.id}>
                    <td className="py-3 pr-4 tabular-nums text-slate-600">
                      {index + 1}
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-800">
                      {formatBidderName(bid, currentUserId)}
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

      {/* Hàng dưới: 2 cột Thông tin chi tiết sản phẩm (trái) & Bình luận & Thảo luận (phải) */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">
            Thông tin chi tiết sản phẩm
          </h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {product.description || "Chưa có mô tả chi tiết cho sản phẩm này."}
          </p>
        </section>

        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-lg font-bold text-slate-900">
              Bình luận &amp; Thảo luận
            </h2>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {comments.length} ý kiến
            </span>
          </div>

          {/* Danh sách bình luận */}
          <div className="mt-4 max-h-80 flex-1 space-y-3 overflow-y-auto pr-1">
            {comments.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ ý kiến!
              </p>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="flex items-start gap-3 rounded-xl bg-slate-50/90 p-3.5"
                >
                  {comment.userAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={comment.userAvatarUrl}
                      alt={comment.userName}
                      className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
                      {getInitials(comment.userName)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-bold text-slate-900">
                        {comment.userName}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {formatRelativeTime(comment.createdAt, nowMs)}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                      {comment.content}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Form gửi bình luận */}
          <form
            onSubmit={handleCommentSubmit}
            className="mt-5 border-t border-slate-100 pt-4"
          >
            <label
              htmlFor="auction-comment-input"
              className="block text-sm font-semibold text-slate-800"
            >
              Ý kiến của bạn về sản phẩm này
            </label>
            <textarea
              id="auction-comment-input"
              rows={3}
              value={commentInput}
              onChange={(e) => {
                setCommentInput(e.target.value);
                if (commentError) setCommentError("");
              }}
              disabled={isSubmittingComment}
              placeholder={
                currentUserId
                  ? "Nhập bình luận của bạn..."
                  : "Vui lòng đăng nhập để nhập bình luận..."
              }
              className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#006591] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#006591]/15 disabled:opacity-60"
            />

            {commentError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#b91a24]">
                {commentError}
              </p>
            )}

            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={isSubmittingComment || !currentUserId || isLocked}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#006591] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#004f73] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmittingComment ? "Đang gửi..." : "Nhận xét"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}