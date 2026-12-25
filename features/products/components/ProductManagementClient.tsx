'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as yup from 'yup';
import { ADMIN_BASE_PATH } from '@/lib/admin-path';
import { restoreProductsAction } from '../actions';
import {
  APPROVAL_STATUS_META,
  PRICE_RANGE_OPTIONS,
  PRODUCT_CONDITIONS,
  type CategoryOption,
  type PriceRangeFilter,
  type ProductFilterValues,
  type ProductItem,
  type ProductViewTab,
  type SellerOption,
} from '../types';
import { productFilterSchema } from '../validation';
import { CreateProductModal } from './CreateProductModal';
import { DeleteProductModal } from './DeleteProductModal';
import { EditProductModal } from './EditProductModal';
import { ReviewProductModal } from './ReviewProductModal';

interface ProductManagementClientProps {
  products: ProductItem[];
  categories: CategoryOption[];
  sellers: SellerOption[];
  total: number;
  page: number;
  pageSize: number;
  activeTab: ProductViewTab;
  activeCount: number;
  trashCount: number;
  initialFilters: ProductFilterValues;
}

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
}

function formatDeletedAt(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ProductManagementClient({
  products,
  categories,
  sellers,
  total,
  page,
  pageSize,
  activeTab,
  activeCount,
  trashCount,
  initialFilters,
}: ProductManagementClientProps) {
  const router = useRouter();
  const [filters, setFilters] = useState<ProductFilterValues>(initialFilters);
  const [filterErrors, setFilterErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [reviewProduct, setReviewProduct] = useState<ProductItem | null>(null);
  const [editProduct, setEditProduct] = useState<ProductItem | null>(null);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const isTrashView = activeTab === 'trash';
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(total, page * pageSize);

  const allSelected =
    products.length > 0 && products.every((p) => selectedIds.includes(p.id));

  const selectedProducts = useMemo(
    () => products.filter((p) => selectedIds.includes(p.id)),
    [products, selectedIds],
  );

  const pushQuery = (
    nextFilters: ProductFilterValues,
    nextPage = 1,
    nextTab: ProductViewTab = activeTab,
  ) => {
    const params = new URLSearchParams();
    if (nextTab === 'trash') params.set('view', 'trash');
    if (nextFilters.title) params.set('title', nextFilters.title);
    if (nextFilters.categoryId && nextFilters.categoryId !== 'all') {
      params.set('categoryId', nextFilters.categoryId);
    }
    if (nextFilters.sellerName) {
      params.set('sellerName', nextFilters.sellerName);
    }
    if (nextFilters.priceRange && nextFilters.priceRange !== 'all') {
      params.set('priceRange', nextFilters.priceRange);
    }
    if (nextFilters.condition && nextFilters.condition !== 'all') {
      params.set('condition', nextFilters.condition);
    }
    if (nextPage > 1) params.set('page', String(nextPage));

    const queryString = params.toString();
    router.push(
      `${ADMIN_BASE_PATH}/products${queryString ? `?${queryString}` : ''}`,
    );
  };

  const handleSwitchTab = (nextTab: ProductViewTab) => {
    if (nextTab === activeTab) return;
    setSelectedIds([]);
    setNotice(null);
    pushQuery(filters, 1, nextTab);
  };

  const applyFilterImmediately = (patch: Partial<ProductFilterValues>) => {
    const nextFilters: ProductFilterValues = { ...filters, ...patch };
    setFilters(nextFilters);
    setFilterErrors({});
    setNotice(null);
    setSelectedIds([]);
    pushQuery(nextFilters, 1, activeTab);
  };

  const handleFilterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    try {
      const validated = await productFilterSchema.validate(filters, {
        abortEarly: false,
      });
      setFilterErrors({});
      setSelectedIds([]);
      pushQuery(
        {
          title: validated.title,
          categoryId: validated.categoryId,
          sellerName: validated.sellerName,
          priceRange: validated.priceRange as PriceRangeFilter,
          condition: validated.condition,
        },
        1,
        activeTab,
      );
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const nextErrors: Record<string, string> = {};
        err.inner.forEach((item) => {
          if (item.path && !nextErrors[item.path]) {
            nextErrors[item.path] = item.message;
          }
        });
        setFilterErrors(nextErrors);
      }
    }
  };

  const handleResetFilters = () => {
    const empty: ProductFilterValues = {
      title: '',
      categoryId: 'all',
      sellerName: '',
      priceRange: 'all',
      condition: 'all',
    };
    setFilters(empty);
    setFilterErrors({});
    setSelectedIds([]);
    pushQuery(empty, 1, activeTab);
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleRestore = async (ids: string[]) => {
    if (ids.length === 0) return;
    setNotice(null);
    setRestoring(true);
    try {
      const result = await restoreProductsAction({ productIds: ids });
      if (!result.success) {
        setNotice({
          type: 'error',
          text: result.error ?? 'Không thể khôi phục sản phẩm.',
        });
        return;
      }
      setSelectedIds([]);
      setNotice({
        type: 'success',
        text: result.message ?? 'Đã khôi phục sản phẩm.',
      });
      router.refresh();
    } catch {
      setNotice({
        type: 'error',
        text: 'Đã xảy ra lỗi khi khôi phục sản phẩm.',
      });
    } finally {
      setRestoring(false);
    }
  };

  const handleModalSuccess = (message: string) => {
    setShowCreateModal(false);
    setShowDeleteModal(false);
    setReviewProduct(null);
    setEditProduct(null);
    setSelectedIds([]);
    setNotice({ type: 'success', text: message });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {/* Header + Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quản lý sản phẩm
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kiểm duyệt, theo dõi và quản lý toàn bộ các lô đấu giá trên hệ
            thống.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isTrashView ? (
            <button
              type="button"
              disabled={selectedIds.length === 0 || restoring}
              onClick={() => handleRestore(selectedIds)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {restoring ? 'Đang khôi phục...' : 'Khôi phục đã chọn'}
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  setNotice(null);
                  setShowDeleteModal(true);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-4 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Xóa
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  setShowCreateModal(true);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#006591] px-4 text-sm font-semibold text-white hover:bg-[#004f73]"
              >
                <span>+</span>
                Thêm sản phẩm
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs: Danh sách chính / Thùng rác */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleSwitchTab('active')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            !isTrashView
              ? 'border-[#006591] text-[#006591]'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Danh sách sản phẩm
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
            {activeCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSwitchTab('trash')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            isTrashView
              ? 'border-[#006591] text-[#006591]'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Thùng rác
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              trashCount > 0
                ? 'bg-red-100 text-red-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {trashCount}
          </span>
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Card bộ lọc */}
      <form
        onSubmit={handleFilterSubmit}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Tên sản phẩm
            </label>
            <input
              type="text"
              value={filters.title}
              onChange={(e) =>
                setFilters((p) => ({ ...p, title: e.target.value }))
              }
              placeholder="Nhập tên..."
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
            />
            {filterErrors.title && (
              <p className="mt-1 text-xs text-red-600">{filterErrors.title}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Loại sản phẩm
            </label>
            <select
              value={filters.categoryId}
              onChange={(e) =>
                applyFilterImmediately({ categoryId: e.target.value })
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-[#006591] focus:outline-none"
            >
              <option value="all">Tất cả chủng loại</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Người đăng
            </label>
            <input
              type="text"
              value={filters.sellerName}
              onChange={(e) =>
                setFilters((p) => ({ ...p, sellerName: e.target.value }))
              }
              placeholder="Tên người đăng..."
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
            />
            {filterErrors.sellerName && (
              <p className="mt-1 text-xs text-red-600">
                {filterErrors.sellerName}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Mức giá
            </label>
            <select
              value={filters.priceRange}
              onChange={(e) =>
                applyFilterImmediately({
                  priceRange: e.target.value as PriceRangeFilter,
                })
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-[#006591] focus:outline-none"
            >
              {PRICE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Tình trạng
            </label>
            <select
              value={filters.condition}
              onChange={(e) =>
                applyFilterImmediately({ condition: e.target.value })
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-[#006591] focus:outline-none"
            >
              <option value="all">Tất cả tình trạng</option>
              {PRODUCT_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-4 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-sm font-medium text-slate-500 hover:text-slate-700"
          >
            Đặt lại
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[#006591] px-5 text-sm font-semibold text-white hover:bg-[#004f73]"
          >
            Lọc kết quả
          </button>
        </div>
      </form>

      {/* Bảng danh sách */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50/80 text-left text-xs font-semibold text-slate-600">
              <tr>
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-slate-300 text-[#006591]"
                  />
                </th>
                <th className="px-4 py-3.5">ID</th>
                <th className="px-4 py-3.5">Ảnh</th>
                <th className="px-4 py-3.5">Tên sản phẩm</th>
                <th className="px-4 py-3.5">Chủng loại</th>
                <th className="px-4 py-3.5">Người đăng</th>
                <th className="px-4 py-3.5">Giá ban đầu</th>
                {isTrashView ? (
                  <>
                    <th className="px-4 py-3.5">Lý do xóa</th>
                    <th className="px-4 py-3.5">Ngày xóa</th>
                    <th className="px-4 py-3.5 text-center">Khôi phục</th>
                  </>
                ) : (
                  <>
                    <th className="px-4 py-3.5">Trạng thái duyệt</th>
                    <th className="px-4 py-3.5">Tình trạng</th>
                    <th className="px-4 py-3.5 text-center">Duyệt</th>
                    <th className="px-4 py-3.5 text-center">Sửa</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {products.length === 0 ? (
                <tr>
                  <td
                    colSpan={isTrashView ? 10 : 11}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    {isTrashView
                      ? 'Thùng rác đang trống.'
                      : 'Không tìm thấy sản phẩm nào phù hợp.'}
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const statusMeta =
                    APPROVAL_STATUS_META[product.approvalStatus];
                  const isChecked = selectedIds.includes(product.id);

                  return (
                    <tr
                      key={product.id}
                      className={
                        isChecked ? 'bg-sky-50/40' : 'hover:bg-slate-50/60'
                      }
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleOne(product.id)}
                          className="h-4 w-4 rounded border-slate-300 text-[#006591]"
                        />
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">
                        #{product.shortCode}
                      </td>
                      <td className="px-4 py-3.5">
                        {product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.imageUrl}
                            alt={product.title}
                            className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[10px] text-slate-400">
                            No img
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {isTrashView ? (
                          <span className="max-w-55 block font-medium text-slate-700">
                            {product.title}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setNotice(null);
                              setReviewProduct(product);
                            }}
                            className="max-w-55 text-left font-medium text-[#006591] hover:underline"
                          >
                            {product.title}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {product.categoryName}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {product.sellerName}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {formatVnd(product.startingPrice)}
                      </td>
                      {isTrashView ? (
                        <>
                          <td className="max-w-56 px-4 py-3.5 text-xs text-slate-600">
                            {product.deleteReason || 'Không ghi lý do'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                            {formatDeletedAt(product.deletedAt)}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              disabled={restoring}
                              onClick={() => handleRestore([product.id])}
                              title="Khôi phục sản phẩm"
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              Khôi phục
                            </button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-slate-600">
                            {product.condition}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              aria-label={`Duyệt ${product.title}`}
                              title="Kiểm duyệt sản phẩm"
                              onClick={() => {
                                setNotice(null);
                                setReviewProduct(product);
                              }}
                              className="rounded-lg p-2 text-[#006591] hover:bg-sky-50"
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
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              aria-label={`Sửa ${product.title}`}
                              title="Sửa sản phẩm"
                              onClick={() => {
                                setNotice(null);
                                setEditProduct(product);
                              }}
                              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#006591]"
                            >
                              <svg
                                className="h-4 w-4"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                              >
                                <path d="M12 20h9" />
                                <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
                              </svg>
                            </button>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-sm sm:flex-row">
          <p className="text-slate-500">
            Hiển thị{' '}
            <span className="font-semibold text-slate-800">
              {startItem}-{endItem}
            </span>{' '}
            trong tổng số{' '}
            <span className="font-semibold text-slate-800">
              {total.toLocaleString('vi-VN')}
            </span>{' '}
            sản phẩm
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => pushQuery(filters, page - 1, activeTab)}
              className="h-8 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              Trước
            </button>
            <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#006591] px-2.5 text-xs font-semibold text-white">
              {page}
            </span>
            <span className="px-1 text-xs text-slate-400">/ {totalPages}</span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => pushQuery(filters, page + 1, activeTab)}
              className="h-8 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      <CreateProductModal
        open={showCreateModal}
        categories={categories}
        sellers={sellers}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleModalSuccess}
      />

      <ReviewProductModal
        open={reviewProduct !== null}
        product={reviewProduct}
        onClose={() => setReviewProduct(null)}
        onSuccess={handleModalSuccess}
      />

      <EditProductModal
        open={editProduct !== null}
        product={editProduct}
        categories={categories}
        sellers={sellers}
        onClose={() => setEditProduct(null)}
        onSuccess={handleModalSuccess}
      />

      <DeleteProductModal
        open={showDeleteModal}
        selectedProducts={selectedProducts}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleModalSuccess}
      />
    </div>
  );
}