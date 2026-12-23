import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import type { MemberFilterValues, MemberItem, MemberRank } from './types';

const VALID_RANKS: MemberRank[] = [
  'diamond',
  'platinum',
  'gold',
  'silver',
  'bronze',
];

function normalizeRank(value: string | null | undefined): MemberRank {
  if (value && VALID_RANKS.includes(value as MemberRank)) {
    return value as MemberRank;
  }
  return 'bronze';
}

export interface GetMembersResult {
  members: MemberItem[];
  total: number;
  page: number;
  pageSize: number;
}

export async function getMembers(
  filters: MemberFilterValues,
  page = 1,
  pageSize = 5,
): Promise<GetMembersResult> {
  const admin = createAdminClient();
  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const from = (safePage - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = admin
    .from('profiles')
    .select(
      'id, member_code, full_name, address, rank, email, phone, last_login_at, contribution_points, is_locked, locked_from, locked_until, lock_reason, username',
      { count: 'exact' },
    )
    .neq('role', 'admin')
    .order('created_at', { ascending: false });

  if (filters.memberCode) {
    const cleaned = filters.memberCode.replace(/^#/, '').trim();
    if (cleaned) {
      query = query.ilike('member_code', `%${cleaned}%`);
    }
  }

  if (filters.fullName) {
    query = query.ilike('full_name', `%${filters.fullName.trim()}%`);
  }

  if (filters.address) {
    query = query.ilike('address', `%${filters.address.trim()}%`);
  }

  if (filters.email) {
    query = query.ilike('email', `%${filters.email.trim()}%`);
  }

  if (filters.rank && filters.rank !== 'all') {
    query = query.eq('rank', filters.rank);
  }

  const { data, count, error } = await query.range(from, to);

  if (error) {
    throw new Error(`Không thể tải danh sách thành viên: ${error.message}`);
  }

  const members: MemberItem[] = (data ?? []).map((row) => ({
    id: row.id,
    memberCode: row.member_code || `MB-${row.id.slice(0, 4).toUpperCase()}`,
    fullName: row.full_name || row.username || 'Chưa cập nhật',
    address: row.address || '—',
    rank: normalizeRank(row.rank),
    email: row.email || '—',
    phone: row.phone || '—',
    lastLoginAt: row.last_login_at,
    contributionPoints: row.contribution_points ?? 0,
    isLocked: Boolean(row.is_locked),
    lockedFrom: row.locked_from,
    lockedUntil: row.locked_until,
    lockReason: row.lock_reason,
  }));

  return {
    members,
    total: count ?? 0,
    page: safePage,
    pageSize,
  };
}