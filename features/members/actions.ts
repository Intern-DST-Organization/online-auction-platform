'use server';

import { revalidatePath } from 'next/cache';
import * as yup from 'yup';
import { ADMIN_BASE_PATH } from '@/lib/admin-path';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import {
  CONTRIBUTION_RULES,
  evaluateContributionStatus,
  type ContributionRuleCode,
} from './contribution-rules';
import type {
  CreateMemberInput,
  DeleteMemberInput,
  LockMemberInput,
  MemberActionResult,
  MemberRank,
  UnlockMemberInput,
} from './types';
import {
  adjustContributionPointsSchema,
  createMemberSchema,
  deleteMemberSchema,
  lockMemberSchema,
  unlockMemberSchema,
} from './validation';

export interface AdjustContributionPointsInput {
  memberId: string;
  ruleCode: ContributionRuleCode;
  note?: string;
}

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
  const evaluation = evaluateContributionStatus(validData.contributionPoints);
  const resolvedRank: MemberRank =
    evaluation.tier.rank === 'none' ? 'bronze' : evaluation.tier.rank;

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
    rank: resolvedRank,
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

  // 3. Ghi lịch sử điểm cống hiến ban đầu
  if (validData.contributionPoints !== 0) {
    await admin.from('contribution_point_logs').insert({
      user_id: created.user.id,
      rule_code: 'WELCOME_BONUS',
      points_delta: validData.contributionPoints,
      reason: 'Điểm cống hiến khởi tạo khi tạo tài khoản',
      created_by: auth.userId,
    });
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
  const nowIso = new Date().toISOString();

  const { error } = await admin
    .from('profiles')
    .update({
      deleted_at: nowIso,
      delete_reason: validData.reason,
      updated_at: nowIso,
    })
    .in('id', validData.memberIds);

  if (error) {
    return {
      success: false,
      error: `Không thể chuyển thành viên vào thùng rác: ${error.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/members`);
  return {
    success: true,
    message: `Đã chuyển ${validData.memberIds.length} thành viên vào thùng rác. Lý do: ${validData.reason}`,
  };
}

export async function restoreMembersAction(
  memberIds: string[],
): Promise<MemberActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    return { success: false, error: 'Vui lòng chọn thành viên cần khôi phục.' };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({
      deleted_at: null,
      delete_reason: null,
      updated_at: new Date().toISOString(),
    })
    .in('id', memberIds);

  if (error) {
    return {
      success: false,
      error: `Không thể khôi phục thành viên: ${error.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/members`);
  return {
    success: true,
    message: `Đã khôi phục ${memberIds.length} thành viên.`,
  };
}

export async function permanentDeleteMembersAction(
  memberIds: string[],
): Promise<MemberActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    return {
      success: false,
      error: 'Vui lòng chọn thành viên cần xóa vĩnh viễn.',
    };
  }

  const admin = createAdminClient();
  const results = await Promise.all(
    memberIds.map((id) => admin.auth.admin.deleteUser(id)),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    return {
      success: false,
      error: `Có lỗi khi xóa vĩnh viễn thành viên: ${failed.error.message}`,
    };
  }

  await admin.from('profiles').delete().in('id', memberIds);

  revalidatePath(`${ADMIN_BASE_PATH}/members`);
  return {
    success: true,
    message: `Đã xóa vĩnh viễn ${memberIds.length} thành viên.`,
  };
}

export async function adjustContributionPointsAction(
  input: AdjustContributionPointsInput,
): Promise<MemberActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  let validData: yup.InferType<typeof adjustContributionPointsSchema>;
  try {
    validData = await adjustContributionPointsSchema.validate(input, {
      abortEarly: false,
    });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const rule = CONTRIBUTION_RULES[validData.ruleCode as ContributionRuleCode];
  if (!rule || !rule.manualAllowed) {
    return {
      success: false,
      error: 'Quy tắc này không hỗ trợ điều chỉnh thủ công.',
    };
  }

  const admin = createAdminClient();
  const reason = validData.note ? `${rule.label} (${validData.note})` : rule.label;

  const { data: newPoints, error: rpcError } = await admin.rpc(
    'adjust_contribution_points',
    {
      p_member_id: validData.memberId,
      p_rule_code: rule.code,
      p_points_delta: rule.pointsDelta,
      p_reason: reason,
      p_created_by: auth.userId,
    },
  );

  if (rpcError || typeof newPoints !== 'number') {
    return {
      success: false,
      error: rpcError?.message || 'Không thể cập nhật điểm cống hiến.',
    };
  }

  const evaluation = evaluateContributionStatus(newPoints);
  const now = new Date();
  const updatePayload: {
    updated_at: string;
    rank?: MemberRank;
    is_locked?: boolean;
    locked_from?: string;
    locked_until?: string;
    lock_reason?: string;
  } = {
    updated_at: now.toISOString(),
  };

  if (evaluation.tier.rank !== 'none') {
    updatePayload.rank = evaluation.tier.rank;
  }

  let penaltySuffix = '';
  if (
    (evaluation.penalty.action === 'LOCK_7_DAYS' ||
      evaluation.penalty.action === 'LOCK_30_DAYS') &&
    evaluation.penalty.lockDays
  ) {
    const lockedUntil = new Date(now);
    lockedUntil.setDate(lockedUntil.getDate() + evaluation.penalty.lockDays);
    updatePayload.is_locked = true;
    updatePayload.locked_from = now.toISOString();
    updatePayload.locked_until = lockedUntil.toISOString();
    updatePayload.lock_reason = `Chế tài điểm cống hiến (${newPoints} điểm): ${evaluation.penalty.penaltyText}`;
    penaltySuffix = ` Hệ thống đã áp dụng chế tài: ${evaluation.penalty.penaltyText}.`;
  } else if (evaluation.penalty.action === 'DELETE_ACCOUNT') {
    penaltySuffix =
      ' Cảnh báo: Điểm cống hiến < -50 (thuộc diện xóa tài khoản). Vui lòng xác nhận xóa trong danh sách thành viên.';
  }

  const { error: updateError } = await admin
    .from('profiles')
    .update(updatePayload)
    .eq('id', validData.memberId);

  if (updateError) {
    return {
      success: false,
      error: `Đã cập nhật điểm nhưng chưa đồng bộ được xếp hạng/chế tài: ${updateError.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/members`);
  const sign = rule.pointsDelta > 0 ? '+' : '';
  return {
    success: true,
    message: `Đã cập nhật điểm (${sign}${rule.pointsDelta}). Điểm hiện tại: ${newPoints}.${penaltySuffix}`,
  };
}