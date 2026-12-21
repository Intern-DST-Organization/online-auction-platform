'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import {
  BellIcon,
  CloseIcon,
  GavelIcon,
  LogOutIcon,
  MenuIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  UserIcon,
} from './HeaderIcons';
import { HeaderNav } from './HeaderNav';
import { HeaderSearch, HeaderSearchFallback } from './HeaderSearch';
import { HeaderUserAvatarCircle } from './HeaderUserMenu';
import { HEADER_BRAND, HEADER_COPY, HEADER_ROUTES } from './header-config';
import type { HeaderUser } from './header-auth';
import { useHeaderUser } from './useHeaderUser';

interface HeaderMobileMenuProps {
  hasUnreadNotifications?: boolean;
  pendingOrdersCount?: number;
  initialUser?: HeaderUser | null;
}

export function HeaderMobileMenu({
  hasUnreadNotifications = false,
  pendingOrdersCount = 0,
  initialUser = null,
}: HeaderMobileMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const { user, signOut } = useHeaderUser(initialUser);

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

  async function handleLogout() {
    setIsSigningOut(true);
    const { error } = await signOut();
    setIsSigningOut(false);

    if (error) {
      toast.error(error);
      return;
    }

    setIsOpen(false);
    toast.success('Đã đăng xuất.');
    router.push('/');
    router.refresh();
  }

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
              {user ? (
                <div className="flex items-center gap-3 rounded-xl border border-outline-variant/60 bg-surface-low/60 p-3">
                  <HeaderUserAvatarCircle
                    displayName={user.displayName}
                    avatarUrl={user.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-on-surface">
                      {user.displayName}
                    </p>
                    {user.email ? (
                      <p className="truncate text-xs text-on-surface-variant">
                        {user.email}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <Suspense fallback={<HeaderSearchFallback />}>
                <HeaderSearch onSubmitted={() => setIsOpen(false)} />
              </Suspense>

              <HeaderNav
                orientation="vertical"
                onNavigate={() => setIsOpen(false)}
              />

              <div className="border-t border-outline-variant/60 pt-4">
                <div className="flex flex-col gap-1">
                  {user ? (
                    <Link
                      href={HEADER_ROUTES.profile}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
                    >
                      <UserIcon className="h-4 w-4" />
                      {HEADER_COPY.profileLabel}
                    </Link>
                  ) : null}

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

                  {user?.role === 'admin' ? (
                    <Link
                      href={HEADER_ROUTES.admin}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
                    >
                      <ShieldCheckIcon className="h-4 w-4" />
                      {HEADER_COPY.adminLabel}
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-outline-variant/60 p-4">
              {user ? (
                <button
                  type="button"
                  disabled={isSigningOut}
                  onClick={() => void handleLogout()}
                  className="flex h-10 items-center justify-center gap-2 rounded-lg border border-urgent/30 px-4 text-sm font-semibold text-urgent transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOutIcon className="h-4 w-4" />
                  {isSigningOut
                    ? HEADER_COPY.loggingOutLabel
                    : HEADER_COPY.logoutLabel}
                </button>
              ) : (
                <>
                  <Link
                    href={HEADER_ROUTES.login}
                    onClick={() => setIsOpen(false)}
                    className="flex h-10 items-center justify-center rounded-lg border border-outline-variant px-4 text-sm font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary"
                  >
                    {HEADER_COPY.loginLabel}
                  </Link>

                  <Link
                    href={HEADER_ROUTES.register}
                    onClick={() => setIsOpen(false)}
                    className="flex h-10 items-center justify-center rounded-lg bg-primary-container px-4 text-sm font-semibold text-on-primary-container transition-colors hover:bg-secondary-container"
                  >
                    {HEADER_COPY.registerLabel}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
