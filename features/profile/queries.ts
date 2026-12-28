import "server-only";
import { createClient } from "@/lib/supabase/server";
import { syncExpiredAuctionOrders } from "@/features/orders/sync";

export type SellingApprovalStatus = "pending" | "approved" | "rejected";

export interface SellingHistoryItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  imageUrl: string | null;
  startingPrice: number;
  createdAt: string;
  approvalStatus: SellingApprovalStatus;
  rejectReason: string | null;
}

function normalizeApprovalStatus(value: string): SellingApprovalStatus {
  if (value === "approved") return "approved";
  if (value === "rejected") return "rejected";
  return "pending";
}

export type OrderPaymentStatus =
  | "pending_payment"
  | "paid"
  | "completed"
  | "expired"
  | "failed";

export interface ProfileOrderItem {
  id: string;
  orderCode: string;
  productId: string;
  productTitle: string;
  imageUrl: string | null;
  winningPrice: number;
  serviceFee: number;
  totalAmount: number;
  paymentMethod: string | null;
  orderStatus: OrderPaymentStatus;
  paymentDeadline: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface RawProfileOrderRow {
  id: string;
  product_id: string;
  winning_price: number;
  service_fee: number | null;
  total_amount: number | null;
  payment_method: string | null;
  order_status: string | null;
  payment_deadline: string | null;
  paid_at: string | null;
  created_at: string;
  products: { title: string; image_url: string | null } | null;
}

function normalizeOrderStatus(value: string | null): OrderPaymentStatus {
  if (value === "paid") return "paid";
  if (value === "completed") return "completed";
  if (value === "expired") return "expired";
  if (value === "failed") return "failed";
  return "pending_payment";
}

export async function getMyOrders(): Promise<ProfileOrderItem[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  await syncExpiredAuctionOrders();

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, product_id, winning_price, service_fee, total_amount, payment_method, order_status, payment_deadline, paid_at, created_at, products ( title, image_url )"
    )
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return (data as unknown as RawProfileOrderRow[]).map((row) => {
    const winningPrice = Number(row.winning_price ?? 0);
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
      id: row.id,
      orderCode: `#ORD-${row.id.slice(0, 6).toUpperCase()}`,
      productId: row.product_id,
      productTitle: row.products?.title ?? "Sản phẩm đấu giá",
      imageUrl: row.products?.image_url ?? null,
      winningPrice,
      serviceFee,
      totalAmount,
      paymentMethod: row.payment_method,
      orderStatus: normalizeOrderStatus(row.order_status),
      paymentDeadline: row.payment_deadline,
      paidAt: row.paid_at,
      createdAt: row.created_at,
    };
  });
}

export async function getMySellingHistory(): Promise<SellingHistoryItem[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from("products")
    .select(
      "id, title, condition, description, image_url, starting_price, created_at, approval_status, reject_reason"
    )
    .eq("seller_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Không thể tải lịch sử đăng ký bán hàng: ${error.message}`);
  }

  return (data ?? []).map((row) => {
    const shortId = row.id.slice(0, 4).toUpperCase();
    const rawSubtitle =
      row.condition?.trim() ||
      row.description?.trim().slice(0, 60) ||
      "Sản phẩm đấu giá";

    return {
      id: row.id,
      code: `#DK-${shortId}`,
      title: row.title,
      subtitle: rawSubtitle,
      imageUrl: row.image_url,
      startingPrice: row.starting_price ?? 0,
      createdAt: row.created_at,
      approvalStatus: normalizeApprovalStatus(row.approval_status),
      rejectReason: row.reject_reason,
    };
  });
}