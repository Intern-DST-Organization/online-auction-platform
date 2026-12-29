'use client';

import Link from 'next/link';
import { Button, Steps, Tag } from 'antd';
import { formatDateTimeVN, formatVND } from '@/lib/format';
import type { OrderInvoiceDetail } from '../types';

interface OrderInvoiceClientProps {
  invoice: OrderInvoiceDetail;
}

const STATUS_BANNER: Record<
  string,
  { title: string; subtitle: string; bg: string; border: string; text: string; tagColor: string; tagLabel: string }
> = {
  completed: {
    title: 'Thanh toán thành công!',
    subtitle: 'Đơn hàng đã được xác nhận và đang chuẩn bị giao tới bạn.',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-900',
    tagColor: 'green',
    tagLabel: 'Đã thanh toán',
  },
  paid: {
    title: 'Thanh toán thành công!',
    subtitle: 'Đơn hàng đã được xác nhận và đang chuẩn bị giao tới bạn.',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-900',
    tagColor: 'green',
    tagLabel: 'Đã thanh toán',
  },
  expired: {
    title: 'Đơn hàng đã quá hạn thanh toán',
    subtitle: 'Đơn hàng không còn hiệu lực do quá thời hạn thanh toán.',
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-900',
    tagColor: 'red',
    tagLabel: 'Quá hạn',
  },
  failed: {
    title: 'Đơn hàng thất bại',
    subtitle: 'Giao dịch không thành công. Vui lòng liên hệ hỗ trợ nếu cần.',
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-900',
    tagColor: 'red',
    tagLabel: 'Thất bại',
  },
};

export function OrderInvoiceClient({ invoice }: OrderInvoiceClientProps) {
  const statusKey = invoice.orderStatus.toLowerCase();
  const banner = STATUS_BANNER[statusKey] ?? {
    title: `Đơn hàng #${invoice.orderCode} đã được đặt thành công!`,
    subtitle: invoice.paymentDeadline
      ? `Vui lòng hoàn tất thanh toán trước ${formatDateTimeVN(invoice.paymentDeadline)} để giữ đơn hàng đấu giá.`
      : 'Vui lòng hoàn tất thanh toán theo hướng dẫn bên dưới để giữ đơn hàng đấu giá.',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-900',
    tagColor: 'gold',
    tagLabel: 'Chờ thanh toán',
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-4">
      {/* Stepper 3 bước (ẩn khi in PDF) */}
      <div className="rounded-2xl border border-[#bec8d2]/70 bg-white p-4 shadow-xs sm:p-6 print:hidden">
        <Steps
          current={2}
          items={[
            { title: 'Giỏ hàng & Thanh toán' },
            { title: 'Địa chỉ & Giao hàng' },
            { title: 'Tình trạng đơn hàng' },
          ]}
        />
      </div>

      {/* Khung Hóa đơn điện tử */}
      <div className="space-y-6 rounded-2xl border border-[#bec8d2]/70 bg-white p-6 shadow-sm sm:p-8 print:border-none print:p-0 print:shadow-none">
        {/* Banner trạng thái */}
        <div className={`rounded-xl border p-4 ${banner.bg} ${banner.border}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`text-sm font-bold ${banner.text}`}>{banner.title}</p>
            <Tag color={banner.tagColor}>{banner.tagLabel}</Tag>
          </div>
          <p className={`mt-1 text-xs ${banner.text}`}>{banner.subtitle}</p>
        </div>

        {/* Header Hóa đơn */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#e2e8f0] pb-5 sm:flex-row sm:items-start">
          <div>
            <h1 className="text-2xl font-bold text-[#006591]">AuctionHub Inc.</h1>
            <p className="mt-1 text-xs text-[#6e7881]">
              Mã số thuế: 0109876543
            </p>
            <p className="text-xs text-[#6e7881]">
              Hotline: 1900 1234 · Email: support@auctionhub.vn
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-base font-bold uppercase tracking-wide text-[#1a1c1c]">
              HÓA ĐƠN ĐIỆN TỬ
            </p>
            <p className="text-xs font-medium text-[#3e4850]">
              PHIẾU XÁC NHẬN ĐẤU GIÁ
            </p>
            <p className="mt-1 text-xs text-[#6e7881] tabular-nums">
              Ngày lập: {formatDateTimeVN(invoice.createdAt)}
            </p>
          </div>
        </div>

        {/* Thông tin người mua & nhà tổ chức */}
        <div className="grid grid-cols-1 gap-6 rounded-xl bg-[#f9f9f9] p-5 sm:grid-cols-2">
          <div className="space-y-1.5 text-sm">
            <h2 className="font-bold text-[#1a1c1c]">Thông tin người mua</h2>
            <p className="text-[#3e4850]">
              <span className="font-medium text-[#1a1c1c]">Họ tên:</span>{' '}
              {invoice.buyerName}
            </p>
            <p className="text-[#3e4850]">
              <span className="font-medium text-[#1a1c1c]">Điện thoại:</span>{' '}
              {invoice.buyerPhone}
            </p>
            <p className="text-[#3e4850]">
              <span className="font-medium text-[#1a1c1c]">Email:</span>{' '}
              {invoice.buyerEmail}
            </p>
            <p className="text-[#3e4850]">
              <span className="font-medium text-[#1a1c1c]">Địa chỉ:</span>{' '}
              {invoice.buyerAddress}
            </p>
          </div>

          <div className="space-y-1.5 text-sm">
            <h2 className="font-bold text-[#1a1c1c]">Thông tin giao dịch</h2>
            <p className="text-[#3e4850]">
              <span className="font-medium text-[#1a1c1c]">Đơn vị tổ chức:</span>{' '}
              Công ty Cổ phần AuctionHub
            </p>
            <p className="text-[#3e4850]">
              <span className="font-medium text-[#1a1c1c]">Người bán:</span>{' '}
              {invoice.sellerName}
            </p>
            <p className="text-[#3e4850]">
              <span className="font-medium text-[#1a1c1c]">Mã đơn hàng:</span>{' '}
              <span className="font-semibold text-[#006591] tabular-nums">
                {invoice.orderCode}
              </span>
            </p>
            <p className="text-[#3e4850]">
              <span className="font-medium text-[#1a1c1c]">Thanh toán:</span>{' '}
              {invoice.paymentMethodLabel}
            </p>
          </div>
        </div>

        {/* 3 thẻ tóm tắt */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#e2e8f0] p-4">
            <p className="text-xs text-[#6e7881]">Mã đơn hàng</p>
            <p className="mt-1 text-base font-bold text-[#1a1c1c] tabular-nums">
              {invoice.orderCode}
            </p>
          </div>
          <div className="rounded-xl border border-[#e2e8f0] p-4">
            <p className="text-xs text-[#6e7881]">Hình thức thanh toán</p>
            <p className="mt-1 text-sm font-semibold text-[#1a1c1c]">
              {invoice.paymentMethodLabel}
            </p>
          </div>
          <div className="rounded-xl border border-[#e2e8f0] p-4">
            <p className="text-xs text-[#6e7881]">Hình thức giao hàng</p>
            <p className="mt-1 text-sm font-semibold text-[#1a1c1c]">
              {invoice.shippingMethodLabel}
            </p>
          </div>
        </div>

        {/* Bảng chi tiết tiền (mỗi đơn 1 SP duy nhất BR-CHK-01) */}
        <div className="overflow-x-auto rounded-xl border border-[#e2e8f0]">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-[#f3f3f4] text-xs font-semibold uppercase text-[#3e4850]">
              <tr>
                <th className="px-4 py-3">STT</th>
                <th className="px-4 py-3">Nội dung</th>
                <th className="px-4 py-3 text-center">SL</th>
                <th className="px-4 py-3 text-right">Đơn giá</th>
                <th className="px-4 py-3 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              <tr>
                <td className="px-4 py-3 tabular-nums">1</td>
                <td className="px-4 py-3 font-medium text-[#1a1c1c]">
                  {invoice.productTitle}
                </td>
                <td className="px-4 py-3 text-center tabular-nums">1</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatVND(invoice.winningPrice)}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">
                  {formatVND(invoice.winningPrice)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 tabular-nums">2</td>
                <td className="px-4 py-3 text-[#3e4850]">
                  Phí dịch vụ sàn đấu giá
                </td>
                <td className="px-4 py-3 text-center tabular-nums">1</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatVND(invoice.serviceFee)}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">
                  {formatVND(invoice.serviceFee)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 tabular-nums">3</td>
                <td className="px-4 py-3 text-[#3e4850]">
                  Phí vận chuyển ({invoice.shippingMethodLabel})
                </td>
                <td className="px-4 py-3 text-center tabular-nums">1</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatVND(invoice.shippingFee)}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">
                  {formatVND(invoice.shippingFee)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Tổng hợp thanh toán & Thông tin chuyển khoản */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#89ceff] bg-[#f0f9ff] p-4 text-sm">
            <h3 className="font-bold text-[#003751]">Thông tin chuyển khoản</h3>
            <div className="mt-2 space-y-1 text-xs text-[#004c6e]">
              <p>
                <span className="font-medium">Tên tài khoản:</span> CÔNG TY CP AUCTIONHUB
              </p>
              <p className="tabular-nums">
                <span className="font-medium">Số tài khoản:</span> 19038291828011
              </p>
              <p>
                <span className="font-medium">Ngân hàng:</span> Techcombank - CN Sài Gòn
              </p>
              <p className="pt-1">
                <span className="font-medium">Nội dung CK:</span>{' '}
                <span className="rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-800 tabular-nums">
                  {invoice.orderCode.replace('-', '')}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center rounded-xl bg-[#f3f3f4] p-5 text-sm">
            <div className="flex items-center justify-between text-[#3e4850]">
              <span>Tổng giá trị vật phẩm:</span>
              <span className="font-medium tabular-nums">
                {formatVND(invoice.winningPrice)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[#3e4850]">
              <span>Phí dịch vụ &amp; vận chuyển:</span>
              <span className="font-medium tabular-nums">
                {formatVND(invoice.serviceFee + invoice.shippingFee)}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#bec8d2] pt-3">
              <span className="font-bold text-[#1a1c1c]">Tổng thanh toán:</span>
              <span className="text-xl font-bold text-[#006591] tabular-nums">
                {formatVND(invoice.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* Nút điều hướng & In PDF (ẩn khi in) */}
        <div className="flex flex-col-reverse items-center justify-end gap-3 border-t border-[#e2e8f0] pt-4 sm:flex-row print:hidden">
          <Link href="/" className="w-full sm:w-auto">
            <Button size="large" className="w-full sm:w-auto">
              ← Quay lại trang chủ
            </Button>
          </Link>
          <Button
            type="primary"
            size="large"
            onClick={handlePrint}
            className="w-full sm:w-auto !rounded-xl !bg-[#006591] !font-semibold hover:!bg-[#004c6e]"
          >
            In hóa đơn (PDF)
          </Button>
        </div>
      </div>
    </div>
  );
}
