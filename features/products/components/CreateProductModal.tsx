'use client';

import { useEffect, useRef, useState } from 'react';
import { createProductAction } from '../actions';
import {
  PRODUCT_CONDITIONS,
  type ApprovalStatus,
  type CategoryOption,
  type SellerOption,
} from '../types';

interface CreateProductModalProps {
  open: boolean;
  categories: CategoryOption[];
  sellers: SellerOption[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

function toDatetimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CreateProductModal({
  open,
  categories,
  sellers,
  onClose,
  onSuccess,
}: CreateProductModalProps) {
  if (!open) return null;

  return (
    <CreateProductForm
      categories={categories}
      sellers={sellers}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function CreateProductForm({
  categories,
  sellers,
  onClose,
  onSuccess,
}: Omit<CreateProductModalProps, 'open'>) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [condition, setCondition] = useState<string>(PRODUCT_CONDITIONS[0]);
  const [startingPrice, setStartingPrice] = useState('50000000');
  const [bidStep, setBidStep] = useState('1000000');
  const [startTime, setStartTime] = useState(() =>
    toDatetimeLocal(new Date(Date.now() + 60 * 60 * 1000)),
  );
  const [endTime, setEndTime] = useState(() =>
    toDatetimeLocal(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
  );
  const [sellerId, setSellerId] = useState(sellers[0]?.id ?? '');
  const [approvalStatus, setApprovalStatus] =
    useState<ApprovalStatus>('pending_review');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        image: 'Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.',
      }));
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        image: 'Kích thước ảnh tối đa là 5MB.',
      }));
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const formData = new FormData();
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
      const result = await createProductAction(formData);
      if (!result.success) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        if (result.error) setError(result.error);
        return;
      }
      onSuccess(result.message ?? 'Đã thêm sản phẩm mới.');
    } catch (err) {
      console.error('createProductAction error:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Đã xảy ra lỗi không xác định khi tạo sản phẩm.';
      setError(`Đã xảy ra lỗi khi tạo sản phẩm: ${message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Thêm sản phẩm mới
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Nhập thông tin chi tiết để tạo lô đấu giá mới trên hệ thống.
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
              placeholder="VD: Đồng hồ Omega Seamaster 300M..."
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
                <option value="">Chọn chủng loại</option>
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
              {fieldErrors.condition && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.condition}
                </p>
              )}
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
                <option value="">Chọn người đăng</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} {s.email ? `(${s.email})` : ''}
                  </option>
                ))}
              </select>
              {fieldErrors.sellerId && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.sellerId}
                </p>
              )}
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

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageChange}
              className="hidden"
            />

            {previewUrl && imageFile ? (
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={`Xem trước ${imageFile.name}`}
                    className="h-20 w-20 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {imageFile.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatFileSize(imageFile.size)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Chọn ảnh khác
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleRemoveImage}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center hover:border-[#006591]/50 disabled:opacity-60"
              >
                <span className="text-sm font-semibold text-slate-800">
                  Chọn ảnh từ thiết bị
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  Hỗ trợ PNG, JPG, WEBP tối đa 5MB
                </span>
              </button>
            )}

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
              placeholder="Nhập mô tả tình trạng, xuất xứ và phụ kiện đi kèm..."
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
              {submitting ? 'Đang lưu...' : 'Lưu & Tạo sản phẩm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}