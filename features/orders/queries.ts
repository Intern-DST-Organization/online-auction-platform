import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { CartOrderItem } from './types';

type RawPendingOrder = {
  id: string;
  product_id: string;
  winning_price: number;
  service_fee: number | null;
  total_amount: number | null;
  payment_deadline: string | null;
  order_status: string | null;
  products: {
    id: string;
    title: string;
    image_url: string | null;
  } | null;
};

export async function getUserCartOrders(): Promise<CartOrderItem[] | null> {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      id,
      product_id,
      winning_price,
      service_fee,
      total_amount,
      payment_deadline,
      order_status,
      products (
        id,
        title,
        image_url
      )
      `
    )
    .eq('buyer_id', user.id)
    .in('order_status', ['pending_payment', 'pending', 'awaiting_payment'])
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[cart] getUserCartOrders error:', error);
    return [];
  }

  return ((data ?? []) as unknown as RawPendingOrder[]).map((row) => {
    const winningPrice = Number(row.winning_price);
    const serviceFee =
      row.service_fee !== null && row.service_fee !== undefined
        ? Number(row.service_fee)
        : Math.round(winningPrice * 0.1);
    const totalAmount =
      row.total_amount !== null && row.total_amount !== undefined
        ? Number(row.total_amount)
        : winningPrice + serviceFee;

    return {
      orderId: row.id,
      productId: row.product_id,
      productCode: `#AU-${row.product_id.slice(0, 6).toUpperCase()}`,
      productTitle: row.products?.title ?? 'Sản phẩm đấu giá',
      thumbnailUrl: row.products?.image_url ?? null,
      quantity: 1,
      winningPrice,
      serviceFee,
      totalAmount,
      paymentDeadline: row.payment_deadline,
      orderStatus: row.order_status ?? 'pending_payment',
    };
  });
}