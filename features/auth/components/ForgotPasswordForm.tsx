'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Form, Input } from 'antd';
import { toast } from 'react-toastify';
import { forgotPasswordAction } from '../actions';
import { forgotPasswordSchema, type ForgotPasswordInput } from '../schemas';
import { OtpVerifyStep } from './OtpVerifyStep';

export function ForgotPasswordForm() {
  const router = useRouter();
  const [form] = Form.useForm<ForgotPasswordInput>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otpEmail, setOtpEmail] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<ForgotPasswordInput | null>(null);

  const handleFinish = async (values: ForgotPasswordInput) => {
    const payload: ForgotPasswordInput = {
      username: values.username ?? '',
      email: values.email ?? '',
    };

    try {
      await forgotPasswordSchema.validate(payload, { abortEarly: false });
    } catch (err) {
      if (err && typeof err === 'object' && 'inner' in err) {
        const inner = (err as { inner: Array<{ path?: string; message: string }> }).inner;
        form.setFields(
          inner
            .filter((item) => Boolean(item.path))
            .map((item) => ({
              name: item.path as keyof ForgotPasswordInput,
              errors: [item.message],
            })),
        );
      }
      toast.error('Vui lòng kiểm tra lại thông tin khôi phục mật khẩu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await forgotPasswordAction(payload);
      if (result.success) {
        toast.success(result.data.message);
        setLastPayload(payload);
        setOtpEmail(payload.email);
      } else {
        if (result.fieldErrors) {
          form.setFields(
            Object.entries(result.fieldErrors).map(([name, errors]) => ({
              name: name as keyof ForgotPasswordInput,
              errors,
            })),
          );
        }
        toast.error(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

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
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#c9e6ff] text-[#006591]">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[#1a1c1c]">
            Khôi phục mật khẩu
          </h1>
          <p className="mt-1.5 text-sm text-[#3e4850]">
            Vui lòng nhập thông tin tài khoản và email của bạn để nhận hướng dẫn khôi phục mật khẩu.
          </p>
        </div>

          {otpEmail ? (
            <OtpVerifyStep
              email={otpEmail}
              type="recovery"
              title="Nhập mã OTP khôi phục mật khẩu"
              description="Vui lòng kiểm tra hộp thư và nhập mã OTP 8 số đã gửi tới:"
              onVerified={(redirectTo) => {
                router.push(redirectTo);
                router.refresh();
              }}
              onResend={
                lastPayload
                  ? async () => {
                      const resendRes = await forgotPasswordAction(lastPayload);
                      if (resendRes.success) {
                        toast.success('Đã gửi lại mã OTP khôi phục mật khẩu.');
                      } else {
                        toast.error(resendRes.error);
                      }
                    }
                  : undefined
              }
              onBack={() => setOtpEmail(null)}
            />
          ) : (
            <Form
              form={form}
              layout="vertical"
              onFinish={handleFinish}
              onFinishFailed={() =>
                toast.error('Vui lòng kiểm tra lại thông tin khôi phục mật khẩu.')
              }
              requiredMark="optional"
            >
              <Form.Item
                label="Tài khoản*"
                name="username"
                rules={[{ required: true, message: 'Vui lòng nhập tên tài khoản.' }]}
              >
                <Input size="large" placeholder="Nhập tên tài khoản" />
              </Form.Item>

              <Form.Item
                label="Email*"
                name="email"
                rules={[
                  { required: true, message: 'Vui lòng nhập email.' },
                  { type: 'email', message: 'Email không đúng định dạng.' },
                  { max: 255, message: 'Email tối đa 255 ký tự.' },
                ]}
              >
                <Input size="large" placeholder="name@example.com" />
              </Form.Item>

              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={isSubmitting}
                className="!mt-1 !h-11 !rounded-xl !bg-[#006591] !font-semibold hover:!bg-[#004c6e]"
              >
                {isSubmitting ? 'Đang gửi...' : 'Gửi mã OTP khôi phục'}
              </Button>
            </Form>
          )}

          <div className="mt-5 text-center">
            <Link
              href="/login"
              className="text-sm font-medium text-[#1a1c1c] hover:text-[#006591]"
            >
              ← Quay lại đăng nhập
            </Link>
          </div>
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
