'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { ADMIN_BASE_PATH } from '@/lib/admin-path';
import {
  ChevronDownIcon,
  GavelIcon,
  LogOutIcon,
  ShieldCheckIcon,
  UserIcon,
} from './HeaderIcons';
import { getUserInitials, type HeaderUser } from './header-auth';
import { HEADER_COPY, HEADER_ROUTES } from './header-config';

interface HeaderUserAvatarCircleProps {
  displayName: string;
  avatarUrl: string | null;
  size?: 'sm' | 'md';
}

export function HeaderUserAvatarCircle({
  displayName,
  avatarUrl,
  size = 'sm',
}: HeaderUserAvatarCircleProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(avatarUrl && failedUrl !== avatarUrl);
  const sizeClasses = size === 'md' ? 'h-10 w-10 text-sm' : 'h-8 w-8 text-xs';

  if (showImage && avatarUrl) {
    return (
      // Dùng thẻ img thường để hỗ trợ URL ảnh OAuth (Google) mà không khóa cứng domain trong next.config.ts
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={`Ảnh đại diện của ${displayName}`}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(avatarUrl)}
        className={`${sizeClasses} shrink-0 rounded-full object-cover ring-1 ring-outline-variant/60`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClasses} inline-flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-white ring-1 ring-primary/15`}
    >
      {getUserInitials(displayName)}
    </span>
  );
}

interface HeaderUserMenuProps {
  user: HeaderUser;
  onSignOut: () => Promise<{ error: string | null }>;
}

export function HeaderUserMenu({ user, onSignOut }: HeaderUserMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  async function handleLogout() {
    setIsSigningOut(true);
    const { error } = await onSignOut();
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
    <div ref={containerRef} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={HEADER_COPY.userMenuLabel}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2 rounded-full border border-transparent p-1 pr-2 text-sm transition-colors hover:border-outline-variant/60 hover:bg-surface-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <HeaderUserAvatarCircle
          displayName={user.displayName}
          avatarUrl={user.avatarUrl}
          size="sm"
        />
        <span className="max-w-30 truncate font-medium text-on-surface xl:max-w-37.5">
          {user.displayName}
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 text-outline transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen ? (
        <div
          role="menu"
          aria-label={HEADER_COPY.userMenuLabel}
          className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-outline-variant/70 bg-white shadow-lg"
        >
          <div className="flex items-center gap-3 border-b border-outline-variant/50 px-4 py-3">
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

          <div className="py-1.5">
            <Link
              href={HEADER_ROUTES.profile}
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
            >
              <UserIcon className="h-4 w-4 shrink-0" />
              <span>{HEADER_COPY.profileLabel}</span>
            </Link>

            <Link
              href="/profile?tab=sales-history"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
            >
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M3 9h18l-1-5H4L3 9Z" />
                <path d="M5 9v10h14V9" />
              </svg>
              <span>Lịch sử đăng ký bán hàng</span>
            </Link>

            <Link
              href={HEADER_ROUTES.myRequests}
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
            >
              <GavelIcon className="h-4 w-4 shrink-0" />
              <span>{HEADER_COPY.myRequestsLabel}</span>
            </Link>

            {user.role === 'admin' ? (
              <Link
                href={`${ADMIN_BASE_PATH}/members`}
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
              >
                <ShieldCheckIcon className="h-4 w-4 shrink-0" />
                <span>{HEADER_COPY.adminLabel}</span>
              </Link>
            ) : null}
          </div>

          <div className="border-t border-outline-variant/50 py-1.5">
            <button
              type="button"
              role="menuitem"
              disabled={isSigningOut}
              onClick={() => void handleLogout()}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium text-urgent transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOutIcon className="h-4 w-4 shrink-0" />
              <span>
                {isSigningOut
                  ? HEADER_COPY.loggingOutLabel
                  : HEADER_COPY.logoutLabel}
              </span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}