'use client';

import { useState } from 'react';
import {
  Alert,
  Avatar,
  Button,
  Form,
  Input,
  Modal,
  Tag,
  Typography,
} from 'antd';
import { deleteProductsAction } from '../actions';
import { APPROVAL_STATUS_META, type ProductItem } from '../types';

const { Text } = Typography;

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

function getApprovalTagColor(status: ProductItem['approvalStatus']): string {
  if (status === 'approved') return 'green';
  if (status === 'rejected') return 'red';
  return 'gold';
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
      onSuccess(result.message ?? 'Đã chuyển sản phẩm vào thùng rác.');
    } catch {
      setError('Đã xảy ra lỗi khi chuyển sản phẩm vào thùng rác.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onCancel={() => {
        if (!submitting) onClose();
      }}
      centered
      width={520}
      closable={!submitting}
      mask={{ closable: !submitting }}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <Button
            size="large"
            onClick={onClose}
            disabled={submitting}
            className="w-full! sm:w-auto!"
          >
            Hủy
          </Button>
          <Button
            size="large"
            type="primary"
            danger
            loading={submitting}
            onClick={() => void handleConfirm()}
            className="w-full! sm:w-auto!"
          >
            {submitting ? 'Đang chuyển...' : 'Chuyển vào thùng rác'}
          </Button>
        </div>
      }
      title={
        <div className="flex items-start gap-3 pr-6">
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
          <div className="min-w-0">
            <Text strong className="block text-base text-slate-900">
              Chuyển vào thùng rác
            </Text>
            <Text
              type="secondary"
              className="mt-0.5 block text-xs leading-relaxed font-normal"
            >
              {singleProduct ? (
                'Sản phẩm sẽ được ẩn khỏi danh sách chính và chuyển vào thùng rác. Bạn có thể khôi phục lại bất cứ lúc nào.'
              ) : (
                <>
                  <span className="font-semibold text-red-600">
                    {selectedProducts.length}
                  </span>{' '}
                  sản phẩm đã chọn sẽ được chuyển vào thùng rác. Bạn có thể khôi
                  phục lại bất cứ lúc nào.
                </>
              )}
            </Text>
          </div>
        </div>
      }
      styles={{
        body: {
          maxHeight: '72vh',
          overflowY: 'auto',
          paddingTop: 12,
        },
      }}
    >
      <div className="space-y-3.5">
        {error && <Alert type="error" showIcon title={error} />}

        {singleProduct && singleStatusMeta ? (
          <>
            {/* Thẻ tóm tắt sản phẩm */}
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:gap-3.5 sm:p-3.5">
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
                  <Tag color="blue" className="m-0! text-[11px]! font-semibold!">
                    #{singleProduct.shortCode}
                  </Tag>
                  <Tag
                    color={getApprovalTagColor(singleProduct.approvalStatus)}
                    className="m-0! text-[11px]!"
                  >
                    {singleStatusMeta.label}
                  </Tag>
                </div>
                <Text
                  strong
                  className="mt-1 block truncate text-sm text-slate-900"
                >
                  {singleProduct.title}
                </Text>
                <Text type="secondary" className="mt-0.5 block text-xs">
                  {singleProduct.categoryName} • Giá ban đầu:{' '}
                  <span className="font-medium text-slate-700 tabular-nums">
                    {formatVnd(singleProduct.startingPrice)}
                  </span>
                </Text>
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
                <Avatar
                  size={36}
                  src={singleProduct.sellerAvatarUrl || undefined}
                  className="shrink-0! bg-[#006591]! text-xs! font-bold!"
                >
                  {getInitials(singleProduct.sellerName)}
                </Avatar>
                <div className="min-w-0 flex-1">
                  <Text strong className="block truncate text-sm text-slate-900">
                    {singleProduct.sellerName}
                  </Text>
                  <Text type="secondary" className="block truncate text-xs">
                    {singleProduct.sellerEmail
                      ? `${singleProduct.sellerEmail} • `
                      : ''}
                    Đã đăng: {singleProduct.sellerProductCount} sản phẩm
                  </Text>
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
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#006591]">
                        #{p.shortCode}
                      </span>
                      <Tag
                        color={getApprovalTagColor(p.approvalStatus)}
                        className="m-0! text-[10px]!"
                      >
                        {statusMeta.label}
                      </Tag>
                    </div>
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {p.title}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-slate-700 tabular-nums">
                    {formatVnd(p.startingPrice)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {/* Lý do xóa */}
        <Form layout="vertical" requiredMark>
          <Form.Item
            label="Lý do xóa sản phẩm"
            required
            validateStatus={fieldErrors.reason ? 'error' : undefined}
            help={fieldErrors.reason}
            className="mb-0!"
          >
            <Input.TextArea
              rows={2}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (fieldErrors.reason) {
                  setFieldErrors((prev) => ({ ...prev, reason: '' }));
                }
              }}
              placeholder="Nhập lý do xóa sản phẩm (ví dụ: Vi phạm chính sách, thông tin không chính xác...)"
            />
          </Form.Item>
        </Form>

        {/* Ghi chú khôi phục */}
        <Alert
          type="warning"
          showIcon
          title={
            <span className="text-xs leading-relaxed">
              Đây là xóa mềm: dữ liệu và lịch sử liên quan vẫn được giữ nguyên
              trong mục <strong>Thùng rác</strong> để có thể khôi phục sau.
            </span>
          }
        />
      </div>
    </Modal>
  );
}