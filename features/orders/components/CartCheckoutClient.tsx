'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { checkoutSelectedOrdersAction } from '../actions';
import type {
  CartOrderItem,
  CheckoutOrderOutcome,
  PaymentMethod,
} from '../types';

interface CartCheckoutClientProps {
  items: CartOrderItem[];
}

const BANKS = ['Vietcombank', 'Techcombank', 'BIDV', 'MB Bank'];

function formatVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

export function CartCheckoutClient({ items }: CartCheckoutClientProps) {
  const router = useRouter();
  // Mặc định chọn tất cả sản phẩm theo SRS
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    items.map((item) => item.orderId)
  );
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>(
    'cash_office'
  );
  const [bankName, setBankName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [outcomes, setOutcomes] = useState<CheckoutOrderOutcome[]>([]);
  const [isPending, startTransition] = useTransition();

  const allSelected =
    items.length > 0 && selectedIds.length === items.length;

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : items.map((i) => i.orderId));
    setErrors((prev) => ({ ...prev, orderIds: '' }));
  };

  const toggleItem = (orderId: string) => {
    setSelectedIds((prev) =>
      prev.includes(orderId)
        ? prev.filter((id) => id !== orderId)
        : [...prev, orderId]
    );
    setErrors((prev) => ({ ...prev, orderIds: '' }));
  };

  const summary = useMemo(() => {
    const chosen = items.filter((item) => selectedIds.includes(item.orderId));
    const subtotal = chosen.reduce((sum, i) => sum + i.winningPrice, 0);
    const serviceFee = chosen.reduce((sum, i) => sum + i.serviceFee, 0);
    const total = subtotal + serviceFee;
    return { count: chosen.length, subtotal, serviceFee, total };
  }, [items, selectedIds]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerMessage(null);
    setOutcomes([]);

    const nextErrors: Record<string, string> = {};

    if (selectedIds.length === 0) {
      nextErrors.orderIds = 'Không có sản phẩm nào để thanh toán';
    }
    if (!paymentMethod) {
      nextErrors.paymentMethod = 'Phải chọn hình thức thanh toán';
    }
    if (paymentMethod === 'bank_transfer') {
      if (!bankName.trim()) {
        nextErrors.bankName = 'Trường này không được để trống';
      }
      if (!cardNumber.trim()) {
        nextErrors.cardNumber = 'Trường này không được để trống';
      }
    }
    if (!agreedTerms) {
      nextErrors.agreedTerms = 'Bạn phải đồng ý với các điều khoản mua hàng';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    startTransition(async () => {
      const res = await checkoutSelectedOrdersAction({
        orderIds: selectedIds,
        paymentMethod,
        bankName,
        cardNumber,
        orderNote,
        agreedTerms,
      });

      setServerMessage(res.message);
      setOutcomes(res.outcomes);

      // Chuyển sang trang địa chỉ giao hàng với các đơn thanh toán thành công
      const okOrderIds = res.outcomes
        .filter((o: CheckoutOrderOutcome) => o.ok)
        .map((o: CheckoutOrderOutcome) => o.orderId);

      if (okOrderIds.length > 0) {
        router.push(
          `/shipping-address?orders=${encodeURIComponent(okOrderIds.join(','))}`
        );
      }
    });
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
        <p className="text-base font-semibold text-slate-900">
          Chưa có sản phẩm nào chờ thanh toán
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Các sản phẩm bạn đấu giá thắng sẽ hiển thị tại đây để thanh toán trong vòng 24 giờ.
        </p>
        <Link
          href="/bid-history"
          className="mt-5 inline-flex rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
        >
          Xem lịch sử đấu giá
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Cột trái */}
      <div className="space-y-5 lg:col-span-8">
        {/* Card danh sách sản phẩm đã trúng */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Sản phẩm đã trúng đấu giá
            </h2>
          </div>

          {/* Mobile card view */}
          <div className="divide-y divide-slate-100 md:hidden">
            {items.map((item, idx) => {
              const checked = selectedIds.includes(item.orderId);
              return (
                <div key={item.orderId} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.orderId)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                    />
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.productTitle}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500">
                        STT {String(idx + 1).padStart(2, '0')} • {item.productCode}
                      </p>
                      <p className="line-clamp-2 text-sm font-semibold text-slate-900">
                        {item.productTitle}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                    <div>
                      <p className="text-slate-500">Giá bán</p>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {formatVND(item.winningPrice)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Phí (10%)</p>
                      <p className="mt-0.5 font-semibold text-slate-700">
                        {formatVND(item.serviceFee)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-500">Thành tiền</p>
                      <p className="mt-0.5 font-bold text-sky-700">
                        {formatVND(item.totalAmount)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table view */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3 text-center">STT</th>
                  <th className="px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Chọn tất cả"
                      className="h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                    />
                  </th>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-3 py-3 text-center">SL</th>
                  <th className="px-3 py-3 text-right">Giá bán</th>
                  <th className="px-3 py-3 text-right">Phí (10%)</th>
                  <th className="px-4 py-3 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, idx) => {
                  const checked = selectedIds.includes(item.orderId);
                  return (
                    <tr key={item.orderId} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3.5 text-center text-xs font-medium text-slate-500">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(item.orderId)}
                          className="h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                            {item.thumbnailUrl ? (
                              <img
                                src={item.thumbnailUrl}
                                alt={item.productTitle}
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              {item.productTitle}
                            </p>
                            <p className="text-xs text-slate-500">
                              Mã lô: {item.productCode}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-center text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-800">
                        {formatVND(item.winningPrice)}
                      </td>
                      <td className="px-3 py-3.5 text-right text-slate-600">
                        {formatVND(item.serviceFee)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-sky-700">
                        {formatVND(item.totalAmount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {errors.orderIds && (
            <p className="border-t border-rose-100 bg-rose-50 px-5 py-2.5 text-sm font-medium text-rose-600">
              {errors.orderIds}
            </p>
          )}
        </section>

        {/* Ghi chú đơn hàng */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <label
            htmlFor="order-note"
            className="block text-base font-semibold text-slate-900"
          >
            Ghi chú đơn hàng
          </label>
          <textarea
            id="order-note"
            rows={3}
            value={orderNote}
            onChange={(e) => setOrderNote(e.target.value)}
            placeholder="Ghi chú đơn hàng cho người bán hoặc ban tổ chức"
            className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
          />
        </section>

        {/* Phương thức thanh toán */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Phương thức thanh toán
          </h2>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
            <input
              type="radio"
              name="paymentMethod"
              value="cash_office"
              checked={paymentMethod === 'cash_office'}
              onChange={() => {
                setPaymentMethod('cash_office');
                setErrors((prev) => ({
                  ...prev,
                  paymentMethod: '',
                  bankName: '',
                  cardNumber: '',
                }));
              }}
              className="mt-1 h-4 w-4 text-sky-700"
            />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Nộp tiền mặt tại văn phòng
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Miễn phí dịch vụ thu hộ. Thanh toán trong vòng 24 giờ kể từ khi chốt phiên.
              </p>
            </div>
          </label>

          <div className="rounded-xl border border-slate-200 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="radio"
                name="paymentMethod"
                value="bank_transfer"
                checked={paymentMethod === 'bank_transfer'}
                onChange={() => {
                  setPaymentMethod('bank_transfer');
                  setErrors((prev) => ({ ...prev, paymentMethod: '' }));
                }}
                className="mt-1 h-4 w-4 text-sky-700"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Thanh toán qua ngân hàng
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Chọn ngân hàng liên kết và nhập mã số thẻ.
                </p>
              </div>
            </label>

            {/* Ngân hàng & Mã số thẻ (disable khi chọn tiền mặt) */}
            <div className="mt-4 space-y-3 pl-7">
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-600">
                  Ngân hàng
                </p>
                <div className="flex flex-wrap gap-2">
                  {BANKS.map((bank) => (
                    <label
                      key={bank}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                        paymentMethod !== 'bank_transfer'
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                          : bankName === bank
                            ? 'border-sky-600 bg-sky-50 text-sky-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="bankName"
                        value={bank}
                        disabled={paymentMethod !== 'bank_transfer'}
                        checked={bankName === bank}
                        onChange={() => {
                          setBankName(bank);
                          setErrors((prev) => ({ ...prev, bankName: '' }));
                        }}
                        className="sr-only"
                      />
                      {bank}
                    </label>
                  ))}
                </div>
                {errors.bankName && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {errors.bankName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="card-number"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Mã số thẻ
                </label>
                <input
                  id="card-number"
                  type="text"
                  disabled={paymentMethod !== 'bank_transfer'}
                  value={cardNumber}
                  onChange={(e) => {
                    setCardNumber(e.target.value);
                    setErrors((prev) => ({ ...prev, cardNumber: '' }));
                  }}
                  placeholder="Nhập mã số thẻ ngân hàng"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                />
                {errors.cardNumber && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {errors.cardNumber}
                  </p>
                )}
              </div>
            </div>
          </div>

          {errors.paymentMethod && (
            <p className="text-xs font-medium text-rose-600">
              {errors.paymentMethod}
            </p>
          )}
        </section>

        {/* Điều khoản */}
        <div>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => {
                setAgreedTerms(e.target.checked);
                setErrors((prev) => ({ ...prev, agreedTerms: '' }));
              }}
              className="h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
            />
            <span>
              Tôi đồng ý với các{' '}
              <Link
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-sky-700 underline hover:text-sky-800"
              >
                Điều khoản
              </Link>{' '}
              mua hàng.
            </span>
          </label>
          {errors.agreedTerms && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.agreedTerms}
            </p>
          )}
        </div>
      </div>

      {/* Cột phải: Tổng quan đơn hàng */}
      <aside className="lg:col-span-4">
        <div className="sticky top-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Tổng quan đơn hàng
          </h2>

          <div className="space-y-2.5 border-b border-slate-100 pb-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">
                Tổng tiền hàng ({summary.count} sản phẩm)
              </span>
              <span className="font-medium text-slate-900">
                {formatVND(summary.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Phí dịch vụ (10%)</span>
              <span className="font-medium text-slate-900">
                {formatVND(summary.serviceFee)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900">
              Tổng Tiền
            </span>
            <span className="text-xl font-bold text-sky-700">
              {formatVND(summary.total)}
            </span>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-sky-700 py-3 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isPending ? 'Đang xử lý...' : 'Thanh toán'}
          </button>

          {serverMessage && (
            <p className="rounded-lg bg-slate-50 p-3 text-xs font-medium text-slate-700">
              {serverMessage}
            </p>
          )}

          {outcomes.length > 0 && (
            <ul className="space-y-1.5 text-xs">
              {outcomes.map((o) => (
                <li
                  key={o.orderId}
                  className={o.ok ? 'text-emerald-700' : 'text-rose-600'}
                >
                  • {o.productTitle}: {o.message}
                </li>
              ))}
            </ul>
          )}

          <p className="text-center text-xs text-slate-400">
            Mỗi sản phẩm thắng được xử lý thành 1 đơn hàng độc lập.
          </p>
        </div>
      </aside>
    </form>
  );
}