'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button, Drawer } from 'antd';
import { ADMIN_BASE_PATH } from '@/lib/admin-path';

interface AdminShellProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    label: 'Tổng quan',
    href: `${ADMIN_BASE_PATH}`,
    exact: true,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    label: 'Quản lý sản phẩm',
    href: `${ADMIN_BASE_PATH}/products`,
    exact: false,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <path d="m3.27 6.96 8.73 5.05 8.73-5.05" />
        <path d="M12 22.08V12" />
      </svg>
    ),
  },
  {
    label: 'Quản lý phiên đấu',
    href: `${ADMIN_BASE_PATH}/auctions`,
    exact: false,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M21 8v13H3V8" />
        <path d="M1 3h22v5H1z" />
        <path d="M10 12h4" />
      </svg>
    ),
  },
  {
    label: 'Quản lý thành viên',
    href: `${ADMIN_BASE_PATH}/members`,
    exact: false,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    label: 'Hỗ trợ thành viên',
    href: `${ADMIN_BASE_PATH}/support`,
    exact: false,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    label: 'Giao dịch & Ví',
    href: `${ADMIN_BASE_PATH}/transactions`,
    exact: false,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    ),
  },
  {
    label: 'Cổng thanh toán',
    href: `${ADMIN_BASE_PATH}/payments`,
    exact: false,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M2 10h20" />
      </svg>
    ),
  },
  {
    label: 'Quản lý mẫu',
    href: `${ADMIN_BASE_PATH}/templates`,
    exact: false,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
        <path d="M16 13H8" />
        <path d="M16 17H8" />
      </svg>
    ),
  },
  {
    label: 'Báo cáo thống kê',
    href: `${ADMIN_BASE_PATH}/reports`,
    exact: false,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3 3v18h18" />
        <path d="M7 16v-4M12 16V8M17 16v-6" />
      </svg>
    ),
  },
  {
    label: 'Cấu hình hệ thống',
    href: `${ADMIN_BASE_PATH}/settings`,
    exact: false,
    icon: (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
      </svg>
    ),
  },
];

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <p className="mb-3 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Hệ thống quản trị
        </p>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#e6f3f8] font-semibold text-[#006591]'
                    : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
        <p className="text-xs font-semibold text-slate-800">Hỗ trợ kỹ thuật</p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Phiên bản v2.4.0 ổn định
        </p>
        <button
          type="button"
          className="mt-3 h-8 w-full rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Tài liệu API
        </button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (pathname === `${ADMIN_BASE_PATH}/login`) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7f9] text-slate-900">
      {/* Header trên cùng */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:h-16 sm:px-6">
        <div className="flex items-center gap-2">
          {/* Nút mở menu trên mobile */}
          <Button
            type="text"
            aria-label="Mở menu quản trị"
            className="inline-flex! h-9! w-9! items-center! justify-center! p-0! text-slate-700! md:hidden!"
            onClick={() => setMobileMenuOpen(true)}
            icon={
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 6h16" />
                <path d="M4 12h16" />
                <path d="M4 18h16" />
              </svg>
            }
          />

          <Link
            href={`${ADMIN_BASE_PATH}/members`}
            className="flex items-center gap-2 text-base font-bold tracking-tight text-[#006591] sm:text-lg"
          >
            <svg
              className="h-5 w-5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m14 13-7.5 7.5a2.12 2.12 0 1 1-3-3L11 10" />
              <path d="m16 16 6-6" />
              <path d="m8 8 6-6" />
              <path d="m9 7 8 8" />
            </svg>
            <span>BiddingHub</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3"
          >
            <svg
              className="h-3.5 w-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            <span className="hidden sm:inline">Về trang chủ</span>
          </Link>

          <div className="flex items-center gap-2.5 pl-0.5 sm:pl-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-[#006591]">
              AD
            </div>
            <div className="hidden leading-tight sm:block">
              <p className="text-xs font-semibold text-slate-900">Admin Tổng</p>
              <p className="text-[11px] text-slate-500">Quản trị viên</p>
            </div>
          </div>
        </div>
      </header>

      {/* Drawer menu cho mobile */}
      <Drawer
        placement="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        width={260}
        className="md:hidden"
        title={
          <span className="text-base font-bold text-[#006591]">BiddingHub</span>
        }
        styles={{ body: { padding: '16px 12px' } }}
      >
        <SidebarContent
          pathname={pathname}
          onNavigate={() => setMobileMenuOpen(false)}
        />
      </Drawer>

      {/* Thân trang: Sidebar trái (desktop) + Nội dung chính */}
      <div className="flex flex-1">
        <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white px-3 py-5 md:block">
          <SidebarContent pathname={pathname} />
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>

      {/* Footer */}
      <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-left">
        <span className="font-bold text-[#006591]">BiddingHub</span>
        <span>© 2026 BiddingHub. All rights reserved.</span>
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <Link href="/terms" className="hover:text-slate-900">
            Terms of Service
          </Link>
          <Link href="/privacy" className="hover:text-slate-900">
            Privacy Policy
          </Link>
          <Link href="/rules" className="hover:text-slate-900">
            Auction Rules
          </Link>
          <Link href="/support" className="hover:text-slate-900">
            Support
          </Link>
        </div>
      </footer>
    </div>
  );
}