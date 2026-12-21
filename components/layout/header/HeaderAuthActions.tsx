'use client';

import Link from 'next/link';
import { HeaderUserMenu } from './HeaderUserMenu';
import { HEADER_COPY, HEADER_ROUTES } from './header-config';
import type { HeaderUser } from './header-auth';
import { useHeaderUser } from './useHeaderUser';

interface HeaderAuthActionsProps {
  initialUser?: HeaderUser | null;
}

export function HeaderAuthActions({
  initialUser = null,
}: HeaderAuthActionsProps) {
  const { user, isLoading, signOut } = useHeaderUser(initialUser);

  if (isLoading) {
    return (
      <div
        className="hidden items-center gap-2.5 sm:flex"
        aria-hidden="true"
      >
        <span className="h-8 w-20 animate-pulse rounded-lg bg-surface-low" />
        <span className="h-9 w-24 animate-pulse rounded-lg bg-surface-low" />
      </div>
    );
  }

  if (user) {
    return <HeaderUserMenu user={user} onSignOut={signOut} />;
  }

  return (
    <div className="hidden items-center gap-2 sm:flex sm:gap-3">
      <Link
        href={HEADER_ROUTES.login}
        className="shrink-0 whitespace-nowrap rounded-lg px-2 py-1.5 text-sm font-semibold text-on-surface transition-colors hover:text-primary"
      >
        {HEADER_COPY.loginLabel}
      </Link>

      <Link
        href={HEADER_ROUTES.register}
        className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-primary-container px-4 py-2 text-sm font-semibold text-on-primary-container transition-colors hover:bg-secondary-container"
      >
        {HEADER_COPY.registerLabel}
      </Link>
    </div>
  );
}
