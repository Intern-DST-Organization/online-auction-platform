import { Suspense } from 'react';
import Link from 'next/link';
import { HeaderAuthActions } from './HeaderAuthActions';
import { BellIcon, GavelIcon, ShoppingBagIcon } from './HeaderIcons';
import { HeaderMobileMenu } from './HeaderMobileMenu';
import { HeaderNav } from './HeaderNav';
import { HeaderSearch, HeaderSearchFallback } from './HeaderSearch';
import { HeaderTopBar } from './HeaderTopBar';
import type { HeaderUser } from './header-auth';
import { HEADER_BRAND, HEADER_COPY, HEADER_ROUTES } from './header-config';

export interface SiteHeaderProps {
  hasUnreadNotifications?: boolean;
  pendingOrdersCount?: number;
  initialUser?: HeaderUser | null;
}

export function SiteHeader({
  hasUnreadNotifications = false,
  pendingOrdersCount = 0,
  initialUser = null,
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <HeaderTopBar />

      <div className="border-b border-outline-variant/60 bg-white">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:gap-5 lg:px-8">
          <div className="flex h-full min-w-0 items-center gap-6 xl:gap-8">
            <Link
              href={HEADER_BRAND.href}
              className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white shadow-sm">
                <GavelIcon className="h-5 w-5" />
              </span>
              <span className="text-xl font-bold tracking-tight text-primary">
                {HEADER_BRAND.name}
              </span>
            </Link>

            <div className="hidden h-full lg:flex">
              <HeaderNav />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Suspense
              fallback={
                <HeaderSearchFallback className="hidden w-44 md:block xl:w-56" />
              }
            >
              <HeaderSearch className="hidden w-44 md:block xl:w-56" />
            </Suspense>

            <Link
              href={HEADER_ROUTES.notifications}
              aria-label={HEADER_COPY.notificationsLabel}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
            >
              <BellIcon className="h-5 w-5" />
              {hasUnreadNotifications ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-urgent ring-2 ring-white"
                />
              ) : null}
            </Link>

            <Link
              href={HEADER_ROUTES.orders}
              aria-label={HEADER_COPY.ordersLabel}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
            >
              <ShoppingBagIcon className="h-5 w-5" />
              {pendingOrdersCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold leading-none text-white tabular-nums ring-2 ring-white"
                >
                  {pendingOrdersCount > 99 ? '99+' : pendingOrdersCount}
                </span>
              ) : null}
            </Link>

            <span
              className="hidden h-6 w-px bg-outline-variant/70 sm:block"
              aria-hidden="true"
            />

            <HeaderAuthActions initialUser={initialUser} />

            <HeaderMobileMenu
              hasUnreadNotifications={hasUnreadNotifications}
              pendingOrdersCount={pendingOrdersCount}
              initialUser={initialUser}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
