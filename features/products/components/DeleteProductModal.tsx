'use client';

import { useState } from 'react';
import { deleteProductsAction } from '../actions';
import { APPROVAL_STATUS_META, type ProductItem } from '../types';

interface DeleteProductModalProps {
  open: boolean;
  selectedProducts: ProductItem[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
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

export function DeleteProductModal({
  open,
  selectedProducts,
  onClose,
  onSuccess,
}: DeleteProductModalProps) {
  if (!open || selectedProducts.length === 0) return null;

  return (
    <DeleteProductForm
      key={selectedProducts.map((p) => p.id).join(',')}
      selectedProducts={selectedProducts}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function DeleteProductForm({
  selectedProducts,
  onClose,
  onSuccess,
}: Omit<DeleteProductModalProps, 'open'>) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const singleProduct =
    selectedProducts.length === 1 ? selectedProducts[0] : null;
  const singleStatusMeta = singleProduct
    ? APPROVAL_STATUS_META[singleProduct.approvalStatus]
    : null;

  const handleConfirm = async () => {
    setError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      const result = await deleteProductsAction({
        productIds: selectedProducts.map((p) => p.id),
        reason,
      });
      if (!result.success) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        if (result.error) setError(result.error);
        return;
      }
      onSuccess(
        result.message ?? 'Đã chuyển sản phẩm vào thùng rác.',
      );
    } catch {
      setError('Đã xảy ra lỗi khi chuyển sản phẩm vào thùng rác.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-5 pb-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Chuyển vào thùng rác
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                {singleProduct ? (
                  'Sản phẩm sẽ được ẩn khỏi danh sách chính và chuyển vào thùng rác. Bạn có thể khôi phục lại bất cứ lúc nào.'
                ) : (
                  <>
                    <span className="font-semibold text-red-600">
                      {selectedProducts.length}
                    </span>{' '}
                    sản phẩm đã chọn sẽ được chuyển vào thùng rác. Bạn có thể
                    khôi phục lại bất cứ lúc nào.
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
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
        <div className="space-y-3.5 px-6 pb-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {singleProduct && singleStatusMeta ? (
            <>
              {/* Thẻ tóm tắt sản phẩm */}
              <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                {singleProduct.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={singleProduct.imageUrl}
                    alt={singleProduct.title}
                    className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-200/70 text-[10px] text-slate-400">
                    No img
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-[#006591]">
                      #{singleProduct.shortCode}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${singleStatusMeta.badgeClass}`}
                    >
                      {singleStatusMeta.label}
                    </span>
                  </div>
                  <h3 className="mt-1 truncate text-sm font-bold text-slate-900">
                    {singleProduct.title}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {singleProduct.categoryName} • Giá ban đầu:{' '}
                    <span className="font-medium text-slate-700">
                      {formatVnd(singleProduct.startingPrice)}
                    </span>
                  </p>
                </div>
              </div>

              {/* Thông tin sản phẩm */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="text-[11px] font-bold tracking-wider text-[#2d6a85] uppercase">
                  Thông tin sản phẩm
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Tình trạng:{' '}
                  <span className="font-medium text-slate-800">
                    {singleProduct.condition}
                  </span>
                  {singleProduct.description
                    ? ` • ${singleProduct.description}`
                    : ' • Chưa có mô tả chi tiết.'}
                </p>
              </div>

              {/* Thông tin người đăng */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="text-[11px] font-bold tracking-wider text-[#2d6a85] uppercase">
                  Thông tin người đăng
                </p>
                <div className="mt-2 flex items-center gap-3">
                  {singleProduct.sellerAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={singleProduct.sellerAvatarUrl}
                      alt={singleProduct.sellerName}
                      className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#006591] text-xs font-bold text-white">
                      {getInitials(singleProduct.sellerName)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {singleProduct.sellerName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {singleProduct.sellerEmail
                        ? `${singleProduct.sellerEmail} • `
                        : ''}
                      Đã đăng: {singleProduct.sellerProductCount} sản phẩm
                    </p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <ul className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              {selectedProducts.map((p) => {
                const statusMeta = APPROVAL_STATUS_META[p.approvalStatus];
                return (
                  <li
                    key={p.id}
                    className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5"
                  >
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="h-10 w-10 shrink-0 rounded-md border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-100 text-[9px] text-slate-400">
                        No img
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-[#006591]">
                          #{p.shortCode}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {p.title}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-slate-700">
                      {formatVnd(p.startingPrice)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Lý do xóa */}
          <div>
            <label
              htmlFor="delete-product-reason"
              className="mb-1.5 block text-xs font-semibold text-slate-800"
            >
              Lý do xóa sản phẩm <span className="text-red-500">*</span>
            </label>
            <textarea
              id="delete-product-reason"
              rows={2}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (fieldErrors.reason) {
                  setFieldErrors((prev) => ({ ...prev, reason: '' }));
                }
              }}
              placeholder="Nhập lý do xóa sản phẩm (ví dụ: Vi phạm chính sách, thông tin không chính xác...)"
              className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-red-500 focus:outline-none"
            />
            {fieldErrors.reason && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.reason}</p>
            )}
          </div>

          {/* Ghi chú khôi phục */}
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-800">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
            <p className="leading-relaxed">
              Đây là xóa mềm: dữ liệu và lịch sử liên quan vẫn được giữ nguyên
              trong mục <strong>Thùng rác</strong> để có thể khôi phục sau.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#dc2626] px-5 text-sm font-semibold text-white hover:bg-[#b91c1c] disabled:opacity-60"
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
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M19 6l-1 14H6L5 6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
            {submitting ? 'Đang chuyển...' : 'Chuyển vào thùng rác'}
          </button>
        </div>
      </div>
    </div>
  );
}