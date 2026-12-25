import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import type {
  MemberFilterValues,
  MemberItem,
  MemberRank,
  MemberView,
} from './types';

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
  activeTotal: number;
  trashedTotal: number;
  page: number;
  pageSize: number;
}

export async function getMembers(
  filters: MemberFilterValues,
  page = 1,
  pageSize = 4,
  view: MemberView = 'active',
): Promise<GetMembersResult> {
  const admin = createAdminClient();
  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const from = (safePage - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = admin
    .from('profiles')
    .select(
      'id, member_code, full_name, address, rank, email, phone, last_login_at, contribution_points, is_locked, locked_from, locked_until, lock_reason, username, deleted_at, delete_reason',
      { count: 'exact' },
    )
    .neq('role', 'admin');

  if (view === 'trash') {
    query = query
      .not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false });
  } else {
    query = query
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
  }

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

  const [
    { data, count, error },
    { count: activeCount },
    { count: trashedCount },
  ] = await Promise.all([
    query.range(from, to),
    admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .neq('role', 'admin')
      .is('deleted_at', null),
    admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .neq('role', 'admin')
      .not('deleted_at', 'is', null),
  ]);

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
    deletedAt: row.deleted_at,
    deleteReason: row.delete_reason,
  }));

  return {
    members,
    total: count ?? 0,
    activeTotal: activeCount ?? 0,
    trashedTotal: trashedCount ?? 0,
    page: safePage,
    pageSize,
  };
}