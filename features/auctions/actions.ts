"use server";

import { revalidatePath } from "next/cache";
import * as yup from "yup";
import { createClient } from "@/lib/supabase/server";
import type { AuctionComment } from "./types";

const createCommentSchema = yup.object({
  productId: yup.string().trim().required("Thiếu mã sản phẩm."),
  content: yup
    .string()
    .trim()
    .required("Vui lòng nhập nội dung bình luận.")
    .min(2, "Bình luận tối thiểu 2 ký tự.")
    .max(1000, "Bình luận tối đa 1000 ký tự."),
});

export interface CreateCommentResult {
  ok: boolean;
  data?: AuctionComment;
  error?: string;
}

export async function createCommentAction(
  productId: string,
  content: string
): Promise<CreateCommentResult> {
  let validData: yup.InferType<typeof createCommentSchema>;
  try {
    validData = await createCommentSchema.validate(
      { productId, content },
      { abortEarly: true }
    );
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: "Nội dung bình luận không hợp lệ." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Vui lòng đăng nhập để gửi bình luận." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, username, avatar_url, is_locked, locked_until")
    .eq("id", user.id)
    .maybeSingle();

  const isTemporarilyLocked =
    profile?.locked_until !== null &&
    profile?.locked_until !== undefined &&
    new Date(profile.locked_until).getTime() > Date.now();

  if (profile?.is_locked || isTemporarilyLocked) {
    return {
      ok: false,
      error: "Tài khoản của bạn đang bị khóa, không thể bình luận.",
    };
  }

  const { data: inserted, error } = await supabase
    .from("comments")
    .insert({
      product_id: validData.productId,
      user_id: user.id,
      content: validData.content,
    })
    .select("id, user_id, content, created_at")
    .single();

  if (error || !inserted) {
    return {
      ok: false,
      error: error?.message
        ? `Không thể gửi bình luận: ${error.message}`
        : "Không thể gửi bình luận. Vui lòng thử lại.",
    };
  }

  const row = inserted as {
    id: string;
    user_id: string;
    content: string;
    created_at: string;
  };

  revalidatePath(`/auctions/${validData.productId}`);

  return {
    ok: true,
    data: {
      id: row.id,
      userId: row.user_id,
      userName:
        profile?.full_name?.trim() ||
        profile?.username?.trim() ||
        `${user.id.slice(0, 6)}...${user.id.slice(-4)}`,
      userAvatarUrl: profile?.avatar_url ?? null,
      content: row.content,
      createdAt: row.created_at,
    },
  };
}