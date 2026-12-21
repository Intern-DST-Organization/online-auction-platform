'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Checkbox, Input } from 'antd';
import { toast } from 'react-toastify';
import { loginAdminAction } from '../actions';
import type { ActionResult } from '@/types/common';

const INITIAL_STATE: ActionResult<{ redirectTo: string }> | null = null;

export function AdminLoginForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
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
    setIdentifier('');
    setPassword('');
    setRememberMe(true);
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
                <Input
                  id="identifier"
                  name="identifier"
                  size="large"
                  autoComplete="username"
                  placeholder="Nhập email hoặc tên tài khoản"
                  disabled={isPending}
                  value={identifier}
                  status={identifierError ? 'error' : undefined}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setClientErrors((prev) => ({ ...prev, identifier: '' }));
                  }}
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
                <Input.Password
                  id="password"
                  name="password"
                  size="large"
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  disabled={isPending}
                  value={password}
                  status={passwordError ? 'error' : undefined}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setClientErrors((prev) => ({ ...prev, password: '' }));
                  }}
                />
                {passwordError && (
                  <p className="mt-1 text-xs text-[#ba1a1a]">{passwordError}</p>
                )}
              </div>

              {/* Ghi nhớ đăng nhập */}
              <div className="pt-1">
                <input
                  type="hidden"
                  name="rememberMe"
                  value={rememberMe ? 'on' : 'off'}
                />
                <Checkbox
                  checked={rememberMe}
                  disabled={isPending}
                  onChange={(e) => setRememberMe(e.target.checked)}
                >
                  Ghi nhớ đăng nhập
                </Checkbox>
              </div>

              {/* Nút hành động */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  loading={isPending}
                  className="!bg-[#006591] hover:!bg-[#004c6e] !font-medium !rounded-lg"
                >
                  {isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </Button>
                <Button
                  htmlType="button"
                  size="large"
                  onClick={handleReset}
                  disabled={isPending}
                  className="!rounded-lg !font-medium"
                >
                  Nhập lại
                </Button>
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
