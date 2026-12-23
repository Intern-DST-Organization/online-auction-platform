'use server';

import { revalidatePath } from 'next/cache';
import * as yup from 'yup';
import { ADMIN_BASE_PATH } from '@/lib/admin-path';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type {
  CreateMemberInput,
  DeleteMemberInput,
  LockMemberInput,
  MemberActionResult,
  UnlockMemberInput,
} from './types';
import {
  createMemberSchema,
  deleteMemberSchema,
  lockMemberSchema,
  unlockMemberSchema,
} from './validation';

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, error: 'Phiên đăng nhập đã hết hạn.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_locked, locked_until')
    .eq('id', user.id)
    .single();

  const isTemporarilyLocked =
    profile?.locked_until !== null &&
    profile?.locked_until !== undefined &&
    new Date(profile.locked_until) > new Date();

  if (
    !profile ||
    profile.role !== 'admin' ||
    profile.is_locked ||
    isTemporarilyLocked
  ) {
    return {
      ok: false as const,
      error: 'Bạn không có quyền thực hiện thao tác này.',
    };
  }

  return { ok: true as const, userId: user.id };
}

function mapYupErrors(err: yup.ValidationError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  err.inner.forEach((item) => {
    if (item.path && !fieldErrors[item.path]) {
      fieldErrors[item.path] = item.message;
    }
  });
  return fieldErrors;
}

export async function createMemberAction(
  input: CreateMemberInput,
): Promise<MemberActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  let validData: yup.InferType<typeof createMemberSchema>;
  try {
    validData = await createMemberSchema.validate(input, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const admin = createAdminClient();
  const email = validData.email.toLowerCase();
  const username = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '');
  const memberCode = `MB-${Math.floor(1000 + Math.random() * 9000)}`;

  // 1. Tạo tài khoản đăng nhập trên Supabase Auth
  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password: validData.tempPassword,
      email_confirm: true,
      user_metadata: {
        full_name: validData.fullName,
        phone: validData.phone,
      },
    });

  if (createError || !created.user) {
    const msg = createError?.message?.toLowerCase() ?? '';
    if (msg.includes('already')) {
      return {
        success: false,
        fieldErrors: { email: 'Email này đã tồn tại trong hệ thống.' },
      };
    }
    return {
      success: false,
      error: createError?.message || 'Không thể tạo tài khoản thành viên.',
    };
  }

  // 2. Ghi/cập nhật thông tin hồ sơ trong bảng profiles
  const { error: profileError } = await admin.from('profiles').upsert({
    id: created.user.id,
    role: 'user',
    username,
    member_code: memberCode,
    full_name: validData.fullName,
    email,
    phone: validData.phone,
    address: validData.address || null,
    rank: validData.rank,
    contribution_points: validData.contributionPoints,
    is_locked: false,
    updated_at: new Date().toISOString(),
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return {
      success: false,
      error: `Không thể lưu hồ sơ thành viên: ${profileError.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/members`);
  return {
    success: true,
    message: `Đã thêm thành viên ${validData.fullName} (#${memberCode}).`,
  };
}

export async function lockMembersAction(
  input: LockMemberInput,
): Promise<MemberActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  let validData: yup.InferType<typeof lockMemberSchema>;
  try {
    validData = await lockMemberSchema.validate(input, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const admin = createAdminClient();
  const lockedFromIso = new Date(validData.lockedFrom).toISOString();
  const lockedUntilIso = validData.lockedUntil
    ? new Date(`${validData.lockedUntil}T23:59:59.999Z`).toISOString()
    : null;

  const { error } = await admin
    .from('profiles')
    .update({
      is_locked: true,
      locked_from: lockedFromIso,
      locked_until: lockedUntilIso,
      lock_reason: validData.reason,
      updated_at: new Date().toISOString(),
    })
    .in('id', validData.memberIds);

  if (error) {
    return {
      success: false,
      error: `Không thể khóa thành viên: ${error.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/members`);
  return {
    success: true,
    message: `Đã khóa ${validData.memberIds.length} thành viên.`,
  };
}

export async function unlockMembersAction(
  input: UnlockMemberInput,
): Promise<MemberActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  let validData: yup.InferType<typeof unlockMemberSchema>;
  try {
    validData = await unlockMemberSchema.validate(input, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({
      is_locked: false,
      locked_from: null,
      locked_until: null,
      lock_reason: null,
      updated_at: new Date().toISOString(),
    })
    .in('id', validData.memberIds);

  if (error) {
    return {
      success: false,
      error: `Không thể mở khóa thành viên: ${error.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/members`);
  const noteSuffix = validData.note ? ` (Ghi chú: ${validData.note})` : '';
  return {
    success: true,
    message: `Đã mở khóa ${validData.memberIds.length} thành viên${noteSuffix}.`,
  };
}

export async function deleteMembersAction(
  input: DeleteMemberInput,
): Promise<MemberActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  let validData: yup.InferType<typeof deleteMemberSchema>;
  try {
    validData = await deleteMemberSchema.validate(input, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const admin = createAdminClient();
  const results = await Promise.all(
    validData.memberIds.map((id) => admin.auth.admin.deleteUser(id)),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    return {
      success: false,
      error: `Có lỗi khi xóa thành viên: ${failed.error.message}`,
    };
  }

  await admin.from('profiles').delete().in('id', validData.memberIds);

  revalidatePath(`${ADMIN_BASE_PATH}/members`);
  return {
    success: true,
    message: `Đã xóa ${validData.memberIds.length} thành viên. Lý do: ${validData.reason}`,
  };
}