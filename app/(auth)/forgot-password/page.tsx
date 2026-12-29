import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';

export const metadata: Metadata = {
  title: 'Khôi phục mật khẩu | AuctionHub',
  description: 'Khôi phục mật khẩu tài khoản AuctionHub qua email.',
};

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f9f9f9]" />}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
