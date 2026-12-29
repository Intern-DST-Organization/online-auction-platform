import { createAdminClient } from '@/lib/supabase/admin';
import {
  CONTRIBUTION_RULES,
  evaluateContributionStatus,
  type ContributionRuleCode,
} from './contribution-rules';
import type { MemberRank } from './types';

export interface DiscountCalculationResult {
  originalAmount: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
  rank: MemberRank | 'none';
  freeMonthlyProductEligible: boolean;
  reason: string;
}

/**
 * Tính ưu đãi giảm giá theo Bảng 2 dựa trên điểm cống hiến hiện tại.
 * - Kim cương (> 2000): giảm 5% tất cả sản phẩm + 1 sản phẩm miễn phí/tháng
 * - Bạch kim (1000 -> 2000): giảm 5% tất cả sản phẩm
 * - Vàng (500 -> 1000): giảm 2% tất cả sản phẩm
 * - Bạc (200 -> 500): giảm 2% cho 10 sản phẩm đấu giá sắp tới
 * - Đồng (0 -> 200): 0%
 */
export function calculateMemberDiscount(
  contributionPoints: number,
  originalAmount: number,
  silverUsedCount = 0,
): DiscountCalculationResult {
  const safeAmount = Math.max(0, originalAmount);
  const { tier } = evaluateContributionStatus(contributionPoints);

  let discountPercent = tier.discountPercent;
  let reason = tier.benefitText || 'Chưa có ưu đãi giảm giá';

  if (tier.discountScope === 'NEXT_10_AUCTIONS' && silverUsedCount >= 10) {
    discountPercent = 0;
    reason = 'Đã sử dụng hết ưu đãi giảm 2% cho 10 sản phẩm đấu giá hạng Bạc';
  }

  const discountAmount = Math.round((safeAmount * discountPercent) / 100);
  const finalAmount = Math.max(0, safeAmount - discountAmount);

  return {
    originalAmount: safeAmount,
    discountPercent,
    discountAmount,
    finalAmount,
    rank: tier.rank,
    freeMonthlyProductEligible: tier.freeMonthlyProduct,
    reason,
  };
}

/**
 * Áp dụng quy tắc điểm cống hiến tự động (server-side) qua RPC và đồng bộ hạng / chế tài.
 * Dùng cho: JOIN_5_AUCTIONS, INACTIVE_ACTIVITY_6M, INACTIVE_LOGIN_6M, WIN_AND_BUY, LISTING_APPROVED...
 */
export async function applyAutomaticContributionRule(params: {
  memberId: string;
  ruleCode: ContributionRuleCode;
  note?: string;
}): Promise<{
  success: boolean;
  newPoints?: number;
  penaltyAction?: string;
  error?: string;
}> {
  const rule = CONTRIBUTION_RULES[params.ruleCode];
  if (!rule) {
    return { success: false, error: 'Quy tắc điểm cống hiến không hợp lệ.' };
  }

  const admin = createAdminClient();
  const reason = params.note ? `${rule.label} (${params.note})` : rule.label;

  const { data: newPoints, error: rpcError } = await admin.rpc(
    'adjust_contribution_points',
    {
      p_member_id: params.memberId,
      p_rule_code: rule.code,
      p_points_delta: rule.pointsDelta,
      p_reason: reason,
      p_created_by: params.memberId,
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
  }

  const { error: updateError } = await admin
    .from('profiles')
    .update(updatePayload)
    .eq('id', params.memberId);

  if (updateError) {
    return {
      success: false,
      error: `Không thể đồng bộ xếp hạng/chế tài: ${updateError.message}`,
    };
  }

  return {
    success: true,
    newPoints,
    penaltyAction: evaluation.penalty.action,
  };
}

/**
 * Gọi khi người dùng tham gia đủ mỗi mốc 5 phiên đấu giá (+2 điểm).
 */
export async function awardJoin5AuctionsBonus(
  memberId: string,
  totalParticipatedAuctions: number,
) {
  if (totalParticipatedAuctions <= 0 || totalParticipatedAuctions % 5 !== 0) {
    return { success: true, skipped: true as const };
  }

  return applyAutomaticContributionRule({
    memberId,
    ruleCode: 'JOIN_5_AUCTIONS',
    note: `Đạt mốc ${totalParticipatedAuctions} phiên đấu giá`,
  });
}

/**
 * Trừ điểm tự động (-50 điểm) cho các tài khoản không đăng nhập trong 6 tháng.
 * Dùng cho API route / Cron job chạy định kỳ hàng ngày hoặc hàng tuần.
 */
export async function runInactiveLoginPenaltySweep(): Promise<{
  processed: number;
  failed: number;
}> {
  const admin = createAdminClient();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const { data: inactiveUsers, error } = await admin
    .from('profiles')
    .select('id')
    .eq('role', 'user')
    .eq('is_locked', false)
    .not('last_login_at', 'is', null)
    .lt('last_login_at', sixMonthsAgo.toISOString());

  if (error || !inactiveUsers?.length) {
    return { processed: 0, failed: 0 };
  }

  let processed = 0;
  let failed = 0;

  for (const user of inactiveUsers) {
    const res = await applyAutomaticContributionRule({
      memberId: user.id,
      ruleCode: 'INACTIVE_LOGIN_6M',
      note: 'Quét định kỳ 6 tháng không đăng nhập',
    });
    if (res.success) processed += 1;
    else failed += 1;
  }

  return { processed, failed };
}