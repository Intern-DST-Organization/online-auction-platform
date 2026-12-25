export type MemberRank =
  | 'diamond'
  | 'platinum'
  | 'gold'
  | 'silver'
  | 'bronze';

export type MemberRankFilter = 'all' | MemberRank;

export type MemberView = 'active' | 'trash';

export interface MemberItem {
  id: string;
  memberCode: string;
  fullName: string;
  address: string;
  rank: MemberRank;
  email: string;
  phone: string;
  lastLoginAt: string | null;
  contributionPoints: number;
  isLocked: boolean;
  lockedFrom: string | null;
  lockedUntil: string | null;
  lockReason: string | null;
  deletedAt?: string | null;
  deleteReason?: string | null;
}

export interface MemberFilterValues {
  memberCode: string;
  fullName: string;
  address: string;
  email: string;
  rank: MemberRankFilter;
}

export interface CreateMemberInput {
  fullName: string;
  email: string;
  phone: string;
  rank: MemberRank;
  address: string;
  tempPassword: string;
  contributionPoints: number;
}

export interface LockMemberInput {
  memberIds: string[];
  lockedFrom: string;
  lockedUntil: string;
  reason: string;
}

export interface UnlockMemberInput {
  memberIds: string[];
  note?: string;
}

export interface DeleteMemberInput {
  memberIds: string[];
  reason: string;
}

export interface MemberActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  message?: string;
}

export const RANK_META: Record<
  MemberRank,
  { label: string; badgeClass: string; dotClass: string }
> = {
  diamond: {
    label: 'Kim cương',
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    dotClass: 'bg-indigo-500',
  },
  platinum: {
    label: 'Bạch kim',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-700',
    dotClass: 'bg-sky-500',
  },
  gold: {
    label: 'Vàng',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
    dotClass: 'bg-amber-500',
  },
  silver: {
    label: 'Bạc',
    badgeClass: 'border-slate-200 bg-slate-100 text-slate-700',
    dotClass: 'bg-slate-400',
  },
  bronze: {
    label: 'Đồng',
    badgeClass: 'border-orange-200 bg-orange-50 text-orange-700',
    dotClass: 'bg-orange-500',
  },
};