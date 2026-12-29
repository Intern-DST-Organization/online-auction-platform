import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { syncExpiredAuctionOrders } from '@/features/orders/sync';
import type {
  BidHistoryPageData,
  BidHistoryRow,
  BidHistoryStatus,
} from './types';

type RawBidWithProduct = {
  bid_amount: number;
  created_at: string;
  product_id: string;
  products: {
    id: string;
    title: string;
    current_price: number | null;
    starting_price: number;
    end_time: string;
    auction_status: string | null;
    image_url: string | null;
    categories: { name: string } | null;
  } | null;
};

type RawOrder = {
  id: string;
  product_id: string;
  order_status: string | null;
};

export async function getUserBidHistory(): Promise<BidHistoryPageData | null> {
  // Đánh dấu chạy động theo request để Next.js 16 không báo lỗi prerender Date.now()
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  await syncExpiredAuctionOrders();

  const { data: rawBids, error: bidsError } = await supabase
    .from('bids')
    .select(
      `
      bid_amount,
      created_at,
      product_id,
      products (
        id,
        title,
        current_price,
        starting_price,
        end_time,
        auction_status,
        image_url,
        categories ( name )
      )
      `
    )
    .eq('bidder_id', user.id)
    .order('created_at', { ascending: false });

  const { data: rawOrders, error: ordersError } = await supabase
    .from('orders')
    .select('id, product_id, order_status')
    .eq('buyer_id', user.id);

  if (bidsError) console.error('[bid-history] bidsError:', bidsError);
  if (ordersError) console.error('[bid-history] ordersError:', ordersError);

  const orderByProduct = new Map<string, RawOrder>();
  for (const order of (rawOrders ?? []) as RawOrder[]) {
    orderByProduct.set(order.product_id, order);
  }

  // Gom theo từng phiên (product_id), lấy lượt đặt giá cao nhất của user
  const grouped = new Map<string, BidHistoryRow>();
  const nowMs = Date.now();

  for (const item of (rawBids ?? []) as unknown as RawBidWithProduct[]) {
    const product = item.products;
    if (!product) continue;

    const myBid = Number(item.bid_amount);
    const highest = Number(product.current_price ?? product.starting_price);
    const existing = grouped.get(product.id);

    if (existing && existing.myHighestBid >= myBid) {
      continue;
    }

    const order = orderByProduct.get(product.id) ?? null;
    const isEnded =
      nowMs >= new Date(product.end_time).getTime() ||
      ['ended', 'completed', 'failed', 'cancelled'].includes(
        product.auction_status ?? ''
      );

    let status: BidHistoryStatus;
    if (order) {
      const orderStatus = (order.order_status ?? '').toLowerCase();
      if (
        orderStatus === 'completed' ||
        orderStatus === 'delivered' ||
        orderStatus === 'paid'
      ) {
        status = 'won_completed';
      } else if (
        orderStatus === 'pending_payment' ||
        orderStatus === 'pending' ||
        orderStatus === 'awaiting_payment'
      ) {
        status = 'won_pending';
      } else {
        // Expired/failed orders are no longer payable by this bidder.
        status = 'lost';
      }
    } else if (!isEnded) {
      status = myBid >= highest ? 'leading' : 'outbid';
    } else {
      status = myBid >= highest ? 'won_pending' : 'lost';
    }

    grouped.set(product.id, {
      productId: product.id,
      productCode: `#DG-${product.id.slice(0, 8).toUpperCase()}`,
      productTitle: product.title,
      categoryName: product.categories?.name ?? 'Khác',
      thumbnailUrl: product.image_url ?? null,
      myHighestBid: myBid,
      currentHighestBid: highest,
      updatedAt: item.created_at,
      status,
      orderId: order?.id ?? null,
    });
  }

  const rows: BidHistoryRow[] = Array.from(grouped.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const summary = rows.reduce(
    (acc, row) => {
      acc.totalParticipated += 1;
      if (row.status === 'leading') acc.leadingCount += 1;
      if (row.status === 'won_pending' || row.status === 'won_completed') {
        acc.wonCount += 1;
        acc.totalWonValue += row.myHighestBid;
      }
      return acc;
    },
    { totalParticipated: 0, leadingCount: 0, wonCount: 0, totalWonValue: 0 }
  );

  return { summary, rows, referenceTimeMs: nowMs };
}
