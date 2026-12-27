import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getOrderInvoiceById } from '@/features/orders/queries';
import { OrderInvoiceClient } from '@/features/orders/components/OrderInvoiceClient';

export const metadata: Metadata = {
  title: 'Tình trạng đơn hàng & Hóa đơn điện tử | AuctionHub',
  description: 'Xem tình trạng đơn hàng thắng đấu giá và in hóa đơn điện tử PDF.',
};

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

async function OrderDetailContent({ params }: OrderDetailPageProps) {
  const { id } = await params;
  const { unauthorized, invoice } = await getOrderInvoiceById(id);

  if (unauthorized) {
    redirect(`/login?next=/orders/${id}`);
  }

  if (!invoice) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#bec8d2]/70 bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-[#1a1c1c]">
          Không tìm thấy đơn hàng
        </h1>
        <p className="mt-2 text-sm text-[#3e4850]">
          Đơn hàng không tồn tại hoặc bạn không có quyền xem hóa đơn này.
        </p>
        <Link
          href="/orders"
          className="mt-5 inline-block rounded-xl bg-[#006591] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004c6e]"
        >
          Quay lại đơn thắng đấu giá
        </Link>
      </div>
    );
  }

  return <OrderInvoiceClient invoice={invoice} />;
}

export default function OrderDetailPage(props: OrderDetailPageProps) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Đang tải hóa đơn điện tử...
          </div>
        }
      >
        <OrderDetailContent params={props.params} />
      </Suspense>
    </main>
  );
}
