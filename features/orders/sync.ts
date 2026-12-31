import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { sendOrderEmailByEvent } from './email';

interface EndedProductRow {
  id: string;
  seller_id: string;
  end_time: string | null;
}

interface ExistingOrderRow {
  product_id: string;
}

interface TopBidRow {
  product_id: string;
  bidder_id: string;
  bid_amount: number;
}

/**
 * Chốt các phiên đấu giá đã hết giờ nhưng chưa có đơn hàng trong `public.orders`.
 *
 * 1. Ưu tiên gọi RPC `close_expired_auctions()` nếu DB đã có hàm chuẩn.
 * 2. Fallback an toàn trực tiếp qua bảng `products` -> `bids` -> `orders`
 *    (dùng khóa UNIQUE trên `orders.product_id`, `ignoreDuplicates: true`)
 *    để đảm bảo sản phẩm thắng luôn xuất hiện ở Giỏ hàng, Profile và Admin
 *    kể cả khi chưa bật pg_cron hoặc `auction_status` chưa đồng bộ.
 */
export async function syncExpiredAuctionOrders(): Promise<void> {
  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    // Thiếu service role key trong môi trường local -> bỏ qua đồng bộ tự động
    return;
  }

  try {
    const rpcClient = admin as unknown as {
      rpc: (fn: string) => Promise<{ error: { message: string } | null }>;
    };
    const { error: rpcError } = await rpcClient.rpc('close_expired_auctions');
    if (rpcError) {
      console.warn(
        '[orders/sync] close_expired_auctions rpc skipped:',
        rpcError.message,
      );
    }
  } catch (err) {
    console.warn('[orders/sync] close_expired_auctions rpc failed:', err);
  }

  try {
    const nowIso = new Date().toISOString();
    const { data: endedProducts, error: prodError } = await admin
      .from('products')
      .select('id, seller_id, end_time')
      .eq('approval_status', 'approved')
      .is('deleted_at', null)
      .lte('end_time', nowIso)
      .returns<EndedProductRow[]>();

    if (prodError || !endedProducts || endedProducts.length === 0) {
      return;
    }

    const productIds = endedProducts.map((p) => p.id);

    const { data: existingOrders, error: existingError } = await admin
      .from('orders' as never)
      .select('product_id')
      .in('product_id', productIds);

    if (existingError) {
      console.warn('[orders/sync] check existing orders error:', existingError.message);
      return;
    }

    const existingSet = new Set(
      ((existingOrders ?? []) as unknown as ExistingOrderRow[]).map(
        (row) => row.product_id,
      ),
    );

    const missingProducts = endedProducts.filter((p) => !existingSet.has(p.id));
    if (missingProducts.length === 0) {
      return;
    }

    const paymentDeadlineIso = new Date(
      Date.now() + 24 * 60 * 60 * 1000,
    ).toISOString();

    for (const product of missingProducts) {
      const { data: topBidRows, error: bidError } = await admin
        .from('bids' as never)
        .select('product_id, bidder_id, bid_amount')
        .eq('product_id', product.id)
        .order('bid_amount', { ascending: false })
        .order('created_at', { ascending: true })
        .limit(1);

      if (bidError || !topBidRows || topBidRows.length === 0) {
        continue;
      }

      const topBid = (topBidRows as unknown as TopBidRow[])[0];
      if (!topBid || topBid.bid_amount <= 0) {
        continue;
      }

      const winningPrice = Number(topBid.bid_amount);
      const serviceFee = Math.round(winningPrice * 0.1);
      const totalAmount = winningPrice + serviceFee;

      const { data: insertedOrder, error: insertError } = await admin
        .from('orders' as never)
        .upsert(
          {
            product_id: product.id,
            buyer_id: topBid.bidder_id,
            seller_id: product.seller_id,
            winning_price: winningPrice,
            service_fee: serviceFee,
            total_amount: totalAmount,
            order_status: 'pending_payment',
            payment_deadline: paymentDeadlineIso,
          } as never,
          { onConflict: 'product_id', ignoreDuplicates: true },
        )
        .select('id')
        .maybeSingle();

      if (insertError) {
        console.warn(
          `[orders/sync] insert order failed for product ${product.id}:`,
          insertError.message,
        );
        continue;
      }

      const createdId = (insertedOrder as { id?: string } | null)?.id;
      if (createdId) {
        await sendOrderEmailByEvent(createdId, 'pending_payment').catch((mailErr) => {
          console.warn(
            `[orders/sync] sendOrderEmailByEvent failed for order ${createdId}:`,
            mailErr,
          );
        });
      }
    }
  } catch (err) {
    console.warn('[orders/sync] fallback sync failed:', err);
  }
}
