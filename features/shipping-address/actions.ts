'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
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

  let query = supabase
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
    query = query.in('id', payload.orderIds);
  }

  const { error } = await query;

  if (error) {
    return {
      ok: false,
      message: 'Không thể lưu địa chỉ giao hàng. Vui lòng thử lại.',
    };
  }

 revalidatePath('/shipping-address');
  revalidatePath('/bid-history');

  return {
    ok: true,
    message: 'Đã lưu thông tin địa chỉ giao hàng.',
  };
}