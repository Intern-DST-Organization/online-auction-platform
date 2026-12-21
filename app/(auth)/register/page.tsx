import { Suspense } from 'react';
import type { Metadata } from 'next';
import { RegisterForm } from '@/features/auth/components/RegisterForm';

export const metadata: Metadata = {
  title: 'Đăng ký tài khoản | AuctionHub',
  description: 'Tạo tài khoản thành viên để tham gia đấu giá trực tuyến trên AuctionHub.',
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f9f9f9]" />}>
      <RegisterForm />
    </Suspense>
  );
}
