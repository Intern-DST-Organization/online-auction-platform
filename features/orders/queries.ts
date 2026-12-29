import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { syncExpiredAuctionOrders } from './sync';
import type { CartOrderItem, OrderInvoiceDetail } from './types';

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

  await syncExpiredAuctionOrders();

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
    const rawServiceFee =
      row.service_fee !== null && row.service_fee !== undefined
        ? Number(row.service_fee)
        : 0;
    const serviceFee =
      rawServiceFee > 0 ? rawServiceFee : Math.round(winningPrice * 0.1);
    const rawTotalAmount =
      row.total_amount !== null && row.total_amount !== undefined
        ? Number(row.total_amount)
        : 0;
    const totalAmount =
      rawTotalAmount > 0 ? rawTotalAmount : winningPrice + serviceFee;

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

interface RawOrderInvoiceRow {
  id: string;
  buyer_id: string;
  seller_id: string;
  winning_price: number;
  service_fee: number | null;
  total_amount: number | null;
  order_status: string | null;
  payment_deadline: string | null;
  created_at: string;
  products: { title: string } | null;
  buyer: {
    full_name: string | null;
    phone: string | null;
    address: string | null;
  } | null;
  seller: { full_name: string | null } | null;
}

export async function getOrderInvoiceById(
  orderId: string,
): Promise<{ unauthorized?: boolean; invoice: OrderInvoiceDetail | null }> {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { unauthorized: true, invoice: null };
  }

  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      id,
      buyer_id,
      seller_id,
      winning_price,
      service_fee,
      total_amount,
      order_status,
      payment_deadline,
      created_at,
      products ( title ),
      buyer:profiles!orders_buyer_id_fkey ( full_name, phone, address ),
      seller:profiles!orders_seller_id_fkey ( full_name )
    `,
    )
    .eq('id', orderId)
    .maybeSingle<RawOrderInvoiceRow>();

  if (error || !data) {
    return { invoice: null };
  }

  if (data.buyer_id !== user.id && data.seller_id !== user.id) {
    return { invoice: null };
  }

  const winningPrice = Number(data.winning_price ?? 0);
  const rawServiceFee =
    data.service_fee !== null && data.service_fee !== undefined
      ? Number(data.service_fee)
      : 0;
  const serviceFee =
    rawServiceFee > 0 ? rawServiceFee : Math.round(winningPrice * 0.1);
  const shippingFee = 50000;
  const rawTotalAmount =
    data.total_amount !== null && data.total_amount !== undefined
      ? Number(data.total_amount)
      : 0;
  const totalAmount =
    rawTotalAmount > 0 ? rawTotalAmount : winningPrice + serviceFee + shippingFee;

  return {
    invoice: {
      id: data.id,
      orderCode: `ORD-${data.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`,
      createdAt: data.created_at,
      paymentDeadline: data.payment_deadline,
      orderStatus: data.order_status ?? 'pending_payment',
      paymentMethodLabel: 'Theo phương thức đã chọn',
      shippingMethodLabel: 'Giao hàng tiêu chuẩn',
      shippingFee,
      winningPrice,
      serviceFee,
      totalAmount,
      productTitle: data.products?.title ?? 'Sản phẩm đấu giá',
      buyerName: data.buyer?.full_name ?? 'Thành viên',
      buyerPhone: data.buyer?.phone ?? 'Chưa cập nhật',
      buyerEmail: user.email ?? '',
      buyerAddress: data.buyer?.address ?? 'Chưa cập nhật',
      sellerName: data.seller?.full_name ?? 'Người bán',
    },
  };
}