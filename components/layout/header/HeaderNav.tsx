'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HEADER_NAV_ITEMS, type HeaderNavItem } from './header-config';

const CATEGORY_DROPDOWN_ITEMS = [
  { label: 'Bất động sản', slug: 'bat-dong-san' },
  { label: 'Sim số đẹp', slug: 'sim-so-dep' },
  { label: 'Biển số đẹp', slug: 'bien-so-dep' },
  { label: 'Đồ cổ - Sưu tầm', slug: 'do-co-suu-tam' },
  { label: 'Xe cộ', slug: 'xe-co' },
];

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
          const isCategory = item.href === '/categories';

          return (
            <div key={item.href} className="flex flex-col gap-0.5">
              <Link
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

              {isCategory && (
                <div className="ml-3 flex flex-col gap-0.5 border-l border-slate-200 pl-2">
                  {CATEGORY_DROPDOWN_ITEMS.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/categories?category=${cat.slug}`}
                      onClick={onNavigate}
                      className="rounded-lg px-3 py-2 text-sm text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary"
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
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
        const isCategory = item.href === '/categories';

        if (isCategory) {
          return (
            <div key={item.href} className="group relative flex h-full items-stretch">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex shrink-0 items-center gap-1 whitespace-nowrap text-sm transition-colors ${
                  active
                    ? 'font-semibold text-primary after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[2.5px] after:rounded-full after:bg-primary'
                    : 'font-medium text-on-surface-variant hover:text-primary'
                }`}
              >
                {item.label}
                <svg
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:rotate-180"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </Link>

              <div className="invisible absolute left-0 top-full z-50 w-56 rounded-xl border border-slate-200 bg-white p-1.5 opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100">
                <Link
                  href="/categories"
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 hover:text-primary"
                >
                  Tất cả danh mục
                </Link>
                <div className="my-1 border-t border-slate-100" />
                {CATEGORY_DROPDOWN_ITEMS.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/categories?category=${cat.slug}`}
                    className="block rounded-lg px-3 py-2 text-sm text-on-surface-variant transition-colors hover:bg-slate-50 hover:text-primary"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>
          );
        }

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