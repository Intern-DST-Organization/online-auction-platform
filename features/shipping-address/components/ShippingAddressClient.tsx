'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { Button, Input, Select, Steps } from 'antd';
import { toast } from 'react-toastify';
import { formatVND } from '@/lib/format';
import type { PaymentGatewayItem } from '@/features/payments/types';
import { saveShippingAddressAction } from '../actions';
import { shippingAddressSchema } from '../schemas';
import type { ShippingMethod, ShippingPageData } from '../types';

interface ShippingAddressClientProps {
  data: ShippingPageData;
  orderIds: string[];
  gateways?: PaymentGatewayItem[];
}

const SHIPPING_OPTIONS: Array<{
  id: ShippingMethod;
  title: string;
  desc: string;
  fee: number;
}> = [
  {
    id: 'standard',
    title: 'Giao hàng tiêu chuẩn',
    desc: 'Thời gian: 3-5 ngày làm việc',
    fee: 50000,
  },
  {
    id: 'express',
    title: 'Giao hàng hỏa tốc',
    desc: 'Thời gian: Trong vòng 24h',
    fee: 150000,
  },
];

export function ShippingAddressClient({
  data,
  orderIds,
  gateways = [],
}: ShippingAddressClientProps) {
  const router = useRouter();
  const [provinceId, setProvinceId] = useState('');
  const [wardId, setWardId] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(data.profile.phone);
  const [deliveryNote, setDeliveryNote] = useState('');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [selectedGatewayCode, setSelectedGatewayCode] = useState<string>(
    gateways[0]?.code ?? 'cash_office',
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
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
    setErrors({});

    try {
      await shippingAddressSchema.validate(
        { provinceId, wardId, address, phone, deliveryNote, shippingMethod },
        { abortEarly: false },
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
      toast.error('Vui lòng kiểm tra lại thông tin giao hàng.');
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
        toast.error(res.message);
        return;
      }

      toast.success(res.message);
      // Chuyển sang bước 3: Tình trạng đơn hàng / Hóa đơn điện tử
      if (orderIds.length === 1) {
        router.push(`/orders/${orderIds[0]}`);
      } else {
        router.push('/bid-history');
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Stepper 3 bước */}
      <div className="rounded-2xl border border-[#bec8d2]/70 bg-white p-4 shadow-xs sm:p-6">
        <Steps
          current={1}
          items={[
            { title: 'Giỏ hàng & Thanh toán' },
            { title: 'Địa chỉ & Giao hàng' },
            { title: 'Tình trạng đơn hàng' },
          ]}
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-[#bec8d2]/70 bg-white p-6 shadow-sm sm:p-8"
        noValidate
      >
        {/* 1. Địa chỉ nhận hàng */}
        <section className="space-y-4">
          <h1 className="text-lg font-bold text-[#1a1c1c]">
            1. Địa chỉ nhận hàng
          </h1>

          {/* Họ tên & Tên đăng nhập (Disabled) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
                Họ tên
              </label>
              <Input size="large" disabled value={data.profile.fullName} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
                Tên đăng nhập
              </label>
              <Input size="large" disabled value={data.profile.username} />
            </div>
          </div>

          {/* Quốc gia & Email (Disabled) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
                Quốc gia
              </label>
              <Input size="large" disabled value={data.profile.country} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
                Email (từ tài khoản)
              </label>
              <Input size="large" disabled value={data.profile.email} />
            </div>
          </div>

          {/* Tỉnh/Thành phố & Phường/Xã */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
                Tỉnh / Thành phố*
              </label>
              <Select
                size="large"
                className="w-full"
                placeholder="-- Chọn Tỉnh / Thành phố --"
                value={provinceId || undefined}
                status={errors.provinceId ? 'error' : undefined}
                onChange={(val) => handleProvinceChange(val ?? '')}
                options={data.provinces.map((p) => ({
                  label: p.name,
                  value: p.id,
                }))}
                showSearch
                optionFilterProp="label"
              />
              {errors.provinceId && (
                <p className="mt-1 text-xs text-[#ba1a1a]">{errors.provinceId}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
                Phường / Xã*
              </label>
              <Select
                size="large"
                className="w-full"
                placeholder="-- Chọn Phường / Xã --"
                disabled={!provinceId}
                value={wardId || undefined}
                status={errors.wardId ? 'error' : undefined}
                onChange={(val) => {
                  setWardId(val ?? '');
                  setErrors((prev) => ({ ...prev, wardId: '' }));
                }}
                options={filteredWards.map((w) => ({
                  label: w.name,
                  value: w.id,
                }))}
                showSearch
                optionFilterProp="label"
              />
              {errors.wardId && (
                <p className="mt-1 text-xs text-[#ba1a1a]">{errors.wardId}</p>
              )}
            </div>
          </div>

          {/* Địa chỉ cụ thể & Di động */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
                Địa chỉ cụ thể (Số nhà, tên đường...)*
              </label>
              <Input
                size="large"
                placeholder="123 Nguyễn Huệ"
                value={address}
                status={errors.address ? 'error' : undefined}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setErrors((prev) => ({ ...prev, address: '' }));
                }}
              />
              {errors.address && (
                <p className="mt-1 text-xs text-[#ba1a1a]">{errors.address}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
                Số điện thoại di động*
              </label>
              <Input
                size="large"
                placeholder="0901234567"
                value={phone}
                status={errors.phone ? 'error' : undefined}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setErrors((prev) => ({ ...prev, phone: '' }));
                }}
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-[#ba1a1a]">{errors.phone}</p>
              )}
            </div>
          </div>

          {/* Hướng dẫn giao hàng */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
              Hướng dẫn giao hàng cụ thể cho shipper
            </label>
            <Input.TextArea
              rows={3}
              placeholder="Ví dụ: Gọi trước khi giao 15 phút, giao giờ hành chính..."
              value={deliveryNote}
              status={errors.deliveryNote ? 'error' : undefined}
              onChange={(e) => {
                setDeliveryNote(e.target.value);
                setErrors((prev) => ({ ...prev, deliveryNote: '' }));
              }}
            />
            {errors.deliveryNote && (
              <p className="mt-1 text-xs text-[#ba1a1a]">{errors.deliveryNote}</p>
            )}
          </div>
        </section>

        <hr className="border-[#e2e8f0]" />

        {/* 2. Hình thức giao hàng & Phương thức thanh toán */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[#1a1c1c]">
            2. Hình thức giao hàng &amp; Phương thức thanh toán
          </h2>

          <div>
            <p className="mb-2 text-sm font-medium text-[#3e4850]">
              Chọn hình thức giao hàng
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SHIPPING_OPTIONS.map((opt) => {
                const selected = shippingMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setShippingMethod(opt.id)}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-[#006591] bg-[#f0f7ff]'
                        : 'border-[#bec8d2] bg-[#f9f9f9] hover:border-[#006591]/60'
                    }`}
                  >
                    <div className="font-semibold text-[#1a1c1c]">{opt.title}</div>
                    <div className="mt-1 text-xs text-[#6e7881]">{opt.desc}</div>
                    <div className="mt-2 text-sm font-bold text-[#006591] tabular-nums">
                      {formatVND(opt.fee)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-[#3e4850]">
              Chọn phương thức / cổng thanh toán
            </p>
            {gateways.length === 0 ? (
              <div className="rounded-xl border border-[#006591] bg-[#f0f7ff] p-4 text-sm text-[#1a1c1c]">
                Thanh toán trực tiếp tại quầy (mặc định)
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {gateways.map((gw) => {
                  const selected = selectedGatewayCode === gw.code;
                  return (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => setSelectedGatewayCode(gw.code)}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        selected
                          ? 'border-[#006591] bg-[#f0f7ff]'
                          : 'border-[#bec8d2] bg-[#f9f9f9] hover:border-[#006591]/60'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1a1c1c]">
                          {gw.name}
                        </span>
                        {gw.environment === 'sandbox' && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Sandbox
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#6e7881]">
                        {gw.subtitle || gw.code}
                      </div>
                      {gw.description && (
                        <p className="mt-1.5 text-xs text-[#3e4850] line-clamp-2">
                          {gw.description}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Nút điều hướng */}
        <div className="sticky bottom-0 flex flex-col-reverse items-center justify-between gap-3 border-t border-[#e2e8f0] bg-white py-3 pt-4 sm:flex-row">
          <Link href="/orders" className="w-full sm:w-auto">
            <Button size="large" className="w-full sm:w-auto">
              ← Quay lại
            </Button>
          </Link>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            loading={isPending}
            className="w-full sm:w-auto !rounded-xl !bg-[#006591] !font-semibold hover:!bg-[#004c6e]"
          >
            {isPending ? 'Đang xử lý...' : 'Tiếp theo / Xác nhận đặt hàng →'}
          </Button>
        </div>
      </form>
    </div>
  );
}
