import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  AuctionBid,
  AuctionComment,
  AuctionProduct,
  AuctionProductDetail,
  AuctionStatus,
  CategoryItem,
} from "./types";

interface RawProductRow {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  starting_price: number;
  current_price: number;
  bid_step: number;
  start_time: string;
  end_time: string;
  approval_status: "pending_review" | "approved" | "rejected" | "cancelled";
  is_hot: boolean;
  categories: CategoryItem | CategoryItem[] | null;
  bids: Array<{ count: number }> | null;
}

interface RawProductDetailRow extends Omit<RawProductRow, "bids"> {
  seller_id: string;
}

function getAuctionStatus(
  startTime: string,
  endTime: string,
  nowMs: number
): AuctionStatus {
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  if (nowMs < start) return "upcoming";
  if (nowMs >= end) return "ended";
  return "active";
}

function shortenUserId(id: string): string {
  if (id.length <= 10) return id;
  return `${id.slice(0, 6)}...${id.slice(-4)}`;
}

export async function getCategories(): Promise<CategoryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .order("name", { ascending: true });

  if (error || !data) {
    console.error("Lỗi lấy danh mục:", error?.message);
    return [];
  }

  return data as unknown as CategoryItem[];
}

export async function getApprovedAuctionProducts(): Promise<AuctionProduct[]> {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id,
      title,
      description,
      image_url,
      starting_price,
      current_price,
      bid_step,
      start_time,
      end_time,
      approval_status,
      is_hot,
      categories ( id, name, slug ),
      bids ( count )
    `
    )
    .eq("approval_status", "approved")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) {
    console.error("Lỗi lấy danh sách sản phẩm đấu giá:", error?.message);
    return [];
  }

  const rows = data as unknown as RawProductRow[];
  const nowMs = Date.now();

  return rows.map((row) => {
    const categoryData = Array.isArray(row.categories)
      ? row.categories[0] ?? null
      : row.categories;

    const bidCount =
      Array.isArray(row.bids) && row.bids.length > 0
        ? Number(row.bids[0].count)
        : 0;

    return {
      id: row.id,
      title: row.title,
      description: row.description,
      startingPrice: Number(row.starting_price),
      currentPrice: Number(row.current_price),
      bidStep: Number(row.bid_step),
      startTime: row.start_time,
      endTime: row.end_time,
      approvalStatus: row.approval_status,
      isHot: Boolean(row.is_hot),
      category: categoryData,
      bidCount,
      status: getAuctionStatus(row.start_time, row.end_time, nowMs),
      imageUrl: row.image_url ?? null,
    };
  });
}

export async function getAuctionProductById(
  id: string
): Promise<AuctionProductDetail | null> {
  await connection();
  const supabase = await createClient();

  const { data: productData, error: productError } = await supabase
    .from("products")
    .select(
      `
      id,
      seller_id,
      title,
      description,
      image_url,
      starting_price,
      current_price,
      bid_step,
      start_time,
      end_time,
      approval_status,
      is_hot,
      categories ( id, name, slug )
    `
    )
    .eq("id", id)
    .eq("approval_status", "approved")
    .is("deleted_at", null)
    .maybeSingle();

  if (productError || !productData) {
    return null;
  }

  const [{ data: bidsData }, { data: commentsData }] = await Promise.all([
    supabase
      .from("bids")
      .select("id, bidder_id, bidder_username, bid_amount, created_at")
      .eq("product_id", id)
      .order("bid_amount", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("comments")
      .select("id, user_id, content, created_at")
      .eq("product_id", id)
      .order("created_at", { ascending: false }),
  ]);

  const row = productData as unknown as RawProductDetailRow;
  const categoryData = Array.isArray(row.categories)
    ? row.categories[0] ?? null
    : row.categories;

  const bids: AuctionBid[] = (
    (bidsData as Array<{
      id: string;
      bidder_id: string;
      bidder_username: string | null;
      bid_amount: number;
      created_at: string;
    }> | null) ?? []
  ).map((b) => ({
    id: b.id,
    bidderId: b.bidder_id,
    bidderUsername: b.bidder_username,
    bidAmount: Number(b.bid_amount),
    createdAt: b.created_at,
  }));

  const rawComments =
    (commentsData as Array<{
      id: string;
      user_id: string;
      content: string;
      created_at: string;
    }> | null) ?? [];

  const profileMap = new Map<
    string,
    { name: string; avatarUrl: string | null }
  >();

  const uniqueUserIds = Array.from(new Set(rawComments.map((c) => c.user_id)));
  if (uniqueUserIds.length > 0) {
    const admin = createAdminClient();
    const { data: profilesData } = await admin
      .from("profiles")
      .select("id, full_name, username, avatar_url")
      .in("id", uniqueUserIds);

    (profilesData ?? []).forEach((p) => {
      profileMap.set(p.id, {
        name: p.full_name?.trim() || p.username?.trim() || shortenUserId(p.id),
        avatarUrl: p.avatar_url ?? null,
      });
    });
  }

  const comments: AuctionComment[] = rawComments.map((c) => {
    const profile = profileMap.get(c.user_id);
    return {
      id: c.id,
      userId: c.user_id,
      userName: profile?.name ?? shortenUserId(c.user_id),
      userAvatarUrl: profile?.avatarUrl ?? null,
      content: c.content,
      createdAt: c.created_at,
    };
  });

  return {
    id: row.id,
    sellerId: row.seller_id,
    title: row.title,
    description: row.description,
    startingPrice: Number(row.starting_price),
    currentPrice: Number(row.current_price),
    bidStep: Number(row.bid_step),
    startTime: row.start_time,
    endTime: row.end_time,
    approvalStatus: row.approval_status,
    isHot: Boolean(row.is_hot),
    category: categoryData,
    bidCount: bids.length,
    status: getAuctionStatus(row.start_time, row.end_time, Date.now()),
    imageUrl: row.image_url ?? null,
    bids,
    comments,
  };
}