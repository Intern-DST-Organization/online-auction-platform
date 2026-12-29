'use server';

import { revalidatePath } from 'next/cache';
import * as yup from 'yup';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from '@/types/common';
import {
  notificationTemplateSchema,
  type NotificationTemplateInput,
} from './schemas';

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

export async function upsertTemplateAction(
  payload: NotificationTemplateInput,
): Promise<ActionResult> {
  const { supabase, isAdmin } = await requireAdminUser();
  if (!isAdmin) {
    return { success: false, error: 'Bạn không có quyền thực hiện thao tác này.' };
  }

  let validated: NotificationTemplateInput;
  try {
    validated = await notificationTemplateSchema.validate(payload, {
      abortEarly: false,
    });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.inner) {
        const key = issue.path ?? 'form';
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      }
      return {
        success: false,
        error: 'Vui lòng kiểm tra lại thông tin mẫu.',
        fieldErrors,
      };
    }
    return { success: false, error: 'Dữ liệu mẫu không hợp lệ.' };
  }

  // Tự đếm số biến {{...}} trong nội dung nếu admin không nhập tay
  const detectedVars = (validated.content.match(/\{\{[^}]+\}\}/g) ?? []).length;
  const row = {
    code: validated.code,
    name: validated.name,
    template_type: validated.templateType,
    trigger_event: validated.triggerEvent,
    variables_count:
      validated.variablesCount > 0 ? validated.variablesCount : detectedVars,
    content: validated.content,
    status: validated.status,
    updated_by: 'Admin',
  };

  if (validated.id) {
    const { error } = await supabase
      .from('notification_templates')
      .update(row as never)
      .eq('id', validated.id);
    if (error) {
      return { success: false, error: 'Không thể cập nhật mẫu.' };
    }
  } else {
    const { error } = await supabase
      .from('notification_templates')
      .insert(row as never);
    if (error) {
      return {
        success: false,
        error: error.message.includes('duplicate')
          ? 'Mã template đã tồn tại.'
          : 'Không thể tạo mẫu mới.',
      };
    }
  }

  revalidatePath('/ctrl-7x9k2m/templates');
  return { success: true, data: undefined };
}
