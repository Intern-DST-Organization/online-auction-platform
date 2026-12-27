export type PaymentMethod = string;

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

export interface OrderInvoiceDetail {
  id: string;
  orderCode: string;
  createdAt: string;
  paymentDeadline: string | null;
  orderStatus: string;
  paymentMethodLabel: string;
  shippingMethodLabel: string;
  shippingFee: number;
  winningPrice: number;
  serviceFee: number;
  totalAmount: number;
  productTitle: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  buyerAddress: string;
  sellerName: string;
}