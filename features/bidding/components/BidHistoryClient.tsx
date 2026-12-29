'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type {
  BidHistoryFilterTab,
  BidHistoryRow,
  BidHistoryStatus,
  BidHistorySummary,
} from '../bid-history/types';

interface BidHistoryClientProps {
  summary: BidHistorySummary;
  rows: BidHistoryRow[];
  referenceTimeMs: number;
}

const PAGE_SIZE = 6;

function formatVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

function formatDateTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} • ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function StatusBadge({ status }: { status: BidHistoryStatus }) {
  switch (status) {
    case 'leading':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Đang dẫn đầu
        </span>
      );
    case 'outbid':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-600">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Bị vượt giá
        </span>
      );
    case 'won_pending':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700">
          Đã thắng • Chờ thanh toán
        </span>
      );
    case 'won_completed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
          Đã hoàn tất giao hàng
        </span>
      );
    case 'lost':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
          Đã kết thúc • Hoàn cọc
        </span>
      );
  }
}

export function BidHistoryClient({
  summary,
  rows,
  referenceTimeMs,
}: BidHistoryClientProps) {
  const [activeTab, setActiveTab] = useState<BidHistoryFilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [daysFilter, setDaysFilter] = useState<'30' | '90' | 'all'>('30');
  const [currentPage, setCurrentPage] = useState(1);

  const counts = useMemo(() => {
    return {
      all: rows.length,
      leading: rows.filter((r) => r.status === 'leading').length,
      outbid: rows.filter((r) => r.status === 'outbid').length,
      won: rows.filter(
        (r) => r.status === 'won_pending' || r.status === 'won_completed'
      ).length,
      lost: rows.filter((r) => r.status === 'lost').length,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return rows.filter((row) => {
      if (activeTab === 'leading' && row.status !== 'leading') return false;
      if (activeTab === 'outbid' && row.status !== 'outbid') return false;
      if (
        activeTab === 'won' &&
        row.status !== 'won_pending' &&
        row.status !== 'won_completed'
      ) {
        return false;
      }
      if (activeTab === 'lost' && row.status !== 'lost') return false;

      if (daysFilter !== 'all') {
        const limitMs = Number(daysFilter) * 24 * 60 * 60 * 1000;
        if (referenceTimeMs - new Date(row.updatedAt).getTime() > limitMs) {
          return false;
        }
      }

      if (q) {
        const hay = `${row.productTitle} ${row.productCode} ${row.categoryName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [rows, activeTab, searchQuery, daysFilter, referenceTimeMs]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = filteredRows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const tabs: { key: BidHistoryFilterTab; label: string; count: number }[] = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'leading', label: 'Đang dẫn đầu', count: counts.leading },
    { key: 'outbid', label: 'Bị vượt giá', count: counts.outbid },
    { key: 'won', label: 'Đã thắng', count: counts.won },
    { key: 'lost', label: 'Không trúng', count: counts.lost },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lịch sử đấu giá</h1>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi toàn bộ các phiên đấu giá bạn đã tham gia, trạng thái dẫn đầu và kết quả trúng thưởng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/my-auctions"
            className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006591]"
          >
            Xem giỏ đấu giá ({summary.leadingCount})
          </Link>
          <Link
            href="/auction-requests/new"
            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#006591] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#005175] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006591]"
          >
            <span>+</span>
            <span>Đăng ký phiên mới</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Tổng phiên tham gia</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {summary.totalParticipated}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sm font-bold text-sky-700">
            ↺
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Đang dẫn đầu</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {summary.leadingCount}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-sm font-bold text-slate-700">
            ↗
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Phiên đã thắng</p>
            <p className="mt-2 text-2xl font-bold text-sky-700">{summary.wonCount}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sm font-bold text-sky-700">
            ★
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Tổng giá trị đã thắng</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatVND(summary.totalWonValue)}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sm font-bold text-sky-700">
            ₫
          </div>
        </div>
      </div>

      {/* Main Card: Filter Tabs + Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#006591] ${
                    active
                      ? 'bg-[#006591] text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Tìm tên sản phẩm, mã phiên..."
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none sm:w-56"
            />
            <select
              value={daysFilter}
              onChange={(e) => {
                setDaysFilter(e.target.value as '30' | '90' | 'all');
                setCurrentPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-sky-600 focus:outline-none"
            >
              <option value="30">30 ngày gần nhất</option>
              <option value="90">90 ngày gần nhất</option>
              <option value="all">Toàn bộ thời gian</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Sản phẩm &amp; mã phiên</th>
                <th className="px-4 py-3 text-right">Giá bạn đặt</th>
                <th className="px-4 py-3 text-right">Giá cao nhất</th>
                <th className="px-4 py-3">Thời gian cập nhật</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    Không có phiên đấu giá nào khớp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => (
                  <tr key={row.productId} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          {row.thumbnailUrl ? (
                            <img
                              src={row.thumbnailUrl}
                              alt={row.productTitle}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {row.productTitle}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Mã phiên: {row.productCode} • {row.categoryName}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td
                      className={`px-4 py-3.5 text-right font-semibold ${
                        row.myHighestBid >= row.currentHighestBid
                          ? 'text-sky-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {formatVND(row.myHighestBid)}
                    </td>

                    <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                      {formatVND(row.currentHighestBid)}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                      {formatDateTimeShort(row.updatedAt)}
                    </td>

                    <td className="px-4 py-3.5">
                      <StatusBadge status={row.status} />
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      {row.status === 'outbid' ? (
                        <Link
                          href={`/auctions/${row.productId}`}
                          className="inline-flex h-8 min-w-[116px] items-center justify-center whitespace-nowrap rounded-lg bg-sky-600 px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                        >
                          Đặt giá lại
                        </Link>
                      ) : row.status === 'won_pending' ? (
                        <Link
                          href="/orders"
                          className="inline-flex h-8 min-w-[116px] items-center justify-center whitespace-nowrap rounded-lg bg-[#006591] px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#005175] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006591]"
                        >
                          Thanh toán ngay
                        </Link>
                      ) : row.status === 'won_completed' ? (
                        <Link
                          href={row.orderId ? `/orders/${row.orderId}` : `/auctions/${row.productId}`}
                          className="inline-flex h-8 min-w-[116px] items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-[#006591]/40 hover:bg-sky-50/50 hover:text-[#006591] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006591]"
                        >
                          Xem hóa đơn
                        </Link>
                      ) : (
                        <Link
                          href={`/auctions/${row.productId}`}
                          className="inline-flex h-8 min-w-[116px] items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-[#006591]/40 hover:bg-sky-50/50 hover:text-[#006591] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006591]"
                        >
                          {row.status === 'leading' ? 'Xem phiên' : 'Chi tiết'}
                        </Link>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Hiển thị {paginatedRows.length} trong tổng số {filteredRows.length} phiên đấu giá
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Trước
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                  page === safePage
                    ? 'bg-[#006591] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
