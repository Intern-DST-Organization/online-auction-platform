"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cancelSellingRegistrationAction } from "../actions";
import type {
  SellingApprovalStatus,
  SellingHistoryItem,
} from "../queries";

interface SellingHistoryClientProps {
  items: SellingHistoryItem[];
  registerProductHref?: string;
}

type FilterTab = "all" | SellingApprovalStatus;

const ITEMS_PER_PAGE = 4;

const STATUS_META: Record<
  SellingApprovalStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Chờ kiểm duyệt",
    badgeClass: "bg-amber-50 text-amber-700 border border-amber-200/70",
  },
  approved: {
    label: "Thành công",
    badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-200/70",
  },
  rejected: {
    label: "Thất bại",
    badgeClass: "bg-rose-50 text-rose-600 border border-rose-200/70",
  },
};

function formatCurrencyVND(amount: number): string {
  return `${amount.toLocaleString("vi-VN")} ₫`;
}

function formatDateVN(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function SellingHistoryClient({
  items,
  registerProductHref = "/sell",
}: SellingHistoryClientProps) {
  const router = useRouter();
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState<SellingHistoryItem | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState("");
  const [isCanceling, setIsCanceling] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const visibleItems = useMemo(
    () => items.filter((item) => !removedIds.includes(item.id)),
    [items, removedIds]
  );

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const item of visibleItems) {
      if (item.approvalStatus === "pending") pending += 1;
      else if (item.approvalStatus === "approved") approved += 1;
      else if (item.approvalStatus === "rejected") rejected += 1;
    }
    return {
      all: visibleItems.length,
      pending,
      approved,
      rejected,
    };
  }, [visibleItems]);

  const filteredItems = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return visibleItems.filter((item) => {
      if (activeTab !== "all" && item.approvalStatus !== activeTab) {
        return false;
      }
      if (
        normalizedKeyword &&
        !item.title.toLowerCase().includes(normalizedKeyword) &&
        !item.code.toLowerCase().includes(normalizedKeyword)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleItems, activeTab, keyword]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / ITEMS_PER_PAGE)
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredItems, safeCurrentPage]);

  const startItem =
    filteredItems.length === 0 ? 0 : (safeCurrentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(
    filteredItems.length,
    safeCurrentPage * ITEMS_PER_PAGE
  );

  const openCancelModal = (item: SellingHistoryItem) => {
    setNotice(null);
    setCancelReason("");
    setCancelTarget(item);
  };

  const closeCancelModal = () => {
    if (isCanceling) return;
    setCancelTarget(null);
    setCancelReason("");
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;

    const targetId = cancelTarget.id;
    setNotice(null);
    setIsCanceling(true);
    try {
      const res = await cancelSellingRegistrationAction(
        targetId,
        cancelReason
      );
      if (!res.success) {
        setNotice({
          type: "error",
          text: res.error || "Không thể hủy đăng ký sản phẩm.",
        });
        setCancelTarget(null);
        return;
      }

      setRemovedIds((prev) =>
        prev.includes(targetId) ? prev : [...prev, targetId]
      );
      setNotice({
        type: "success",
        text: res.message || "Đã hủy đăng ký bán sản phẩm.",
      });
      setCancelTarget(null);
      setCancelReason("");
      router.refresh();
    } finally {
      setIsCanceling(false);
    }
  };

  const tabs: { value: FilterTab; label: string; count: number }[] = [
    { value: "all", label: "Tất cả", count: counts.all },
    { value: "pending", label: "Chờ kiểm duyệt", count: counts.pending },
    { value: "approved", label: "Thành công", count: counts.approved },
    { value: "rejected", label: "Thất bại", count: counts.rejected },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Lịch sử đăng ký bán hàng
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi trạng thái các sản phẩm bạn đã đăng ký đưa lên sàn đấu giá
          </p>
        </div>

        <Link
          href={registerProductHref}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#006591] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#004f73]"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v8M8 12h8" />
          </svg>
          Đăng ký bán sản phẩm
        </Link>
      </div>

      {notice && (
        <div
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Tabs + Tìm kiếm */}
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setActiveTab(tab.value);
                  setCurrentPage(1);
                }}
                className={`inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#006591] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
            placeholder="Tìm tên sản phẩm..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15"
          />
        </div>
      </div>

      {/* Bảng danh sách */}
      <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
              <tr>
                <th className="w-14 px-4 py-3.5 text-center">STT</th>
                <th className="px-4 py-3.5">Sản phẩm</th>
                <th className="px-4 py-3.5">Giá khởi điểm</th>
                <th className="px-4 py-3.5">Ngày đăng ký</th>
                <th className="px-4 py-3.5">Tình trạng</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    Chưa có sản phẩm đăng ký bán nào phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const stt = (safeCurrentPage - 1) * ITEMS_PER_PAGE + idx + 1;
                  const meta = STATUS_META[item.approvalStatus];

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-4 text-center text-slate-500 tabular-nums">
                        {stt}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-start gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                            {item.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-slate-400">
                                img
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {item.subtitle} • {item.code}
                            </p>
                            {item.approvalStatus === "rejected" &&
                              item.rejectReason && (
                                <p className="mt-1 text-xs font-medium text-rose-600">
                                  Lý do: {item.rejectReason}
                                </p>
                              )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-bold text-slate-900 tabular-nums">
                        {formatCurrencyVND(item.startingPrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-600 tabular-nums">
                        {formatDateVN(item.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        {item.approvalStatus === "pending" && (
                          <button
                            type="button"
                            onClick={() => openCancelModal(item)}
                            className="text-sm font-semibold text-rose-600 hover:text-rose-700 hover:underline"
                          >
                            Hủy đăng ký
                          </button>
                        )}
                        {item.approvalStatus === "rejected" && (
                          <Link
                            href={`${registerProductHref}?relist=${item.id}`}
                            className="text-sm font-semibold text-[#006591] hover:text-[#004f73] hover:underline"
                          >
                            Đăng ký lại
                          </Link>
                        )}
                        {item.approvalStatus === "approved" && (
                          <Link
                            href={`/auctions/${item.id}`}
                            className="text-sm font-semibold text-[#006591] hover:text-[#004f73] hover:underline"
                          >
                            Xem phiên đấu
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Phân trang */}
      <div className="mt-5 flex flex-col items-center justify-between gap-3 text-sm sm:flex-row">
        <p className="text-slate-500">
          Hiển thị{" "}
          <span className="font-semibold text-slate-700">
            {startItem}–{endItem}
          </span>{" "}
          trên {filteredItems.length} đăng ký
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safeCurrentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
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
                  className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                    isActive
                      ? "border-[#006591] bg-[#006591] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {page}
                </button>
              );
            }
          )}

          <button
            type="button"
            disabled={safeCurrentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Sau
          </button>
        </div>
      </div>

      {/* Modal xác nhận hủy đăng ký bán hàng */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          onClick={closeCancelModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-registration-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header modal */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-red-600">
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm-1.72 6.97a.75.75 0 1 0-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 1 0 1.06 1.06L12 13.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L13.06 12l1.72-1.72a.75.75 0 1 0-1.06-1.06L12 10.94l-1.72-1.72Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <h3
                    id="cancel-registration-title"
                    className="text-base font-bold text-slate-900"
                  >
                    Xác nhận hủy đăng ký bán hàng
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Bạn có chắc chắn muốn hủy yêu cầu đưa sản phẩm này lên sàn
                    đấu giá?
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeCancelModal}
                disabled={isCanceling}
                aria-label="Đóng hộp thoại"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Khung xem trước sản phẩm */}
            <div className="mt-5 flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-200/70">
                {cancelTarget.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cancelTarget.imageUrl}
                    alt={cancelTarget.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-medium text-slate-500">
                    img
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#006591]">
                    {cancelTarget.code}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_META[cancelTarget.approvalStatus].badgeClass}`}
                  >
                    {STATUS_META[cancelTarget.approvalStatus].label}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-bold text-slate-900">
                  {cancelTarget.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Giá khởi điểm: {formatCurrencyVND(cancelTarget.startingPrice)}{" "}
                  • Ngày đăng ký: {formatDateVN(cancelTarget.createdAt)}
                </p>
              </div>
            </div>

            {/* Lý do hủy */}
            <div className="mt-5">
              <label
                htmlFor="cancel-reason-input"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Lý do hủy đăng ký{" "}
                <span className="font-normal text-slate-400">
                  (không bắt buộc)
                </span>
              </label>
              <textarea
                id="cancel-reason-input"
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                disabled={isCanceling}
                placeholder="Nhập lý do hủy yêu cầu bán hàng..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591]/15 disabled:bg-slate-50"
              />
            </div>

            {/* Hộp cảnh báo */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-3 text-xs leading-relaxed text-rose-700">
              <svg
                className="mt-0.5 h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8h.01M12 12v4" />
              </svg>
              <p>
                Sau khi hủy, sản phẩm sẽ không còn trong danh sách chờ kiểm
                duyệt. Bạn có thể đăng ký lại bất cứ lúc nào.
              </p>
            </div>

            {/* Nút hành động */}
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={closeCancelModal}
                disabled={isCanceling}
                className="h-10 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Quay lại
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={isCanceling}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M3 6h18" />
                  <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="m10 11 4 4m0-4-4 4" />
                </svg>
                {isCanceling ? "Đang hủy..." : "Xác nhận hủy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}