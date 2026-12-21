import type { Metadata } from 'next';
import { AdminLoginForm } from '@/features/auth/components/AdminLoginForm';

export const metadata: Metadata = {
  title: 'Đăng nhập quản trị | BiddingHub',
  description: 'Cổng đăng nhập dành riêng cho quản trị viên hệ thống đấu giá trực tuyến.',
};

export default function AdminLoginPage() {
  return <AdminLoginForm />;
}
