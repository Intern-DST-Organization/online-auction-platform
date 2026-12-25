'use client';

import Link from 'next/link';
import type { OrderInvoiceData } from '../types';

interface OrderInvoiceClientProps {
  invoice: OrderInvoiceData;
}

const COMPANY_BANK = {
  accountName: 'CONG TY CO PHAN BIDDINGHUB',
  accountNumber: '0071001234567',
  bankName: 'Vietcombank',
};

function formatVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso));
}

export function OrderInvoiceClient({ invoice }: OrderInvoiceClientProps) {
  const fullAddress = [
    invoice.buyer.address,
    invoice.buyer.wardName,
    invoice.buyer.provinceName,
    invoice.buyer.country,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="mx-auto max-w-4xl">
      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print:border-none print:p-0 print:shadow-none sm:p-10">
        {/* Banner thông báo */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm">
          <p className="font-semibold text-amber-900">
            Đơn hàng #{invoice.orderCode} đã được đặt thành công!
          </p>
          {invoice.paymentDeadline && (
            <p className="mt-0.5 text-xs text-amber-800">
              Vui lòng hoàn tất thanh toán trước{' '}
              <span className="font-semibold">
                {formatDateTime(invoice.paymentDeadline)}
              </span>{' '}
              để giữ đơn hàng đấu giá.
            </p>
          )}
        </div>

        {/* Header hóa đơn */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
          <div>
            <p className="text-2xl font-bold text-sky-900">BiddingHub Inc.</p>
            <p className="mt-1 text-xs text-slate-500">
              Hotline: 1900 1234 • Email: support@biddinghub.vn
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-lg font-bold tracking-wide text-slate-900">
              HÓA ĐƠN ĐIỆN TỬ
            </p>
            <p className="text-xs font-medium text-slate-500">
              PHIẾU XÁC NHẬN ĐẤU GIÁ
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ngày lập: {formatDateTime(invoice.createdAt)}
            </p>
          </div>
        </div>

        {/* Thông tin người mua & người bán / nhà tổ chức */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-slate-900">Thông tin người mua</p>
            <p>
              <span className="text-slate-500">Họ tên: </span>
              <span className="font-medium text-slate-900">
                {invoice.buyer.fullName}
              </span>
            </p>
            <p>
              <span className="text-slate-500">Điện thoại: </span>
              <span className="font-medium text-slate-900">
                {invoice.buyer.phone || '—'}
              </span>
            </p>
            <p>
              <span className="text-slate-500">Email: </span>
              <span className="font-medium text-slate-900">
                {invoice.buyer.email}
              </span>
            </p>
            <p>
              <span className="text-slate-500">Địa chỉ: </span>
              <span className="font-medium text-slate-900">
                {fullAddress || '—'}
              </span>
            </p>
          </div>

          <div className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-slate-900">
              Thông tin người bán / nhà tổ chức
            </p>
            <p>
              <span className="text-slate-500">Đơn vị: </span>
              <span className="font-medium text-slate-900">
                {invoice.seller.name}
              </span>
            </p>
            <p>
              <span className="text-slate-500">Trụ sở: </span>
              <span className="font-medium text-slate-900">
                {invoice.seller.address}
              </span>
            </p>
            <p>
              <span className="text-slate-500">Quốc gia: </span>
              <span className="font-medium text-slate-900">
                {invoice.seller.country}
              </span>
            </p>
            <p>
              <span className="text-slate-500">Mã đơn hàng: </span>
              <span className="font-mono font-semibold text-sky-700">
                {invoice.orderCode}
              </span>
            </p>
          </div>
        </div>

        {/* 3 thẻ tóm tắt */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="text-xs text-slate-500">Mã đơn hàng</p>
            <p className="mt-1 font-mono text-sm font-bold text-slate-900">
              {invoice.orderCode}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="text-xs text-slate-500">Hình thức thanh toán</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {invoice.paymentMethod}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="text-xs text-slate-500">Hình thức giao hàng</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {invoice.shippingMethod}
            </p>
          </div>
        </div>

        {/* Bảng chi tiết sản phẩm & phí */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3 text-center">STT</th>
                <th className="px-4 py-3">Tên vật phẩm đấu giá</th>
                <th className="px-4 py-3 text-center">Số lượng</th>
                <th className="px-4 py-3 text-right">Đơn giá</th>
                <th className="px-4 py-3 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-3 text-center text-slate-500">1</td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {invoice.product.title} ({invoice.product.code})
                </td>
                <td className="px-4 py-3 text-center text-slate-700">
                  {invoice.product.quantity}
                </td>
                <td className="px-4 py-3 text-right text-slate-700">
                  {formatVND(invoice.product.winningPrice)}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  {formatVND(invoice.product.winningPrice)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-center text-slate-500">2</td>
                <td className="px-4 py-3 text-slate-700">
                  Phí dịch vụ sàn đấu giá (10%)
                </td>
                <td className="px-4 py-3 text-center text-slate-700">1</td>
                <td className="px-4 py-3 text-right text-slate-700">
                  {formatVND(invoice.serviceFee)}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  {formatVND(invoice.serviceFee)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-center text-slate-500">3</td>
                <td className="px-4 py-3 text-slate-700">
                  Phí vận chuyển ({invoice.shippingMethod})
                </td>
                <td className="px-4 py-3 text-center text-slate-700">1</td>
                <td className="px-4 py-3 text-right text-slate-700">
                  {formatVND(invoice.shippingFee)}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  {formatVND(invoice.shippingFee)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Thông tin thanh toán & tổng tiền */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-sky-100 bg-sky-50/40 p-4 text-sm">
            <p className="font-semibold text-sky-900">Thông tin thanh toán</p>
            <div className="flex justify-between gap-2 text-xs">
              <span className="text-slate-500">Tên tài khoản:</span>
              <span className="font-semibold text-slate-900">
                {COMPANY_BANK.accountName}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-xs">
              <span className="text-slate-500">Số tài khoản:</span>
              <span className="font-mono font-bold text-sky-800">
                {COMPANY_BANK.accountNumber}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-xs">
              <span className="text-slate-500">Ngân hàng:</span>
              <span className="font-medium text-slate-900">
                {COMPANY_BANK.bankName}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-xs">
              <span className="text-slate-500">Nội dung CK:</span>
              <span className="rounded bg-rose-100 px-2 py-0.5 font-mono font-semibold text-rose-700">
                {invoice.orderCode.replace('-', '')}
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-center space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Tổng giá trị vật phẩm:</span>
              <span className="font-medium text-slate-900">
                {formatVND(invoice.winningPrice)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Phí dịch vụ &amp; vận chuyển:</span>
              <span className="font-medium text-slate-900">
                {formatVND(invoice.serviceFee + invoice.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2.5">
              <span className="font-bold text-slate-900">Tổng thanh toán:</span>
              <span className="text-lg font-bold text-sky-800">
                {formatVND(invoice.totalWithShipping)}
              </span>
            </div>
          </div>
        </div>

        {/* Ghi chú khác nếu có */}
        {(invoice.orderNote || invoice.shippingNote) && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Thông tin khác</p>
            {invoice.orderNote && (
              <p className="mt-1">• Ghi chú đơn hàng: {invoice.orderNote}</p>
            )}
            {invoice.shippingNote && (
              <p className="mt-1">
                • Hướng dẫn giao hàng: {invoice.shippingNote}
              </p>
            )}
          </div>
        )}

        {/* Nút thao tác (ẩn khi in) */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 print:hidden sm:flex-row sm:items-center sm:justify-end">
          <Link
            href="/bid-history"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Hủy / Quay lại
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center rounded-lg bg-sky-800 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-900"
          >
            In hóa đơn (PDF)
          </button>
        </div>
      </div>
    </div>
  );
}