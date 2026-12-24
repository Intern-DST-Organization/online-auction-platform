export type PaymentMethod = 'cash_office' | 'bank_transfer';

export interface CartOrderItem {
  orderId: string;
  productId: string;
  productCode: string;
  productTitle: string;
  thumbnailUrl: string | null;
  quantity: number; // luôn là 1 theo nghiệp vụ đấu giá
  winningPrice: number;
  serviceFee: number; // 10% * winningPrice, làm tròn đến đơn vị đồng
  totalAmount: number; // winningPrice + serviceFee
  paymentDeadline: string | null;
  orderStatus: string;
}

export interface CheckoutOrderOutcome {
  orderId: string;
  productTitle: string;
  ok: boolean;
  message: string;
}

export interface CheckoutCartResult {
  ok: boolean;
  message: string;
  outcomes: CheckoutOrderOutcome[];
}