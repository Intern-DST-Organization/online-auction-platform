'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { saveShippingAddressAction } from '../actions';
import { shippingAddressSchema } from '../schemas';
import type { ShippingMethod, ShippingPageData } from '../types';

interface ShippingAddressClientProps {
  data: ShippingPageData;
  orderIds: string[];
}

export function ShippingAddressClient({
  data,
  orderIds,
}: ShippingAddressClientProps) {
  const router = useRouter();
  const [provinceId, setProvinceId] = useState('');
  const [wardId, setWardId] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(data.profile.phone);
  const [deliveryNote, setDeliveryNote] = useState('');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // ComboBox phụ thuộc 2 cấp: Tỉnh/Thành -> Phường/Xã
  const filteredWards = useMemo(() => {
    if (!provinceId) return [];
    return data.wards.filter((w) => w.provinceId === provinceId);
  }, [data.wards, provinceId]);

  const handleProvinceChange = (nextProvinceId: string) => {
    setProvinceId(nextProvinceId);
    setWardId(''); // Đổi Tỉnh/Thành thì bắt buộc reset Phường/Xã
    setErrors((prev) => ({ ...prev, provinceId: '', wardId: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setErrors({});

    try {
      await shippingAddressSchema.validate(
        { provinceId, wardId, address, phone, deliveryNote, shippingMethod },
        { abortEarly: false }
      );
    } catch (err) {
      const nextErrors: Record<string, string> = {};
      if (err && typeof err === 'object' && 'inner' in err) {
        const inner = (err as { inner: { path?: string; message: string }[] }).inner;
        for (const item of inner) {
          if (item.path && !nextErrors[item.path]) {
            nextErrors[item.path] = item.message;
          }
        }
      }
      setErrors(nextErrors);
      return;
    }

    startTransition(async () => {
      const res = await saveShippingAddressAction({
        orderIds,
        provinceId,
        wardId,
        address,
        phone,
        deliveryNote,
        shippingMethod,
      });

      if (!res.ok) {
        setServerError(res.message);
        return;
      }

      // Chuyển sang bước 3: Tình trạng đơn hàng
      // Chuyển sang bước 3: Hóa đơn (invoice)
      if (orderIds.length > 0) {
        router.push(`/invoice?orders=${encodeURIComponent(orderIds.join(','))}`);
      } else {
        router.push('/bid-history');
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Stepper 3 bước theo prototype */}
      <div className="flex items-center justify-center gap-4 text-xs font-medium">
        <div className="flex flex-col items-center gap-1.5 text-sky-700">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-700 text-white">
            ✓
          </div>
          <span>Giỏ hàng &amp; Thanh toán</span>
        </div>
        <div className="h-0.5 w-16 bg-sky-700 sm:w-28" />
        <div className="flex flex-col items-center gap-1.5 text-sky-700">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500 text-white ring-4 ring-sky-100">
            2
          </div>
          <span className="font-semibold">Địa chỉ &amp; Giao hàng</span>
        </div>
        <div className="h-0.5 w-16 bg-slate-200 sm:w-28" />
        <div className="flex flex-col items-center gap-1.5 text-slate-400">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-600">
            3
          </div>
          <span>Tình trạng đơn hàng</span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        {/* 1. Địa chỉ nhận hàng */}
        <section className="space-y-4">
          <h1 className="text-lg font-bold text-slate-900">
            1. Địa chỉ nhận hàng
          </h1>

          {/* Họ tên & Tên đăng nhập (Disabled) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Họ tên
              </label>
              <input
                type="text"
                disabled
                value={data.profile.fullName}
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Tên đăng nhập
              </label>
              <input
                type="text"
                disabled
                value={data.profile.username}
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-600"
              />
            </div>
          </div>

          {/* Quốc gia & Email (Disabled) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Quốc gia
              </label>
              <input
                type="text"
                disabled
                value={data.profile.country}
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Email (từ tài khoản)
              </label>
              <input
                type="email"
                disabled
                value={data.profile.email}
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-600"
              />
            </div>
          </div>

          {/* ComboBox phụ thuộc 2 cấp: Tỉnh/Thành -> Phường/Xã (bỏ Quận/Huyện) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="shipping-province"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Tỉnh / Thành phố
              </label>
              <select
                id="shipping-province"
                value={provinceId}
                onChange={(e) => handleProvinceChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              >
                <option value="">-- Chọn Tỉnh / Thành phố --</option>
                {data.provinces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {errors.provinceId && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.provinceId}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="shipping-ward"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Phường / Xã
              </label>
              <select
                id="shipping-ward"
                value={wardId}
                disabled={!provinceId}
                onChange={(e) => {
                  setWardId(e.target.value);
                  setErrors((prev) => ({ ...prev, wardId: '' }));
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">-- Chọn Phường / Xã --</option>
                {filteredWards.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              {errors.wardId && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.wardId}
                </p>
              )}
            </div>
          </div>

          {/* Địa chỉ & Di động */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="shipping-address"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Địa chỉ cụ thể (Số nhà, tên đường...)
              </label>
              <input
                id="shipping-address"
                type="text"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setErrors((prev) => ({ ...prev, address: '' }));
                }}
                placeholder="123 Nguyễn Huệ"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
              {errors.address && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.address}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="shipping-phone"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Di động
              </label>
              <input
                id="shipping-phone"
                type="text"
                maxLength={15}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setErrors((prev) => ({ ...prev, phone: '' }));
                }}
                placeholder="0901234567 hoặc +84901234567"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.phone}
                </p>
              )}
            </div>
          </div>

          {/* Hướng dẫn giao hàng */}
          <div>
            <label
              htmlFor="delivery-note"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Hướng dẫn giao hàng cụ thể cho shipper
            </label>
            <textarea
              id="delivery-note"
              rows={3}
              maxLength={255}
              value={deliveryNote}
              onChange={(e) => {
                setDeliveryNote(e.target.value);
                setErrors((prev) => ({ ...prev, deliveryNote: '' }));
              }}
              placeholder="Ví dụ: Gọi trước khi giao 15 phút, giao giờ hành chính..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            {errors.deliveryNote && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.deliveryNote}
              </p>
            )}
          </div>
        </section>

        {/* 2. Hình thức giao hàng (Đã bỏ phần chọn ngân hàng chuyển khoản) */}
        <section className="space-y-3 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-bold text-slate-900">2. Hình thức giao hàng</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                shippingMethod === 'standard'
                  ? 'border-sky-700 bg-sky-50/40'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name="shippingMethod"
                value="standard"
                checked={shippingMethod === 'standard'}
                onChange={() => setShippingMethod('standard')}
                className="mt-1 h-4 w-4 text-sky-700"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Giao hàng tiêu chuẩn
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Thời gian: 3-5 ngày làm việc
                </p>
                <p className="mt-1.5 text-sm font-bold text-sky-700">50.000 đ</p>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                shippingMethod === 'express'
                  ? 'border-sky-700 bg-sky-50/40'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name="shippingMethod"
                value="express"
                checked={shippingMethod === 'express'}
                onChange={() => setShippingMethod('express')}
                className="mt-1 h-4 w-4 text-sky-700"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Giao hàng hỏa tốc
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Thời gian: Trong vòng 24h
                </p>
                <p className="mt-1.5 text-sm font-bold text-sky-700">150.000 đ</p>
              </div>
            </label>
          </div>
        </section>

        {serverError && (
          <p className="rounded-lg bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-600">
            {serverError}
          </p>
        )}

        {/* Footer actions */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/orders"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ← Quay lại
          </Link>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center justify-center rounded-lg bg-sky-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isPending ? 'Đang lưu...' : 'Tiếp theo →'}
          </button>
        </div>
      </form>
    </div>
  );
}