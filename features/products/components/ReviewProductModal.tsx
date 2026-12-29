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
import { reviewProductAction } from '../actions';
import { APPROVAL_STATUS_META, type ProductItem } from '../types';

const { Text, Title } = Typography;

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

function getApprovalTagColor(status: ProductItem['approvalStatus']): string {
  if (status === 'approved') return 'green';
  if (status === 'rejected') return 'red';
  return 'gold';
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
    <Modal
      open
      onCancel={() => {
        if (submitting === null) onClose();
      }}
      centered
      width={680}
      closable={submitting === null}
      mask={{ closable: submitting === null }}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <Button
            size="large"
            onClick={onClose}
            disabled={submitting !== null}
            className="w-full! sm:w-auto!"
          >
            Quay lại
          </Button>
          <Button
            size="large"
            danger
            type="primary"
            loading={submitting === 'rejected'}
            disabled={submitting !== null && submitting !== 'rejected'}
            onClick={() => void handleDecision('rejected')}
            className="w-full! sm:w-auto!"
          >
            {submitting === 'rejected' ? 'Đang xử lý...' : 'Không duyệt'}
          </Button>
          <Button
            size="large"
            type="primary"
            loading={submitting === 'approved'}
            disabled={submitting !== null && submitting !== 'approved'}
            onClick={() => void handleDecision('approved')}
            className="w-full! bg-[#006591]! hover:bg-[#004f73]! sm:w-auto!"
          >
            {submitting === 'approved' ? 'Đang xử lý...' : 'Duyệt'}
          </Button>
        </div>
      }
      title={
        <div className="flex items-center gap-3 pr-6">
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
          <div className="min-w-0">
            <Text strong className="block text-base text-slate-900">
              Kiểm duyệt sản phẩm
            </Text>
            <Text type="secondary" className="block text-xs font-normal">
              Xem xét thông tin sản phẩm trước khi phê duyệt đăng đấu giá.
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
      <div className="space-y-5">
        {error && <Alert type="error" showIcon title={error} />}

        {/* Thông tin sản phẩm */}
        <div className="space-y-3.5">
          <p className="text-[11px] font-bold tracking-wider text-[#2d6a85] uppercase">
            Thông tin sản phẩm
          </p>

          <div className="flex items-start gap-3.5 sm:gap-4">
            {product.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.imageUrl}
                alt={product.title}
                className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover sm:h-20 sm:w-20"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-200/80 text-xs text-slate-400 sm:h-20 sm:w-20">
                No img
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag color="blue" className="m-0! font-semibold!">
                  #{product.shortCode}
                </Tag>
                <Tag
                  color={getApprovalTagColor(product.approvalStatus)}
                  className="m-0!"
                >
                  {statusMeta.label}
                </Tag>
              </div>
              <Title level={5} className="mt-1.5! mb-0.5! text-slate-900!">
                {product.title}
              </Title>
              <Text type="secondary" className="block text-xs">
                Chủng loại:{' '}
                <span className="font-medium text-slate-700">
                  {product.categoryName}
                </span>{' '}
                - Tình trạng:{' '}
                <span className="font-medium text-slate-700">
                  {product.condition}
                </span>
              </Text>
            </div>
          </div>

          {/* 4 ô thông số */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
              <p className="text-[11px] text-slate-500">Giá ban đầu</p>
              <p className="mt-0.5 text-sm font-bold text-[#006591] tabular-nums">
                {formatVnd(product.startingPrice)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
              <p className="text-[11px] text-slate-500">Bước giá</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                {formatVnd(product.bidStep)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
              <p className="text-[11px] text-slate-500">Thời gian bắt đầu</p>
              <p className="mt-0.5 text-xs font-bold text-slate-900">
                {formatDateTime(product.startTime)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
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
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-3 sm:gap-3.5 sm:px-4">
            <Avatar
              size={40}
              src={product.sellerAvatarUrl || undefined}
              className="shrink-0! bg-[#006591]! text-xs! font-bold!"
            >
              {getInitials(product.sellerName)}
            </Avatar>
            <div className="min-w-0 flex-1">
              <Text strong className="block truncate text-sm text-slate-900">
                {product.sellerName}
              </Text>
              <Text type="secondary" className="block text-xs">
                {product.sellerEmail ? `${product.sellerEmail} • ` : ''}
                Thành viên từ: {formatMemberSince(product.sellerCreatedAt)} • Đã
                đăng: {product.sellerProductCount} sản phẩm
              </Text>
            </div>
          </div>
        </div>

        {/* Lý do không duyệt */}
        <Form layout="vertical" requiredMark={false}>
          <Form.Item
            label="Lý do không duyệt (nếu từ chối)"
            validateStatus={fieldErrors.rejectReason ? 'error' : undefined}
            help={fieldErrors.rejectReason}
            className="mb-0!"
          >
            <Input.TextArea
              rows={3}
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                if (fieldErrors.rejectReason) {
                  setFieldErrors((prev) => ({ ...prev, rejectReason: '' }));
                }
              }}
              placeholder="Nhập lý do chi tiết để gửi thông báo cho người đăng..."
            />
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
}