'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { loginUserAction } from '../actions';
import type { ActionResult } from '@/types/common';

const INITIAL_STATE: ActionResult<{ redirectTo: string }> | null = null;

export function UserLoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [state, formAction, isPending] = useActionState(loginUserAction, INITIAL_STATE);

  useEffect(() => {
    if (!state) return;

    if (state.success) {
      toast.success('Đăng nhập thành công.');
      router.push(state.data.redirectTo);
      router.refresh();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state, router]);

  const identifierError =
    clientErrors.identifier ||
    (state?.success === false ? state.fieldErrors?.identifier?.[0] : undefined);
  const passwordError =
    clientErrors.password ||
    (state?.success === false ? state.fieldErrors?.password?.[0] : undefined);

  return (
    <div className="min-h-screen flex flex-col bg-[#f9f9f9] text-[#1a1c1c]">
      {/* Header */}
      <header className="w-full bg-white border-b border-[#e2e8f0] px-4 sm:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold tracking-tight text-[#006591]">
          AuctionHub
        </Link>
        <Link
          href="/guide"
          aria-label="Hướng dẫn"
          className="w-8 h-8 rounded-full border border-[#bec8d2] flex items-center justify-center text-sm font-medium text-[#3e4850] hover:text-[#006591] hover:border-[#006591]"
        >
          ?
        </Link>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#bec8d2]/70 shadow-sm p-6 sm:p-8">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-[#eeeeee] p-1 mb-6">
            <span className="text-center py-2 text-sm font-semibold rounded-lg bg-white text-[#006591] shadow-xs">
              Đăng nhập
            </span>
            <Link
              href="/register"
              className="text-center py-2 text-sm font-medium rounded-lg text-[#3e4850] hover:text-[#1a1c1c]"
            >
              Đăng ký
            </Link>
          </div>

          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-[#1a1c1c]">Chào mừng trở lại</h1>
            <p className="text-sm text-[#3e4850] mt-1">
              Đăng nhập để tiếp tục tham gia các phiên đấu giá trực tuyến
            </p>
          </div>

          <form action={formAction} className="space-y-4" noValidate>
            {/* Email hoặc Tên đăng nhập */}
            <div>
              <label
                htmlFor="identifier"
                className="block text-sm font-medium text-[#1a1c1c] mb-1.5"
              >
                Email hoặc Tên đăng nhập
              </label>
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                placeholder="Nhập email hoặc tên đăng nhập"
                disabled={isPending}
                onChange={() =>
                  setClientErrors((prev) => ({ ...prev, identifier: '' }))
                }
                className="w-full rounded-xl border border-[#bec8d2] bg-[#f9f9f9] px-3.5 py-2.5 text-sm text-[#1a1c1c] placeholder:text-[#6e7881] focus:border-[#006591] focus:bg-white focus:outline-none disabled:opacity-60"
              />
              {identifierError && (
                <p className="mt-1 text-xs text-[#ba1a1a]">{identifierError}</p>
              )}
            </div>

            {/* Mật khẩu */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[#1a1c1c] mb-1.5"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu của bạn"
                  disabled={isPending}
                  onChange={() =>
                    setClientErrors((prev) => ({ ...prev, password: '' }))
                  }
                  className="w-full rounded-xl border border-[#bec8d2] bg-[#f9f9f9] px-3.5 py-2.5 pr-14 text-sm text-[#1a1c1c] placeholder:text-[#6e7881] focus:border-[#006591] focus:bg-white focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-xs font-medium text-[#6e7881] hover:text-[#1a1c1c]"
                >
                  {showPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
              {passwordError && (
                <p className="mt-1 text-xs text-[#ba1a1a]">{passwordError}</p>
              )}
            </div>

            {/* Ghi nhớ & Quên mật khẩu */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-sm text-[#3e4850] cursor-pointer">
                <input
                  id="rememberMe"
                  name="rememberMe"
                  type="checkbox"
                  defaultChecked
                  disabled={isPending}
                  className="h-4 w-4 rounded border-[#bec8d2] text-[#006591] focus:ring-[#006591]"
                />
                <span>Ghi nhớ</span>
              </label>
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-[#006591] hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>

            {/* Nút Đăng nhập */}
            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-xl bg-[#006591] px-4 py-3 text-sm font-semibold text-white hover:bg-[#004c6e] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#3e4850]">
            Chưa có tài khoản?{' '}
            <Link href="/register" className="font-semibold text-[#006591] hover:underline">
              Đăng ký tài khoản
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
