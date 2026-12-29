import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getShippingPageData } from '@/features/shipping-address/queries';
import { getActivePaymentGateways } from '@/features/payments/queries';
import { ShippingAddressClient } from '@/features/shipping-address/components/ShippingAddressClient';

interface ShippingPageProps {
  searchParams: Promise<{ orders?: string }>;
}

async function ShippingContent({ searchParams }: ShippingPageProps) {
  const [{ orders }, data, gateways] = await Promise.all([
    searchParams,
    getShippingPageData(),
    getActivePaymentGateways(),
  ]);

  if (!data) {
    redirect('/login?next=/shipping-address');
  }

  const orderIds = (orders ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  return (
    <ShippingAddressClient data={data} orderIds={orderIds} gateways={gateways} />
  );
}

export default function ShippingPage(props: ShippingPageProps) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Đang tải thông tin giao hàng...
          </div>
        }
      >
        <ShippingContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}