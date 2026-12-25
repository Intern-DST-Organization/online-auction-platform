'use client';

import { useState } from 'react';
import { updateProductAction } from '../actions';
import {
  PRODUCT_CONDITIONS,
  type ApprovalStatus,
  type CategoryOption,
  type ProductItem,
  type SellerOption,
} from '../types';

interface EditProductModalProps {
  open: boolean;
  product: ProductItem | null;
  categories: CategoryOption[];
  sellers: SellerOption[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EditProductModal({
  open,
  product,
  categories,
  sellers,
  onClose,
  onSuccess,
}: EditProductModalProps) {
  if (!open || !product) return null;

  return (
    <EditProductForm
      key={product.id}
      product={product}
      categories={categories}
      sellers={sellers}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function EditProductForm({
  product,
  categories,
  sellers,
  onClose,
  onSuccess,
}: {
  product: ProductItem;
  categories: CategoryOption[];
  sellers: SellerOption[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [title, setTitle] = useState(product.title);
  const [categoryId, setCategoryId] = useState(
    product.categoryId || categories[0]?.id || '',
  );
  const [condition, setCondition] = useState(
    product.condition || PRODUCT_CONDITIONS[0],
  );
  const [startingPrice, setStartingPrice] = useState(
    String(product.startingPrice),
  );
  const [bidStep, setBidStep] = useState(String(product.bidStep));
  const [startTime, setStartTime] = useState(
    toDatetimeLocal(product.startTime),
  );
  const [endTime, setEndTime] = useState(toDatetimeLocal(product.endTime));
  const [sellerId, setSellerId] = useState(product.sellerId);
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus>(
    product.approvalStatus,
  );
  const [description, setDescription] = useState(product.description);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const formData = new FormData();
    formData.set('id', product.id);
    formData.set('title', title);
    formData.set('categoryId', categoryId);
    formData.set('condition', condition);
    formData.set('startingPrice', startingPrice);
    formData.set('bidStep', bidStep);
    formData.set('startTime', startTime);
    formData.set('endTime', endTime);
    formData.set('sellerId', sellerId);
    formData.set('approvalStatus', approvalStatus);
    formData.set('description', description);
    if (imageFile) {
      formData.set('image', imageFile);
    }

    setSubmitting(true);
    try {
      const result = await updateProductAction(formData);
      if (!result.success) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        if (result.error) setError(result.error);
        return;
      }
      onSuccess(result.message ?? 'Đã cập nhật sản phẩm.');
    } catch {
      setError('Đã xảy ra lỗi khi cập nhật sản phẩm.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              Cập nhật sản phẩm
              <span className="rounded bg-sky-50 px-2 py-0.5 text-xs font-semibold text-[#006591]">
                #{product.shortCode}
              </span>
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Chỉnh sửa thông tin chi tiết và trạng thái lô đấu giá.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tên sản phẩm <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Chủng loại <span className="text-red-500">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-[#006591] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {fieldErrors.categoryId && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.categoryId}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tình trạng <span className="text-red-500">*</span>
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-[#006591] focus:outline-none"
              >
                {PRODUCT_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Giá khởi điểm (VNĐ) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
              />
              {fieldErrors.startingPrice && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.startingPrice}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Bước giá tối thiểu (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                value={bidStep}
                onChange={(e) => setBidStep(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
              />
              {fieldErrors.bidStep && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.bidStep}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Thời gian bắt đầu <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
              />
              {fieldErrors.startTime && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.startTime}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Thời gian kết thúc <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
              />
              {fieldErrors.endTime && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.endTime}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Người đăng <span className="text-red-500">*</span>
              </label>
              <select
                value={sellerId}
                onChange={(e) => setSellerId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-[#006591] focus:outline-none"
              >
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} {s.email ? `(${s.email})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Trạng thái duyệt
              </label>
              <select
                value={approvalStatus}
                onChange={(e) =>
                  setApprovalStatus(e.target.value as ApprovalStatus)
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-[#006591] focus:outline-none"
              >
                <option value="pending_review">Chưa duyệt</option>
                <option value="approved">Được đăng</option>
                <option value="rejected">Không được đăng</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Hình ảnh sản phẩm
            </label>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex min-w-0 items-center gap-3">
                {product.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.imageUrl}
                    alt={product.title}
                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[10px] text-slate-400">
                    No img
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {imageFile
                      ? imageFile.name
                      : product.imageUrl
                        ? 'Ảnh hiện tại'
                        : 'Chưa có ảnh'}
                  </p>
                  <p className="text-xs text-slate-500">
                    PNG, JPG, WEBP tối đa 5MB
                  </p>
                </div>
              </div>
              <label className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Thay ảnh
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>
            </div>
            {fieldErrors.image && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.image}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Mô tả chi tiết
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#006591] focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-lg bg-[#006591] px-5 text-sm font-semibold text-white hover:bg-[#004f73] disabled:opacity-60"
            >
              {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}