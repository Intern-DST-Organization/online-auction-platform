import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AdminLoginForm } from '@/features/auth/components/AdminLoginForm';

export const metadata: Metadata = {
  title: 'Đăng nhập quản trị | BiddingHub',
  description: 'Cổng đăng nhập dành riêng cho quản trị viên hệ thống đấu giá trực tuyến.',
};

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f9f9f9]" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
