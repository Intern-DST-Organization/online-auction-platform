import { createClient } from '@/lib/supabase/server';
import { syncExpiredAuctionOrders } from '@/features/orders/sync';
import type {
  AdminTransactionItem,
  AdminTransactionStats,
  OrderStatus,
} from './types';

interface RawOrderRow {
  id: string;
  winning_price: number;
  order_status: OrderStatus;
  created_at: string;
  products: { title: string } | null;
  buyer: { full_name: string | null } | null;
  seller: { full_name: string | null } | null;
}

export async function getAdminTransactionsData(): Promise<{
  items: AdminTransactionItem[];
  stats: AdminTransactionStats;
}> {
  await syncExpiredAuctionOrders();

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      id,
      winning_price,
      order_status,
      created_at,
      products ( title ),
      buyer:profiles!orders_buyer_id_fkey ( full_name ),
      seller:profiles!orders_seller_id_fkey ( full_name )
    `,
    )
    .order('created_at', { ascending: false })
    .limit(100);

  if (error || !data) {
    return {
      items: [],
      stats: {
        totalTransactions: 0,
        totalRevenue: 0,
        successRate: 0,
      },
    };
  }

  const rows = data as unknown as RawOrderRow[];
  const items: AdminTransactionItem[] = rows.map((row) => ({
    id: row.id,
    orderCode: `#TX-${row.id.slice(0, 6).toUpperCase()}`,
    createdAt: row.created_at,
    sellerName: row.seller?.full_name ?? 'Chưa cập nhật',
    buyerName: row.buyer?.full_name ?? 'Chưa cập nhật',
    productTitle: row.products?.title ?? 'Sản phẩm đấu giá',
    winningPrice: Number(row.winning_price ?? 0),
    orderStatus: row.order_status,
  }));

  const totalTransactions = items.length;
  const completedItems = items.filter(
    (item) => item.orderStatus === 'completed' || item.orderStatus === 'paid',
  );
  const totalRevenue = completedItems.reduce(
    (sum, item) => sum + item.winningPrice,
    0,
  );
  const successRate =
    totalTransactions > 0
      ? Math.round((completedItems.length / totalTransactions) * 1000) / 10
      : 0;

  return {
    items,
    stats: {
      totalTransactions,
      totalRevenue,
      successRate,
    },
  };
}
