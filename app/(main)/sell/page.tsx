import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCategories } from '@/features/auctions/queries';
import { SellRequestForm } from '@/features/auction-requests/components/SellRequestForm';

export const metadata: Metadata = {
  title: 'Yêu cầu đấu giá sản phẩm | AuctionHub',
  description: 'Gửi thông tin sản phẩm để ban kiểm định AuctionHub xét duyệt mở phiên đấu giá.',
};

async function SellContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/sell');
  }

  const categories = await getCategories();

  return (
    <SellRequestForm
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}

export default function SellPage() {
  return (
    <main className="flex-1 bg-[#f9f9f9] px-4 py-8">
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Đang tải biểu mẫu đăng bán...
          </div>
        }
      >
        <SellContent />
      </Suspense>
    </main>
  );
}
