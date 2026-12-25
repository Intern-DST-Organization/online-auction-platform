import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getOrderInvoice } from '@/features/invoice/queries';
import { OrderInvoiceClient } from '@/features/invoice/components/OrderInvoiceClient';

interface OrderInvoicePageProps {
  searchParams: Promise<{ order?: string; orders?: string }>;
}

async function OrderInvoiceContent({ searchParams }: OrderInvoicePageProps) {
  const { order, orders } = await searchParams;
  const orderId = (order ?? orders?.split(',')[0] ?? '').trim();

  if (!orderId) {
    redirect('/bid-history');
  }

  const invoice = await getOrderInvoice(orderId);

  if (!invoice) {
    redirect('/bid-history');
  }

  return <OrderInvoiceClient invoice={invoice} />;
}

export default function OrderInvoicePage(props: OrderInvoicePageProps) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-4 print:hidden">
        <Link
          href="/bid-history"
          className="text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          ← Quay lại Lịch sử đấu giá
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Đang tải hóa đơn đơn hàng...
          </div>
        }
      >
        <OrderInvoiceContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}