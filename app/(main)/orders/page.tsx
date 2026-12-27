import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUserCartOrders } from '@/features/orders/queries';
import { getActivePaymentGateways } from '@/features/payments/queries';
import { CartCheckoutClient } from '@/features/orders/components/CartCheckoutClient';

async function CartContent() {
  const [items, gateways] = await Promise.all([
    getUserCartOrders(),
    getActivePaymentGateways(),
  ]);

  if (items === null) {
    redirect('/login?next=/orders');
  }

  return <CartCheckoutClient items={items} gateways={gateways} />;
}

export default function CartPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-6">
        <p className="text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-700">
            Trang chủ
          </Link>
          {' › '}
          <span>Giỏ hàng &amp; Thanh toán</span>
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Thanh toán giỏ hàng
        </h1>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Đang tải giỏ hàng...
          </div>
        }
      >
        <CartContent />
      </Suspense>
    </main>
  );
}