import type { Metadata } from 'next';
import { RegisterForm } from '@/features/auth/components/RegisterForm';

export const metadata: Metadata = {
  title: 'Đăng ký tài khoản | AuctionHub',
  description: 'Tạo tài khoản thành viên để tham gia đấu giá trực tuyến trên AuctionHub.',
};

export default function RegisterPage() {
  return <RegisterForm />;
}
