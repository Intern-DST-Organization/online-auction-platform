export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'completed'
  | 'expired'
  | 'failed';

export type OrderStatusFilter = 'all' | OrderStatus;

export interface AdminTransactionItem {
  id: string;
  orderCode: string;
  createdAt: string;
  sellerName: string;
  buyerName: string;
  productTitle: string;
  winningPrice: number;
  orderStatus: OrderStatus;
}

export interface AdminTransactionStats {
  totalTransactions: number;
  totalRevenue: number;
  successRate: number;
}
