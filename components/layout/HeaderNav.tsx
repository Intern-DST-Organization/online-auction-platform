'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HEADER_NAV_ITEMS, type HeaderNavItem } from './header-config';

function isNavItemActive(pathname: string, item: HeaderNavItem): boolean {
  if (item.href === '/') {
    if (pathname === '/') {
      return true;
    }
    return (
      item.matchPrefixes?.some((prefix) => pathname.startsWith(prefix)) ?? false
    );
  }

  if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
    return true;
  }

  return (
    item.matchPrefixes?.some((prefix) => pathname.startsWith(prefix)) ?? false
  );
}

interface HeaderNavProps {
  orientation?: 'horizontal' | 'vertical';
  onNavigate?: () => void;
}

export function HeaderNav({
  orientation = 'horizontal',
  onNavigate,
}: HeaderNavProps) {
  const pathname = usePathname();

  if (orientation === 'vertical') {
    return (
      <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
        {HEADER_NAV_ITEMS.map((item) => {
          const active = isNavItemActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={`rounded-lg px-3 py-2.5 text-sm transition-colors ${
                active
                  ? 'bg-primary/10 font-semibold text-primary'
                  : 'font-medium text-on-surface-variant hover:bg-surface-low hover:text-primary'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Điều hướng chính"
      className="flex h-full items-stretch gap-5 xl:gap-7"
    >
      {HEADER_NAV_ITEMS.map((item) => {
        const active = isNavItemActive(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`relative flex shrink-0 items-center whitespace-nowrap text-sm transition-colors ${
              active
                ? 'font-semibold text-primary after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[2.5px] after:rounded-full after:bg-primary'
                : 'font-medium text-on-surface-variant hover:text-primary'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
