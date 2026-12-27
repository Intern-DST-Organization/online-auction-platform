import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm';

export const metadata: Metadata = {
  title: 'Đặt lại mật khẩu mới | AuctionHub',
  description: 'Cập nhật mật khẩu mới cho tài khoản AuctionHub.',
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f9f9f9]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
