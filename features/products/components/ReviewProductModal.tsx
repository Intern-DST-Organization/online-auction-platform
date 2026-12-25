'use client';

import { useState } from 'react';
import { reviewProductAction } from '../actions';
import { APPROVAL_STATUS_META, type ProductItem } from '../types';

interface ReviewProductModalProps {
  open: boolean;
  product: ProductItem | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Chưa thiết lập';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Chưa thiết lập';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatMemberSince(iso: string | null): string {
  if (!iso) return 'Không rõ';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Không rõ';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'ND';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ReviewProductModal({
  open,
  product,
  onClose,
  onSuccess,
}: ReviewProductModalProps) {
  if (!open || !product) return null;

  return (
    <ReviewProductForm
      key={product.id}
      product={product}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function ReviewProductForm({
  product,
  onClose,
  onSuccess,
}: {
  product: ProductItem;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [rejectReason, setRejectReason] = useState(product.rejectReason ?? '');
  const [submitting, setSubmitting] = useState<'approved' | 'rejected' | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const statusMeta = APPROVAL_STATUS_META[product.approvalStatus];

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    setError(null);
    setFieldErrors({});
    setSubmitting(decision);

    try {
      const result = await reviewProductAction({
        id: product.id,
        decision,
        rejectReason: decision === 'rejected' ? rejectReason : '',
      });

      if (!result.success) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        if (result.error) setError(result.error);
        return;
      }

      onSuccess(
        result.message ??
          (decision === 'approved'
            ? 'Đã phê duyệt sản phẩm.'
            : 'Đã từ chối sản phẩm.'),
      );
    } catch {
      setError('Đã xảy ra lỗi khi kiểm duyệt sản phẩm.');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#d9eaf4] text-[#006591]">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Kiểm duyệt sản phẩm
              </h2>
              <p className="text-xs text-slate-500">
                Xem xét thông tin sản phẩm trước khi phê duyệt đăng đấu giá.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting !== null}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Đóng"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 px-6 py-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Thông tin sản phẩm */}
          <div className="space-y-3.5">
            <p className="text-[11px] font-bold tracking-wider text-[#2d6a85] uppercase">
              Thông tin sản phẩm
            </p>

            <div className="flex items-start gap-4">
              {product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.imageUrl}
                  alt={product.title}
                  className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-200/80 text-xs text-slate-400">
                  No img
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold text-[#006591]">
                    #{product.shortCode}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                  {product.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Chủng loại:{' '}
                  <span className="font-medium text-slate-700">
                    {product.categoryName}
                  </span>{' '}
                  • Tình trạng:{' '}
                  <span className="font-medium text-slate-700">
                    {product.condition}
                  </span>
                </p>
              </div>
            </div>

            {/* 4 ô thông số */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-500">Giá ban đầu</p>
                <p className="mt-0.5 text-sm font-bold text-[#006591]">
                  {formatVnd(product.startingPrice)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-500">Bước giá</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatVnd(product.bidStep)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-500">Thời gian bắt đầu</p>
                <p className="mt-0.5 text-xs font-bold text-slate-900">
                  {formatDateTime(product.startTime)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-500">Thời gian kết thúc</p>
                <p className="mt-0.5 text-xs font-bold text-slate-900">
                  {formatDateTime(product.endTime)}
                </p>
              </div>
            </div>

            {/* Mô tả */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-xs leading-relaxed text-slate-600">
              <span className="font-bold text-slate-800">
                Thông tin sản phẩm:{' '}
              </span>
              {product.description || 'Chưa có mô tả chi tiết cho sản phẩm này.'}
            </div>
          </div>

          {/* Thông tin người đăng */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold tracking-wider text-[#2d6a85] uppercase">
              Thông tin người đăng
            </p>
            <div className="flex items-center gap-3.5 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3">
              {product.sellerAvatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.sellerAvatarUrl}
                  alt={product.sellerName}
                  className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#006591] text-xs font-bold text-white">
                  {getInitials(product.sellerName)}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {product.sellerName}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {product.sellerEmail ? `${product.sellerEmail} • ` : ''}
                  Thành viên từ: {formatMemberSince(product.sellerCreatedAt)} •
                  Đã đăng: {product.sellerProductCount} sản phẩm
                </p>
              </div>
            </div>
          </div>

          {/* Lý do không duyệt */}
          <div>
            <label
              htmlFor="reject-reason-input"
              className="mb-1.5 block text-xs font-semibold text-slate-800"
            >
              Lý do không duyệt (nếu từ chối)
            </label>
            <textarea
              id="reject-reason-input"
              rows={3}
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                if (fieldErrors.rejectReason) {
                  setFieldErrors((prev) => ({ ...prev, rejectReason: '' }));
                }
              }}
              placeholder="Nhập lý do chi tiết để gửi thông báo cho người đăng..."
              className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-[#006591] focus:outline-none"
            />
            {fieldErrors.rejectReason && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.rejectReason}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting !== null}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Quay lại
          </button>
          <button
            type="button"
            onClick={() => handleDecision('rejected')}
            disabled={submitting !== null}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#dc2626] px-5 text-sm font-semibold text-white hover:bg-[#b91c1c] disabled:opacity-60"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="m15 9-6 6M9 9l6 6" />
            </svg>
            {submitting === 'rejected' ? 'Đang xử lý...' : 'Không duyệt'}
          </button>
          <button
            type="button"
            onClick={() => handleDecision('approved')}
            disabled={submitting !== null}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#006591] px-5 text-sm font-semibold text-white hover:bg-[#004f73] disabled:opacity-60"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            {submitting === 'approved' ? 'Đang xử lý...' : 'Duyệt'}
          </button>
        </div>
      </div>
    </div>
  );
}