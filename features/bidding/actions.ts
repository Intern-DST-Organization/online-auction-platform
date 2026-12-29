"use server";

import { revalidatePath } from "next/cache";
import * as yup from "yup";
import { createClient } from "@/lib/supabase/server";
import { createPlaceBidSchema } from "./schemas";

export interface PlaceBidResult {
  ok: boolean;
  error?: string;
  data?: {
    bidId: string;
    productId: string;
    bidderId: string;
    bidderUsername: string | null;
    bidAmount: number;
    newCurrentPrice: number;
    createdAt: string;
  };
}

interface PlaceBidRpcRow {
  bid_id: string;
  product_id: string;
  bidder_id: string;
  bidder_username: string | null;
  bid_amount: number;
  new_current_price: number;
  created_at: string;
}

export async function placeBidAction(
  productId: string,
  rawBidAmount: number | string
): Promise<PlaceBidResult> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Bạn cần đăng nhập để đặt giá thầu." };
  }

  // Lấy thông tin mới nhất từ DB để validate Yup lớp 2 trước khi gọi RPC
  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, starting_price, current_price, bid_step")
    .eq("id", productId)
    .maybeSingle();

  if (productError || !product) {
    return { ok: false, error: "Không tìm thấy sản phẩm đấu giá." };
  }

  const parsedAmount = Number(rawBidAmount);
  const schema = createPlaceBidSchema({
    currentPrice: Number((product as { current_price: number }).current_price),
    startingPrice: Number((product as { starting_price: number }).starting_price),
    bidStep: Number((product as { bid_step: number }).bid_step),
  });

  try {
    await schema.validate({ bidAmount: parsedAmount }, { abortEarly: true });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: "Dữ liệu đặt giá không hợp lệ." };
  }

  // Ép kiểu tạm do types/database.types.ts chưa gen lại Functions
  const { data: rpcData, error: rpcError } = await (
    supabase.rpc as unknown as (
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ data: PlaceBidRpcRow[] | null; error: { message: string } | null }>
  )("place_bid", {
    p_product_id: productId,
    p_bid_amount: parsedAmount,
  });

  if (rpcError) {
    return { ok: false, error: rpcError.message };
  }

  const row = Array.isArray(rpcData) ? rpcData[0] : null;
  if (!row) {
    return { ok: false, error: "Không nhận được phản hồi từ hệ thống đấu giá." };
  }

  revalidatePath(`/auctions/${productId}`);
  revalidatePath("/");

  return {
    ok: true,
    data: {
      bidId: row.bid_id,
      productId: row.product_id,
      bidderId: row.bidder_id,
      bidderUsername: row.bidder_username,
      bidAmount: Number(row.bid_amount),
      newCurrentPrice: Number(row.new_current_price),
      createdAt: row.created_at,
    },
  };
}