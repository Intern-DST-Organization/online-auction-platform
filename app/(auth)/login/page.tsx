import type { Metadata } from 'next';
import { UserLoginForm } from '@/features/auth/components/UserLoginForm';

export const metadata: Metadata = {
  title: 'Đăng nhập | AuctionHub',
  description: 'Đăng nhập để tham gia các phiên đấu giá trực tuyến trên AuctionHub.',
};

export default function UserLoginPage() {
  return <UserLoginForm />;
}
