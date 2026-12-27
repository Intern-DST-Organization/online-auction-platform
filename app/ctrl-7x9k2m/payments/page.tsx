import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAdminPaymentGateways } from '@/features/payments/queries';
import { PaymentGatewaysClient } from '@/features/payments/components/PaymentGatewaysClient';

export const metadata: Metadata = {
  title: 'Quản lý cổng thanh toán | AuctionHub Admin',
  description: 'Bật/tắt và cấu hình phương thức thanh toán hiển thị ở Checkout.',
};

async function PaymentGatewaysContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: string }>();

  if (profile?.role !== 'admin') {
    redirect('/login');
  }

  const gateways = await getAdminPaymentGateways();

  return <PaymentGatewaysClient initialGateways={gateways} />;
}

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#6e7881]">Đang tải cổng thanh toán...</div>}>
      <PaymentGatewaysContent />
    </Suspense>
  );
}
