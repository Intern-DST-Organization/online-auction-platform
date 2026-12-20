'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { loginAdminAction } from '../actions';
import type { ActionResult } from '@/types/common';

const INITIAL_STATE: ActionResult<{ redirectTo: string }> | null = null;

export function AdminLoginForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [state, formAction, isPending] = useActionState(loginAdminAction, INITIAL_STATE);

  useEffect(() => {
    if (!state) return;

    if (state.success) {
      toast.success('Đăng nhập quản trị thành công.');
      router.push(state.data.redirectTo);
      router.refresh();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state, router]);

  const handleReset = () => {
    formRef.current?.reset();
    setClientErrors({});
  };

  const identifierError =
    clientErrors.identifier ||
    (state?.success === false ? state.fieldErrors?.identifier?.[0] : undefined);
  const passwordError =
    clientErrors.password ||
    (state?.success === false ? state.fieldErrors?.password?.[0] : undefined);

  return (
    <div className="min-h-screen flex flex-col bg-[#f9f9f9] text-[#1a1c1c]">
      {/* Header tối giản */}
      <header className="w-full bg-white border-b border-[#e2e8f0] px-4 sm:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold tracking-tight text-[#006591]">
          BiddingHub
        </Link>
        <span className="text-sm font-medium text-[#3e4850]">Hệ thống quản trị</span>
      </header>

      {/* Form card trung tâm */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-xl border border-[#bec8d2]/70 shadow-sm overflow-hidden">
          <div className="h-1.5 bg-[#006591]" />

          <div className="p-6 sm:p-8">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-12 h-12 rounded-full bg-[#c9e6ff] text-[#006591] flex items-center justify-center mb-4">
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
              </div>
              <h1 className="text-2xl font-semibold text-[#1a1c1c]">
                Trang quản trị website đấu giá
              </h1>
              <p className="text-sm text-[#3e4850] mt-1">
                Vui lòng đăng nhập để tiếp tục
              </p>
            </div>

            <form ref={formRef} action={formAction} className="space-y-4" noValidate>
              {/* Tài khoản */}
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-sm font-medium text-[#1a1c1c] mb-1.5"
                >
                  Tài khoản
                </label>
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="Nhập email hoặc tên tài khoản"
                  disabled={isPending}
                  onChange={() =>
                    setClientErrors((prev) => ({ ...prev, identifier: '' }))
                  }
                  className="w-full rounded-lg border border-[#bec8d2] bg-[#f9f9f9] px-3.5 py-2.5 text-sm text-[#1a1c1c] placeholder:text-[#6e7881] focus:border-[#006591] focus:bg-white focus:outline-none disabled:opacity-60"
                />
                {identifierError && (
                  <p className="mt-1 text-xs text-[#ba1a1a]">{identifierError}</p>
                )}
              </div>

              {/* Mật khẩu */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-[#1a1c1c]"
                  >
                    Mật khẩu
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-[#006591] hover:underline"
                  >
                    Quên mật khẩu?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu"
                    disabled={isPending}
                    onChange={() =>
                      setClientErrors((prev) => ({ ...prev, password: '' }))
                    }
                    className="w-full rounded-lg border border-[#bec8d2] bg-[#f9f9f9] px-3.5 py-2.5 pr-10 text-sm text-[#1a1c1c] placeholder:text-[#6e7881] focus:border-[#006591] focus:bg-white focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute inset-y-0 right-0 px-3 flex items-center text-[#6e7881] hover:text-[#1a1c1c]"
                  >
                    {showPassword ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
                {passwordError && (
                  <p className="mt-1 text-xs text-[#ba1a1a]">{passwordError}</p>
                )}
              </div>

              {/* Ghi nhớ đăng nhập */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  id="rememberMe"
                  name="rememberMe"
                  type="checkbox"
                  defaultChecked
                  disabled={isPending}
                  className="h-4 w-4 rounded border-[#bec8d2] text-[#006591] focus:ring-[#006591]"
                />
                <label htmlFor="rememberMe" className="text-sm text-[#3e4850]">
                  Ghi nhớ đăng nhập
                </label>
              </div>

              {/* Nút hành động */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-[#006591] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#004c6e] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isPending}
                  className="rounded-lg bg-[#eeeeee] px-4 py-2.5 text-sm font-medium text-[#1a1c1c] hover:bg-[#e2e2e2] transition-colors disabled:opacity-60"
                >
                  Nhập lại
                </button>
              </div>
            </form>

            <div className="mt-6 pt-4 border-t border-[#e2e8f0] text-center">
              <p className="text-xs text-[#6e7881]">
                Khu vực bảo mật dành riêng cho quản trị viên
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-white border-t border-[#e2e8f0] px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6e7881]">
        <span>© 2024 BiddingHub. All rights reserved.</span>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:text-[#1a1c1c]">
            Terms of Service
          </Link>
          <Link href="/privacy" className="hover:text-[#1a1c1c]">
            Privacy Policy
          </Link>
          <Link href="/rules" className="hover:text-[#1a1c1c]">
            Auction Rules
          </Link>
          <Link href="/support" className="hover:text-[#1a1c1c]">
            Support
          </Link>
        </div>
      </footer>
    </div>
  );
}
