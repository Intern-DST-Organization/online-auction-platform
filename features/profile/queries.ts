import "server-only";
import { createClient } from "@/lib/supabase/server";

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