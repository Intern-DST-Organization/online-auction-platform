'use server';

import { revalidatePath } from 'next/cache';
import * as yup from 'yup';
import { ADMIN_BASE_PATH } from '@/lib/admin-path';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { ApprovalStatus, ProductActionResult } from './types';
import {
  createProductSchema,
  deleteProductsSchema,
  restoreProductsSchema,
  reviewProductSchema,
  updateProductSchema,
} from './validation';
import { sendProductReviewEmail } from './email';

const PRODUCT_BUCKET = 'product-images';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

const permanentlyDeleteProductsSchema = yup.object({
  productIds: yup
    .array(yup.string().required())
    .min(1, 'Vui lòng chọn ít nhất một sản phẩm để xóa vĩnh viễn.')
    .required(),
});

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, error: 'Phiên đăng nhập đã hết hạn.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_locked, locked_until')
    .eq('id', user.id)
    .single();

  const isTemporarilyLocked =
    profile?.locked_until !== null &&
    profile?.locked_until !== undefined &&
    new Date(profile.locked_until) > new Date();

  if (
    !profile ||
    profile.role !== 'admin' ||
    profile.is_locked ||
    isTemporarilyLocked
  ) {
    return {
      ok: false as const,
      error: 'Bạn không có quyền thực hiện thao tác này.',
    };
  }

  return { ok: true as const, userId: user.id };
}

function mapYupErrors(err: yup.ValidationError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  err.inner.forEach((item) => {
    if (item.path && !fieldErrors[item.path]) {
      fieldErrors[item.path] = item.message;
    }
  });
  return fieldErrors;
}

async function uploadProductImage(
  file: File,
): Promise<{ url?: string; error?: string }> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { error: 'Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: 'Kích thước ảnh tối đa là 5MB.' };
  }

  const admin = createAdminClient();
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await admin.storage
    .from(PRODUCT_BUCKET)
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return { error: `Không thể tải ảnh lên: ${uploadError.message}` };
  }

  const { data: publicUrlData } = admin.storage
    .from(PRODUCT_BUCKET)
    .getPublicUrl(filePath);

  return { url: publicUrlData.publicUrl };
}

export async function createProductAction(
  formData: FormData,
): Promise<ProductActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  const raw = {
    title: String(formData.get('title') ?? ''),
    categoryId: String(formData.get('categoryId') ?? ''),
    condition: String(formData.get('condition') ?? ''),
    startingPrice: Number(formData.get('startingPrice')),
    bidStep: Number(formData.get('bidStep')),
    startTime: String(formData.get('startTime') ?? ''),
    endTime: String(formData.get('endTime') ?? ''),
    sellerId: String(formData.get('sellerId') ?? ''),
    approvalStatus: String(formData.get('approvalStatus') ?? 'pending_review'),
    description: String(formData.get('description') ?? ''),
  };

  let validData: yup.InferType<typeof createProductSchema>;
  try {
    validData = await createProductSchema.validate(raw, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  let imageUrl: string | null = null;
  const imageFile = formData.get('image');
  if (imageFile instanceof File && imageFile.size > 0) {
    const upload = await uploadProductImage(imageFile);
    if (upload.error) {
      return { success: false, fieldErrors: { image: upload.error } };
    }
    imageUrl = upload.url ?? null;
  }

  const admin = createAdminClient();
  const { error } = await admin.from('products').insert({
    title: validData.title,
    category_id: validData.categoryId,
    condition: validData.condition,
    starting_price: validData.startingPrice,
    current_price: validData.startingPrice,
    bid_step: validData.bidStep,
    start_time: new Date(validData.startTime).toISOString(),
    end_time: new Date(validData.endTime).toISOString(),
    seller_id: validData.sellerId,
    approval_status: validData.approvalStatus as ApprovalStatus,
    description: validData.description || null,
    image_url: imageUrl,
    auction_status: 'upcoming',
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return {
      success: false,
      error: `Không thể thêm sản phẩm: ${error.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/products`);
  return {
    success: true,
    message: `Đã thêm sản phẩm "${validData.title}".`,
  };
}

export async function updateProductAction(
  formData: FormData,
): Promise<ProductActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  const raw = {
    id: String(formData.get('id') ?? ''),
    title: String(formData.get('title') ?? ''),
    categoryId: String(formData.get('categoryId') ?? ''),
    condition: String(formData.get('condition') ?? ''),
    startingPrice: Number(formData.get('startingPrice')),
    bidStep: Number(formData.get('bidStep')),
    startTime: String(formData.get('startTime') ?? ''),
    endTime: String(formData.get('endTime') ?? ''),
    sellerId: String(formData.get('sellerId') ?? ''),
    approvalStatus: String(formData.get('approvalStatus') ?? 'pending_review'),
    description: String(formData.get('description') ?? ''),
  };

  let validData: yup.InferType<typeof updateProductSchema>;
  try {
    validData = await updateProductSchema.validate(raw, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const updatePayload: {
    title: string;
    category_id: string;
    condition: string;
    starting_price: number;
    bid_step: number;
    start_time: string;
    end_time: string;
    seller_id: string;
    approval_status: string;
    description: string | null;
    image_url?: string;
    updated_at: string;
  } = {
    title: validData.title,
    category_id: validData.categoryId,
    condition: validData.condition,
    starting_price: validData.startingPrice,
    bid_step: validData.bidStep,
    start_time: new Date(validData.startTime).toISOString(),
    end_time: new Date(validData.endTime).toISOString(),
    seller_id: validData.sellerId,
    approval_status: validData.approvalStatus,
    description: validData.description || null,
    updated_at: new Date().toISOString(),
  };

  const imageFile = formData.get('image');
  if (imageFile instanceof File && imageFile.size > 0) {
    const upload = await uploadProductImage(imageFile);
    if (upload.error) {
      return { success: false, fieldErrors: { image: upload.error } };
    }
    if (upload.url) {
      updatePayload.image_url = upload.url;
    }
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('products')
    .update(updatePayload)
    .eq('id', validData.id);

  if (error) {
    return {
      success: false,
      error: `Không thể cập nhật sản phẩm: ${error.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/products`);
  return {
    success: true,
    message: `Đã cập nhật sản phẩm "${validData.title}".`,
  };
}

export async function reviewProductAction(input: {
  id: string;
  decision: 'approved' | 'rejected';
  rejectReason?: string;
}): Promise<ProductActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  let validData: yup.InferType<typeof reviewProductSchema>;
  try {
    validData = await reviewProductSchema.validate(input, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('products')
    .update({
      approval_status: validData.decision,
      reject_reason:
        validData.decision === 'rejected' ? validData.rejectReason : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', validData.id);

  if (error) {
    return {
      success: false,
      error: `Không thể kiểm duyệt sản phẩm: ${error.message}`,
    };
  }

  await sendProductReviewEmail({
    productId: validData.id,
    decision: validData.decision,
    rejectReason: validData.decision === 'rejected' ? validData.rejectReason : null,
  }).catch((mailErr) => {
    console.error('[products] sendProductReviewEmail error:', mailErr);
  });

  revalidatePath(`${ADMIN_BASE_PATH}/products`);
  return {
    success: true,
    message:
      validData.decision === 'approved'
        ? 'Đã phê duyệt sản phẩm được đăng đấu giá.'
        : 'Đã từ chối đăng sản phẩm.',
  };
}

export async function deleteProductsAction(input: {
  productIds: string[];
  reason: string;
}): Promise<ProductActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  let validData: yup.InferType<typeof deleteProductsSchema>;
  try {
    validData = await deleteProductsSchema.validate(input, {
      abortEarly: false,
    });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const now = new Date().toISOString();
  const admin = createAdminClient();
  const { error } = await admin
    .from('products')
    .update({
      deleted_at: now,
      delete_reason: validData.reason,
      updated_at: now,
    })
    .in('id', validData.productIds);

  if (error) {
    return {
      success: false,
      error: `Không thể chuyển sản phẩm vào thùng rác: ${error.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/products`);
  return {
    success: true,
    message: `Đã chuyển ${validData.productIds.length} sản phẩm vào thùng rác. Bạn có thể khôi phục lại bất cứ lúc nào.`,
  };
}

export async function restoreProductsAction(input: {
  productIds: string[];
}): Promise<ProductActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  let validData: yup.InferType<typeof restoreProductsSchema>;
  try {
    validData = await restoreProductsSchema.validate(input, {
      abortEarly: false,
    });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('products')
    .update({
      deleted_at: null,
      delete_reason: null,
      updated_at: new Date().toISOString(),
    })
    .in('id', validData.productIds);

  if (error) {
    return {
      success: false,
      error: `Không thể khôi phục sản phẩm: ${error.message}`,
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/products`);
  return {
    success: true,
    message: `Đã khôi phục ${validData.productIds.length} sản phẩm từ thùng rác.`,
  };
}

export async function permanentlyDeleteProductsAction(input: {
  productIds: string[];
}): Promise<ProductActionResult> {
  const auth = await assertAdmin();
  if (!auth.ok) return { success: false, error: auth.error };

  let validData: yup.InferType<typeof permanentlyDeleteProductsSchema>;
  try {
    validData = await permanentlyDeleteProductsSchema.validate(input, {
      abortEarly: false,
    });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      return { success: false, fieldErrors: mapYupErrors(err) };
    }
    return { success: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const uniqueIds = Array.from(new Set(validData.productIds));
  const admin = createAdminClient();

  // 1. Chỉ cho phép xóa vĩnh viễn sản phẩm đang ở trong thùng rác
  const { data: trashProducts, error: fetchError } = await admin
    .from('products')
    .select('id, title, deleted_at')
    .in('id', uniqueIds)
    .not('deleted_at', 'is', null);

  if (fetchError) {
    return {
      success: false,
      error: `Không thể kiểm tra sản phẩm: ${fetchError.message}`,
    };
  }

  if (!trashProducts || trashProducts.length === 0) {
    return {
      success: false,
      error: 'Không tìm thấy sản phẩm hợp lệ trong thùng rác để xóa vĩnh viễn.',
    };
  }

  const trashIds = trashProducts.map((item) => item.id);
  const titleMap = new Map(trashProducts.map((item) => [item.id, item.title]));

  // 2. Chặn xóa sản phẩm đã có lượt đấu giá (bids) hoặc đơn hàng (orders)
  const [bidsRes, ordersRes] = await Promise.all([
    admin.from('bids').select('product_id').in('product_id', trashIds),
    admin.from('orders').select('product_id').in('product_id', trashIds),
  ]);

  if (bidsRes.error) {
    return {
      success: false,
      error: `Không thể kiểm tra lịch sử đấu giá: ${bidsRes.error.message}`,
    };
  }

  if (ordersRes.error) {
    return {
      success: false,
      error: `Không thể kiểm tra đơn hàng liên quan: ${ordersRes.error.message}`,
    };
  }

  const bidRows = (bidsRes.data ?? []) as Array<{ product_id: string | null }>;
  const orderRows = (ordersRes.data ?? []) as Array<{
    product_id: string | null;
  }>;

  const blockedIds = new Set<string>();
  for (const row of bidRows) {
    if (row.product_id) blockedIds.add(row.product_id);
  }
  for (const row of orderRows) {
    if (row.product_id) blockedIds.add(row.product_id);
  }

  if (blockedIds.size > 0) {
    const blockedTitles = Array.from(blockedIds)
      .map((id) => `"${titleMap.get(id) ?? id}"`)
      .join(', ');

    return {
      success: false,
      error: `Không thể xóa vĩnh viễn vì đã phát sinh lượt đấu giá hoặc đơn hàng: ${blockedTitles}. Vui lòng giữ lại trong thùng rác.`,
    };
  }

  // 3. Dọn dữ liệu phụ thuộc (comments, auction_notifications) để tránh lỗi khóa ngoại
  const [deleteCommentsRes, deleteNotificationsRes] = await Promise.all([
    admin.from('comments').delete().in('product_id', trashIds),
    admin.from('auction_notifications').delete().in('product_id', trashIds),
  ]);

  if (deleteCommentsRes.error) {
    return {
      success: false,
      error: `Không thể xóa bình luận liên quan: ${deleteCommentsRes.error.message}`,
    };
  }

  if (deleteNotificationsRes.error) {
    return {
      success: false,
      error: `Không thể xóa thông báo đấu giá liên quan: ${deleteNotificationsRes.error.message}`,
    };
  }

  // 4. Xóa vĩnh viễn sản phẩm khỏi bảng products
  const { data: deletedRows, error: deleteError } = await admin
    .from('products')
    .delete()
    .in('id', trashIds)
    .not('deleted_at', 'is', null)
    .select('id');

  if (deleteError) {
    return {
      success: false,
      error: `Không thể xóa vĩnh viễn sản phẩm: ${deleteError.message}`,
    };
  }

  const deletedCount = deletedRows?.length ?? 0;
  if (deletedCount === 0) {
    return {
      success: false,
      error: 'Không có sản phẩm nào được xóa vĩnh viễn.',
    };
  }

  revalidatePath(`${ADMIN_BASE_PATH}/products`);
  return {
    success: true,
    message: `Đã xóa vĩnh viễn ${deletedCount} sản phẩm khỏi hệ thống.`,
  };
}