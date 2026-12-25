export type OrderStatusFilter =
  | 'all'
  | 'pending_payment'
  | 'completed'
  | 'expired'
  | 'failed';

export interface AdminTransactionItem {
  id: string;
  orderCode: string;
  createdAt: string;
  sellerName: string;
  buyerName: string;
  productTitle: string;
  winningPrice: number;
  orderStatus: 'pending_payment' | 'completed' | 'expired' | 'failed';
}

export interface AdminTransactionStats {
  totalTransactions: number;
  totalRevenue: number;
  successRate: number;
}
