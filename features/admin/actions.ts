'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { sendOrderEmailByEvent } from '@/features/orders/email';

export type AdminOrderPaymentTarget = 'paid' | 'pending_payment';

export interface UpdateOrderPaymentStatusResult {
  ok: boolean;
  message: string;
  orderStatus?: 'completed' | 'pending_payment';
}

export async function updateOrderPaymentStatusAction(
  orderId: string,
  target: AdminOrderPaymentTarget,
): Promise<UpdateOrderPaymentStatusResult> {
  if (!orderId || typeof orderId !== 'string') {
    return { ok: false, message: 'Mã đơn hàng không hợp lệ.' };
  }

  if (target !== 'paid' && target !== 'pending_payment') {
    return { ok: false, message: 'Trạng thái thanh toán không hợp lệ.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: 'Vui lòng đăng nhập bằng tài khoản quản trị.' };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: string }>();

  if (profileError || profile?.role !== 'admin') {
    return {
      ok: false,
      message: 'Bạn không có quyền cập nhật tình trạng đơn hàng.',
    };
  }

  const nowIso = new Date().toISOString();
  const nextDbStatus = target === 'paid' ? 'completed' : 'pending_payment';

  const { error: updateError } = await supabase
    .from('orders')
    .update({
      order_status: nextDbStatus,
      paid_at: target === 'paid' ? nowIso : null,
      updated_at: nowIso,
    } as never)
    .eq('id', orderId);

  if (updateError) {
    return {
      ok: false,
      message: `Không thể cập nhật trạng thái đơn hàng: ${updateError.message}`,
    };
  }

  if (target === 'paid') {
    await sendOrderEmailByEvent(orderId, 'paid').catch((mailErr) => {
      console.error('[admin] sendOrderEmailByEvent paid error:', mailErr);
    });
  }

  revalidatePath('/ctrl-7x9k2m/transactions');
  revalidatePath('/profile');
  revalidatePath('/orders');
  revalidatePath(`/orders/${orderId}`);

  return {
    ok: true,
    message:
      target === 'paid'
        ? 'Đã cập nhật đơn hàng sang trạng thái Đã thanh toán.'
        : 'Đã cập nhật đơn hàng sang trạng thái Chưa thanh toán.',
    orderStatus: nextDbStatus,
  };
}
