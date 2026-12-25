export interface OrderInvoiceData {
  orderId: string;
  orderCode: string;
  orderStatus: string;
  createdAt: string;
  paymentDeadline: string | null;
  paymentMethod: string;
  shippingMethod: string;
  shippingFee: number;
  winningPrice: number;
  serviceFee: number;
  totalWithShipping: number;
  orderNote: string | null;
  shippingNote: string | null;
  buyer: {
    fullName: string;
    email: string;
    phone: string;
    country: string;
    address: string;
    wardName: string;
    provinceName: string;
  };
  product: {
    id: string;
    code: string;
    title: string;
    quantity: number;
    winningPrice: number;
  };
  seller: {
    name: string;
    address: string;
    country: string;
  };
}