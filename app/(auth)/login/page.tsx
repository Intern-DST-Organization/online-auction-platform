import { Suspense } from 'react';
import type { Metadata } from 'next';
import { UserLoginForm } from '@/features/auth/components/UserLoginForm';

export const metadata: Metadata = {
  title: 'Đăng nhập | AuctionHub',
  description: 'Đăng nhập để tham gia các phiên đấu giá trực tuyến trên AuctionHub.',
};

export default function UserLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f9f9f9]" />}>
      <UserLoginForm />
    </Suspense>
  );
}
