import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAdminTransactionsData } from '@/features/admin/queries';
import { TransactionsDashboard } from '@/features/admin/components/TransactionsDashboard';

export const metadata: Metadata = {
  title: 'Quản lý giao dịch & Thống kê | BiddingHub Admin',
  description: 'Theo dõi chi tiết các phiên đấu giá thành công và số liệu thống kê.',
};

async function TransactionsContent() {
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

  const { items, stats } = await getAdminTransactionsData();

  return <TransactionsDashboard items={items} stats={stats} />;
}

export default function AdminTransactionsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f9f9f9] p-8" />}>
      <TransactionsContent />
    </Suspense>
  );
}
