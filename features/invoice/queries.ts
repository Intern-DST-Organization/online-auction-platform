import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { OrderInvoiceData } from './types';

type RawOrderInvoice = {
  id: string;
  product_id: string;
  buyer_id: string;
  seller_id: string;
  winning_price: number;
  service_fee: number | null;
  total_amount: number | null;
  order_status: string | null;
  payment_method: string | null;
  payment_deadline: string | null;
  created_at: string;
  order_note: string | null;
  shipping_address: string | null;
  shipping_phone: string | null;
  shipping_note: string | null;
  shipping_method: string | null;
  shipping_fee: number | null;
  shipping_province_id: string | null;
  shipping_ward_id: string | null;
  products: {
    id: string;
    title: string;
  } | null;
};

type ProfileRow = {
  full_name: string | null;
  country: string | null;
  phone: string | null;
};

export async function getOrderInvoice(
  orderId: string
): Promise<OrderInvoiceData | null> {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: order, error } = await supabase
    .from('orders')
    .select(
      `
      id,
      product_id,
      buyer_id,
      seller_id,
      winning_price,
      service_fee,
      total_amount,
      order_status,
      payment_method,
      payment_deadline,
      created_at,
      order_note,
      shipping_address,
      shipping_phone,
      shipping_note,
      shipping_method,
      shipping_fee,
      shipping_province_id,
      shipping_ward_id,
      products (
        id,
        title
      )
      `
    )
    .eq('id', orderId)
    .eq('buyer_id', user.id)
    .maybeSingle<RawOrderInvoice>();

  if (error || !order) return null;

  const [{ data: buyerProfile }, { data: province }, { data: ward }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('full_name, country, phone')
        .eq('id', user.id)
        .maybeSingle<ProfileRow>(),
      order.shipping_province_id
        ? supabase
            .from('provinces')
            .select('name')
            .eq('id', order.shipping_province_id)
            .maybeSingle<{ name: string }>()
        : Promise.resolve({ data: null }),
      order.shipping_ward_id
        ? supabase
            .from('wards')
            .select('name')
            .eq('id', order.shipping_ward_id)
            .maybeSingle<{ name: string }>()
        : Promise.resolve({ data: null }),
    ]);

  const winningPrice = Number(order.winning_price);
  const serviceFee =
    order.service_fee !== null && order.service_fee !== undefined
      ? Number(order.service_fee)
      : Math.round(winningPrice * 0.1);
  const shippingFee = Number(order.shipping_fee ?? 0);
  const totalWithShipping = winningPrice + serviceFee + shippingFee;

  return {
    orderId: order.id,
    orderCode: `ORD-${order.id.slice(0, 6).toUpperCase()}`,
    orderStatus: order.order_status ?? 'pending_payment',
    createdAt: order.created_at,
    paymentDeadline: order.payment_deadline,
    paymentMethod:
      order.payment_method === 'bank_transfer'
        ? 'Chuyển khoản ngân hàng'
        : 'Nộp tiền mặt tại văn phòng',
    shippingMethod:
      order.shipping_method === 'express'
        ? 'Giao hàng hỏa tốc'
        : 'Giao hàng tiêu chuẩn',
    shippingFee,
    winningPrice,
    serviceFee,
    totalWithShipping,
    orderNote: order.order_note,
    shippingNote: order.shipping_note,
    buyer: {
      fullName:
        buyerProfile?.full_name ??
        (user.user_metadata as { full_name?: string } | undefined)?.full_name ??
        user.email ??
        '',
      email: user.email ?? '',
      phone: order.shipping_phone ?? buyerProfile?.phone ?? '',
      country: buyerProfile?.country ?? 'Việt Nam',
      address: order.shipping_address ?? '',
      wardName: ward?.name ?? '',
      provinceName: province?.name ?? '',
    },
    product: {
      id: order.product_id,
      code: `#AU-${order.product_id.slice(0, 6).toUpperCase()}`,
      title: order.products?.title ?? 'Sản phẩm đấu giá',
      quantity: 1,
      winningPrice,
    },
    seller: {
      name: 'Công ty Cổ phần BiddingHub',
      address: 'Tầng 12, Tòa nhà Saigon Tower, 29 Lê Duẩn, TP. Hồ Chí Minh',
      country: 'Việt Nam',
    },
  };
}