import { redirect } from 'next/navigation';
import { ADMIN_BASE_PATH } from '@/lib/admin-path';
import { createClient } from '@/lib/supabase/server';
import { MemberManagementClient } from '@/features/members/components/MemberManagementClient';
import { getMembers } from '@/features/members/queries';
import type {
  MemberFilterValues,
  MemberRankFilter,
  MemberView,
} from '@/features/members/types';

interface MembersPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readParam(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}

export default async function MembersPage({ searchParams }: MembersPageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`${ADMIN_BASE_PATH}/login`);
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
    redirect(`${ADMIN_BASE_PATH}/login`);
  }

  const params = await searchParams;
  const page = Number(readParam(params.page)) || 1;
  const view: MemberView =
    readParam(params.view) === 'trash' ? 'trash' : 'active';
  const filters: MemberFilterValues = {
    memberCode: readParam(params.memberCode),
    fullName: readParam(params.fullName),
    address: readParam(params.address),
    email: readParam(params.email),
    rank: (readParam(params.rank) || 'all') as MemberRankFilter,
  };

  const result = await getMembers(filters, page, 4, view);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <MemberManagementClient
        members={result.members}
        total={result.total}
        activeTotal={result.activeTotal}
        trashedTotal={result.trashedTotal}
        page={result.page}
        pageSize={result.pageSize}
        view={view}
        initialFilters={filters}
      />
    </div>
  );
}