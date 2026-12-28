'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { checkoutCartSchema } from './schemas'; // đổi về './cart.schemas' nếu bạn giữ tên cũ
import type { CheckoutCartResult, CheckoutOrderOutcome } from './types';

type OrderCheckoutRow = {
  id: string;
  buyer_id: string;
  winning_price: number;
  order_status: string | null;
  payment_deadline: string | null;
  products: { title: string } | null;
};

export interface CheckoutCartPayload {
  orderIds: string[];
  paymentMethod: string;
  bankName?: string;
  cardNumber?: string;
  orderNote?: string;
  agreedTerms: boolean;
}

export async function checkoutSelectedOrdersAction(
  payload: CheckoutCartPayload
): Promise<CheckoutCartResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      message: 'Vui lòng đăng nhập để thanh toán.',
      outcomes: [],
    };
  }

  try {
    await checkoutCartSchema.validate(payload, { abortEarly: false });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Thông tin thanh toán không hợp lệ.';
    return { ok: false, message: msg, outcomes: [] };
  }

  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  const outcomes: CheckoutOrderOutcome[] = [];

  for (const orderId of payload.orderIds) {
    const { data: order, error: fetchError } = await supabase
      .from('orders')
      .select(
        'id, buyer_id, winning_price, order_status, payment_deadline, products ( title )'
      )
      .eq('id', orderId)
      .single<OrderCheckoutRow>();

    const productTitle = order?.products?.title ?? orderId.slice(0, 8);

    if (fetchError || !order || order.buyer_id !== user.id) {
      outcomes.push({
        orderId,
        productTitle,
        ok: false,
        message: 'Không tìm thấy đơn hàng hoặc bạn không có quyền thanh toán.',
      });
      continue;
    }

    const status = (order.order_status ?? '').toLowerCase();
    if (!['pending_payment', 'pending', 'awaiting_payment'].includes(status)) {
      outcomes.push({
        orderId,
        productTitle,
        ok: false,
        message: 'Đơn hàng này không ở trạng thái chờ thanh toán.',
      });
      continue;
    }

    if (
      order.payment_deadline &&
      nowMs > new Date(order.payment_deadline).getTime()
    ) {
      outcomes.push({
        orderId,
        productTitle,
        ok: false,
        message: 'Đơn hàng đã quá hạn thanh toán 24 giờ.',
      });
      continue;
    }

    const winningPrice = Number(order.winning_price);
    const serviceFee = Math.round(winningPrice * 0.1);
    const totalAmount = winningPrice + serviceFee;

    const { error: updateError } = await supabase
      .from('orders')
      .update({
        service_fee: serviceFee,
        total_amount: totalAmount,
        payment_method: payload.paymentMethod,
        order_note: payload.orderNote?.trim() || null,
        // Lưu ở trạng thái chờ Admin xác nhận đã thanh toán / chưa thanh toán
        order_status: 'pending_payment',
        updated_at: nowIso,
      } as never)
      .eq('id', orderId)
      .eq('buyer_id', user.id);

    if (updateError) {
      console.error('[orders] checkout updateError:', updateError);
      outcomes.push({
        orderId,
        productTitle,
        ok: false,
        message: `Không thể lưu thông tin đơn thanh toán (${updateError.message}).`,
      });
      continue;
    }

    outcomes.push({
      orderId,
      productTitle,
      ok: true,
      message: 'Đã tạo đơn thanh toán (chờ Admin xác nhận).',
    });
  }

  revalidatePath('/orders');
  revalidatePath('/profile');
  revalidatePath('/cart');
  revalidatePath('/bid-history');
  revalidatePath('/ctrl-7x9k2m/transactions');

  const successCount = outcomes.filter((o) => o.ok).length;
  const failCount = outcomes.length - successCount;

  if (successCount === 0) {
    return {
      ok: false,
      message: 'Tất cả đơn hàng đã chọn đều tạo đơn thanh toán thất bại.',
      outcomes,
    };
  }

  return {
    ok: true,
    message:
      failCount > 0
        ? `Đã tạo ${successCount} đơn thanh toán (chờ xác nhận), thất bại ${failCount} đơn.`
        : `Đã tạo ${successCount} đơn thanh toán thành công! Trạng thái: Chưa thanh toán (chờ Admin xác nhận).`,
    outcomes,
  };
}