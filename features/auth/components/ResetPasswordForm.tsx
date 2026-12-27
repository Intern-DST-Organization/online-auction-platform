'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Form, Input } from 'antd';
import { toast } from 'react-toastify';
import { resetPasswordAction } from '../actions';
import { resetPasswordSchema, type ResetPasswordInput } from '../schemas';

export function ResetPasswordForm() {
  const router = useRouter();
  const [form] = Form.useForm<ResetPasswordInput>();
  const [passwordValue, setPasswordValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const criteria = useMemo(() => {
    const hasMinLength = passwordValue.length >= 8;
    const hasUpperLower = /[a-z]/.test(passwordValue) && /[A-Z]/.test(passwordValue);
    const hasDigit = /\d/.test(passwordValue);
    const hasSpecial = /[^A-Za-z0-9]/.test(passwordValue);
    const score = [hasMinLength, hasUpperLower, hasDigit, hasSpecial].filter(Boolean).length;

    const strengthLabel =
      score === 0
        ? ''
        : score <= 1
          ? 'Yếu'
          : score === 2
            ? 'Trung bình'
            : score === 3
              ? 'Khá'
              : 'Mạnh';

    const strengthColor =
      score <= 1
        ? 'bg-[#ba1a1a]'
        : score === 2
          ? 'bg-orange-500'
          : score === 3
            ? 'bg-[#0ea5e9]'
            : 'bg-emerald-600';

    const strengthTextColor =
      score <= 1
        ? 'text-[#ba1a1a]'
        : score === 2
          ? 'text-orange-600'
          : score === 3
            ? 'text-[#006591]'
            : 'text-emerald-700';

    return {
      hasMinLength,
      hasUpperLower,
      hasDigit,
      hasSpecial,
      score,
      strengthLabel,
      strengthColor,
      strengthTextColor,
    };
  }, [passwordValue]);

  const handleFinish = async (values: ResetPasswordInput) => {
    const payload: ResetPasswordInput = {
      password: values.password ?? '',
      confirmPassword: values.confirmPassword ?? '',
    };

    try {
      await resetPasswordSchema.validate(payload, { abortEarly: false });
    } catch (err) {
      if (err && typeof err === 'object' && 'inner' in err) {
        const inner = (err as { inner: Array<{ path?: string; message: string }> }).inner;
        form.setFields(
          inner
            .filter((item) => Boolean(item.path))
            .map((item) => ({
              name: item.path as keyof ResetPasswordInput,
              errors: [item.message],
            })),
        );
      }
      toast.error('Vui lòng kiểm tra lại mật khẩu mới.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await resetPasswordAction(payload);
      if (res.success) {
        toast.success('Cập nhật mật khẩu thành công! Vui lòng đăng nhập lại.');
        router.push(res.data.redirectTo);
        router.refresh();
      } else {
        if (res.fieldErrors) {
          form.setFields(
            Object.entries(res.fieldErrors).map(([name, errors]) => ({
              name: name as keyof ResetPasswordInput,
              errors,
            })),
          );
        }
        toast.error(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-[#f9f9f9] px-4 py-10 text-[#1a1c1c]">
      {/* Logo */}
      <Link
        href="/"
        className="mb-6 flex items-center gap-2 text-lg font-bold tracking-tight text-[#1a1c1c]"
      >
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#006591] text-sm font-bold text-white">
          A
        </span>
        <span>AuctionHub</span>
      </Link>

      {/* Card chính */}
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
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[#1a1c1c]">
            Đặt lại mật khẩu mới
          </h1>
          <p className="mt-1.5 text-sm text-[#3e4850]">
            Vui lòng nhập mật khẩu mới cho tài khoản của bạn để hoàn tất khôi phục.
          </p>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          onFinishFailed={() => toast.error('Vui lòng kiểm tra lại mật khẩu mới.')}
          requiredMark="optional"
        >
          <Form.Item
            label="Mật khẩu mới"
            name="password"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu mới.' }]}
          >
            <Input.Password
              size="large"
              placeholder="Nhập mật khẩu mới"
              onChange={(e) => setPasswordValue(e.target.value)}
            />
          </Form.Item>

          {/* Thanh đo độ mạnh mật khẩu & 4 tiêu chí */}
          <div className="mb-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="grid flex-1 grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 rounded-full transition-colors ${
                      criteria.score >= step
                        ? criteria.strengthColor
                        : 'bg-[#e2e8f0]'
                    }`}
                  />
                ))}
              </div>
              {criteria.strengthLabel && (
                <span className={`text-xs font-semibold ${criteria.strengthTextColor}`}>
                  {criteria.strengthLabel}
                </span>
              )}
            </div>

            <ul className="space-y-1 text-xs">
              {[
                { met: criteria.hasMinLength, label: 'Tối thiểu 8 ký tự' },
                { met: criteria.hasUpperLower, label: 'Có chữ hoa và chữ thường' },
                { met: criteria.hasDigit, label: 'Có ít nhất 1 chữ số' },
                {
                  met: criteria.hasSpecial,
                  label: 'Có ít nhất 1 ký tự đặc biệt (!@#$...)',
                },
              ].map((item) => (
                <li
                  key={item.label}
                  className={`flex items-center gap-2 ${
                    item.met ? 'text-[#006591] font-medium' : 'text-[#6e7881]'
                  }`}
                >
                  <span>{item.met ? '✓' : '○'}</span>
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <Form.Item
            label="Nhập lại mật khẩu mới"
            name="confirmPassword"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Vui lòng nhập lại mật khẩu mới.' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Mật khẩu xác nhận không khớp.'));
                },
              }),
            ]}
          >
            <Input.Password size="large" placeholder="Xác nhận mật khẩu mới" />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={isSubmitting}
            className="!mt-2 !h-11 !rounded-xl !bg-[#006591] !font-semibold hover:!bg-[#004c6e]"
          >
            {isSubmitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </Button>
        </Form>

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
