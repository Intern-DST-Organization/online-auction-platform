'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { sendOrderEmailByEvent } from '@/features/orders/email';
import { shippingAddressSchema } from './schemas';
import type { ShippingMethod } from './types';

export interface SaveShippingPayload {
  orderIds: string[];
  provinceId: string;
  wardId: string;
  address: string;
  phone: string;
  deliveryNote?: string;
  shippingMethod: ShippingMethod;
}

export interface SaveShippingResult {
  ok: boolean;
  message: string;
}

export async function saveShippingAddressAction(
  payload: SaveShippingPayload
): Promise<SaveShippingResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: 'Vui lòng đăng nhập để tiếp tục.' };
  }

  try {
    await shippingAddressSchema.validate(payload, { abortEarly: false });
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : 'Thông tin giao hàng không hợp lệ.',
    };
  }

  const shippingFee = payload.shippingMethod === 'express' ? 150000 : 50000;
  const nowIso = new Date().toISOString();

  const query = supabase
    .from('orders')
    .update({
      shipping_province_id: payload.provinceId,
      shipping_ward_id: payload.wardId,
      shipping_address: payload.address.trim(),
      shipping_phone: payload.phone.trim(),
      shipping_note: payload.deliveryNote?.trim() || null,
      shipping_method: payload.shippingMethod,
      shipping_fee: shippingFee,
      updated_at: nowIso,
    } as never)
    .eq('buyer_id', user.id);

  if (payload.orderIds.length > 0) {
    const admin = createAdminClient();
    const { data: orderRows } = await admin
      .from('orders')
      .select('id, buyer_id, winning_price, service_fee')
      .eq('buyer_id', user.id)
      .in('id', payload.orderIds);

    const rows = (orderRows ?? []) as unknown as Array<{
      id: string;
      buyer_id: string;
      winning_price: number;
      service_fee: number | null;
    }>;

    if (rows.length === 0) {
      return {
        ok: false,
        message: 'Không tìm thấy đơn hàng hợp lệ để thanh toán.',
      };
    }

    for (const row of rows) {
      const winningPrice = Number(row.winning_price ?? 0);
      const serviceFee =
        row.service_fee !== null && row.service_fee !== undefined
          ? Number(row.service_fee)
          : Math.round(winningPrice * 0.1);
      const totalAmount = winningPrice + serviceFee + shippingFee;

      const { error: updateErr } = await admin
        .from('orders')
        .update({
          shipping_province_id: payload.provinceId,
          shipping_ward_id: payload.wardId,
          shipping_address: payload.address.trim(),
          shipping_phone: payload.phone.trim(),
          shipping_note: payload.deliveryNote?.trim() || null,
          shipping_method: payload.shippingMethod,
          shipping_fee: shippingFee,
          service_fee: serviceFee,
          total_amount: totalAmount,
          // Giả lập thanh toán ảo thành công ngay khi xác nhận đơn hàng
          order_status: 'completed',
          paid_at: nowIso,
          updated_at: nowIso,
        } as never)
        .eq('id', row.id)
        .eq('buyer_id', user.id);

      if (updateErr) {
        console.error('[shipping-address] virtual payment updateErr:', updateErr);
        return {
          ok: false,
          message: `Không thể hoàn tất thanh toán đơn hàng (${updateErr.message}).`,
        };
      }
    }

    await Promise.allSettled(
      payload.orderIds.map((orderId) =>
        sendOrderEmailByEvent(orderId, 'paid').catch((mailErr) => {
          console.error('[shipping-address] sendOrderEmailByEvent error:', mailErr);
        }),
      ),
    );
  } else {
    const { error } = await query;
    if (error) {
      return {
        ok: false,
        message: 'Không thể lưu địa chỉ giao hàng. Vui lòng thử lại.',
      };
    }
  }

  revalidatePath('/shipping-address');
  revalidatePath('/orders');
  revalidatePath('/bid-history');
  revalidatePath('/ctrl-7x9k2m/transactions');

  return {
    ok: true,
    message:
      payload.orderIds.length > 0
        ? 'Thanh toán thành công! Hóa đơn điện tử đã được gửi tới email của bạn.'
        : 'Đã lưu thông tin địa chỉ giao hàng.',
  };
}