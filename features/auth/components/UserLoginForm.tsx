'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Checkbox, Input } from 'antd';
import { toast } from 'react-toastify';
import { loginUserAction } from '../actions';
import { GoogleAuthButton } from './GoogleAuthButton';
import type { ActionResult } from '@/types/common';
import { AUTH_STATE_CHANGED_EVENT } from '@/lib/auth-events';

const INITIAL_STATE: ActionResult<{ redirectTo: string }> | null = null;

export function UserLoginForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [state, formAction, isPending] = useActionState(loginUserAction, INITIAL_STATE);
  const handledStateRef = useRef<string | null>(null);

  useEffect(() => {
    if (!state) return;

    const stateKey = state.success
      ? `success:${state.data.redirectTo}`
      : `error:${state.error}:${JSON.stringify(state.fieldErrors ?? {})}`;

    // Next.js có thể giữ lại Client Component trong router cache khi quay lại /login.
    // Không xử lý lại kết quả cũ, nếu không trang sẽ tự redirect sau khi logout.
    if (handledStateRef.current === stateKey) return;
    handledStateRef.current = stateKey;

    if (state.success) {
      window.dispatchEvent(new Event(AUTH_STATE_CHANGED_EVENT));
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
    <div className="flex-1 flex flex-col items-center justify-center bg-[#f9f9f9] px-4 py-10 text-[#1a1c1c]">
      <Link
        href="/"
        className="mb-6 flex items-center gap-2 text-lg font-bold tracking-tight text-[#1a1c1c]"
      >
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#006591] text-sm font-bold text-white">
          A
        </span>
        <span>AuctionHub</span>
      </Link>

      <div className="w-full max-w-md rounded-2xl border border-[#bec8d2]/70 bg-white p-6 shadow-sm sm:p-8">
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

          <form
            action={formAction}
            className="space-y-4"
            noValidate
            onSubmit={() => {
              // Cho phép xử lý kết quả mới sau mỗi lần người dùng submit.
              handledStateRef.current = null;
            }}
          >
            {/* Email hoặc Tên đăng nhập */}
            <div>
              <label
                htmlFor="identifier"
                className="block text-sm font-medium text-[#1a1c1c] mb-1.5"
              >
                Email hoặc Tên đăng nhập
              </label>
              <Input
                id="identifier"
                name="identifier"
                size="large"
                autoComplete="username"
                placeholder="Nhập email hoặc tên đăng nhập"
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
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[#1a1c1c] mb-1.5"
              >
                Mật khẩu
              </label>
              <Input.Password
                id="password"
                name="password"
                size="large"
                autoComplete="current-password"
                placeholder="Nhập mật khẩu của bạn"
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

            {/* Ghi nhớ & Quên mật khẩu */}
            <div className="flex items-center justify-between pt-1">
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
                Ghi nhớ
              </Checkbox>
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-[#006591] hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>

            {/* Nút Đăng nhập */}
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={isPending}
              className="!bg-[#006591] hover:!bg-[#004c6e] !h-11 !font-semibold !rounded-xl"
            >
              {isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </Button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#e2e8f0]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2.5 text-[#6e7881]">Hoặc</span>
            </div>
          </div>

          <GoogleAuthButton label="Đăng nhập bằng Google" />
      </div>

      <Link
        href="/"
        className="mt-5 text-xs text-[#6e7881] hover:text-[#1a1c1c]"
      >
        Về trang chủ
      </Link>
    </div>
  );
}
