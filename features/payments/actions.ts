'use server';

import { revalidatePath } from 'next/cache';
import * as yup from 'yup';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from '@/types/common';
import { paymentGatewaySchema, type PaymentGatewayInput } from './schemas';

async function requireAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { supabase, isAdmin: false };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: string }>();

  return { supabase, isAdmin: profile?.role === 'admin' };
}

export async function togglePaymentGatewayAction(
  id: string,
  nextEnabled: boolean,
): Promise<ActionResult> {
  const { supabase, isAdmin } = await requireAdminUser();
  if (!isAdmin) {
    return { success: false, error: 'Bạn không có quyền thực hiện thao tác này.' };
  }

  const nextStatus = nextEnabled ? 'active' : 'inactive';
  const { error } = await supabase
    .from('payment_gateways')
    .update({ is_enabled: nextEnabled, status: nextStatus } as never)
    .eq('id', id);

  if (error) {
    return { success: false, error: 'Không thể cập nhật trạng thái cổng thanh toán.' };
  }

  revalidatePath('/ctrl-7x9k2m/payments');
  revalidatePath('/orders');
  return { success: true, data: undefined };
}

export async function upsertPaymentGatewayAction(
  payload: PaymentGatewayInput,
): Promise<ActionResult> {
  const { supabase, isAdmin } = await requireAdminUser();
  if (!isAdmin) {
    return { success: false, error: 'Bạn không có quyền thực hiện thao tác này.' };
  }

  let validated: PaymentGatewayInput;
  try {
    validated = await paymentGatewaySchema.validate(payload, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.inner) {
        const key = issue.path ?? 'form';
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      }
      return {
        success: false,
        error: 'Vui lòng kiểm tra lại thông tin cổng thanh toán.',
        fieldErrors,
      };
    }
    return { success: false, error: 'Dữ liệu cổng thanh toán không hợp lệ.' };
  }

  const row = {
    code: validated.code,
    name: validated.name,
    subtitle: validated.subtitle ?? '',
    gateway_type: validated.gatewayType,
    environment: validated.environment,
    connection_status: validated.connectionStatus,
    status: validated.status,
    is_enabled: validated.isEnabled,
    display_order: validated.displayOrder,
    description: validated.description ?? '',
  };

  if (validated.id) {
    const { error } = await supabase
      .from('payment_gateways')
      .update(row as never)
      .eq('id', validated.id);
    if (error) {
      return { success: false, error: 'Không thể cập nhật cấu hình cổng thanh toán.' };
    }
  } else {
    const { error } = await supabase.from('payment_gateways').insert(row as never);
    if (error) {
      return {
        success: false,
        error: error.message.includes('duplicate')
          ? 'Mã cổng thanh toán đã tồn tại.'
          : 'Không thể thêm cổng thanh toán mới.',
      };
    }
  }

  revalidatePath('/ctrl-7x9k2m/payments');
  revalidatePath('/orders');
  return { success: true, data: undefined };
}
