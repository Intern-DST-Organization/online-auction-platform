'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BellIcon,
  CloseIcon,
  GavelIcon,
  MenuIcon,
  ShoppingBagIcon,
} from './HeaderIcons';
import { HeaderNav } from './HeaderNav';
import { HeaderSearch, HeaderSearchFallback } from './HeaderSearch';
import { HEADER_BRAND, HEADER_COPY, HEADER_ROUTES } from './header-config';

interface HeaderMobileMenuProps {
  hasUnreadNotifications?: boolean;
  pendingOrdersCount?: number;
  userDisplayName?: string | null;
}

export function HeaderMobileMenu({
  hasUnreadNotifications = false,
  pendingOrdersCount = 0,
  userDisplayName = null,
}: HeaderMobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={HEADER_COPY.openMenuLabel}
        aria-expanded={isOpen}
        aria-controls="mobile-navigation-drawer"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
      >
        <MenuIcon className="h-5 w-5" />
      </button>

      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={HEADER_COPY.menuTitle}
        >
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          <div
            id="mobile-navigation-drawer"
            className="relative flex h-full w-full max-w-xs flex-col bg-white shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-outline-variant/60 px-4">
              <Link
                href={HEADER_BRAND.href}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                  <GavelIcon className="h-4 w-4" />
                </span>
                <span className="text-lg font-bold tracking-tight text-primary">
                  {HEADER_BRAND.name}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={HEADER_COPY.closeMenuLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-low hover:text-on-surface"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
              <Suspense fallback={<HeaderSearchFallback />}>
                <HeaderSearch onSubmitted={() => setIsOpen(false)} />
              </Suspense>

              <HeaderNav
                orientation="vertical"
                onNavigate={() => setIsOpen(false)}
              />

              <div className="border-t border-outline-variant/60 pt-4">
                <div className="flex flex-col gap-1">
                  <Link
                    href={HEADER_ROUTES.notifications}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
                  >
                    <span className="flex items-center gap-2.5">
                      <BellIcon className="h-4 w-4" />
                      {HEADER_COPY.notificationsLabel}
                    </span>
                    {hasUnreadNotifications ? (
                      <span
                        className="h-2 w-2 rounded-full bg-urgent"
                        aria-label="Có thông báo chưa đọc"
                      />
                    ) : null}
                  </Link>

                  <Link
                    href={HEADER_ROUTES.orders}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
                  >
                    <span className="flex items-center gap-2.5">
                      <ShoppingBagIcon className="h-4 w-4" />
                      {HEADER_COPY.ordersLabel}
                    </span>
                    {pendingOrdersCount > 0 ? (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-white tabular-nums">
                        {pendingOrdersCount > 99 ? '99+' : pendingOrdersCount}
                      </span>
                    ) : null}
                  </Link>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-outline-variant/60 p-4">
              <Link
                href={userDisplayName ? HEADER_ROUTES.profile : HEADER_ROUTES.login}
                onClick={() => setIsOpen(false)}
                className="flex h-10 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary"
              >
                {userDisplayName ?? HEADER_COPY.loginLabel}
              </Link>

              <Link
                href={HEADER_ROUTES.auctions}
                onClick={() => setIsOpen(false)}
                className="flex h-10 items-center justify-center gap-2 rounded-lg bg-primary-container px-4 text-sm font-semibold text-on-primary-container transition-colors hover:bg-secondary-container"
              >
                <GavelIcon className="h-4 w-4" />
                {HEADER_COPY.ctaLabel}
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
