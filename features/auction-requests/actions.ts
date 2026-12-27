'use server';

import { revalidatePath } from 'next/cache';
import * as yup from 'yup';
import { getCloudinaryClient } from '@/lib/cloudinary';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from '@/types/common';
import { sellRequestSchema, type SellRequestInput } from './schemas';

async function uploadImagesToCloudinary(files: File[]): Promise<string[]> {
  if (files.length === 0) return [];
  const cloudinary = getCloudinaryClient();
  const urls: string[] = [];

  for (const file of files.slice(0, 5)) {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const dataUri = `data:${file.type || 'image/jpeg'};base64,${buffer.toString('base64')}`;

    const uploaded = await cloudinary.uploader.upload(dataUri, {
      folder: 'auctionhub/products',
      resource_type: 'image',
    });
    if (uploaded.secure_url) {
      urls.push(uploaded.secure_url);
    }
  }

  return urls;
}

export async function createSellRequestAction(
  formData: FormData,
): Promise<ActionResult<{ productId: string }>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Vui lòng đăng nhập để gửi yêu cầu đấu giá.' };
  }

  // Kiểm tra tài khoản bị khóa & độ tuổi >= 18
  const { data: profile } = await supabase
    .from('profiles')
    .select('date_of_birth, is_locked, locked_until')
    .eq('id', user.id)
    .single<{
      date_of_birth: string | null;
      is_locked: boolean;
      locked_until: string | null;
    }>();

  const isTemporarilyLocked =
    profile?.locked_until !== null &&
    profile?.locked_until !== undefined &&
    new Date(profile.locked_until) > new Date();

  if (profile?.is_locked || isTemporarilyLocked) {
    return {
      success: false,
      error: 'Tài khoản của bạn đang bị khóa, không thể gửi yêu cầu đăng bán.',
    };
  }

  const rawPayload = {
    title: String(formData.get('title') ?? ''),
    categoryId: String(formData.get('categoryId') ?? ''),
    startingPrice: Number(formData.get('startingPrice') ?? 0),
    bidStep: Number(formData.get('bidStep') ?? 0),
    description: String(formData.get('description') ?? ''),
    startTime: String(formData.get('startTime') ?? ''),
    endTime: String(formData.get('endTime') ?? ''),
  };

  let validated: SellRequestInput;
  try {
    validated = await sellRequestSchema.validate(rawPayload, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.inner) {
        const key = issue.path ?? 'form';
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      }
      return {
        success: false,
        error: 'Vui lòng kiểm tra lại thông tin sản phẩm.',
        fieldErrors,
      };
    }
    return { success: false, error: 'Dữ liệu sản phẩm không hợp lệ.' };
  }

  const files = formData
    .getAll('images')
    .filter((item): item is File => item instanceof File && item.size > 0);

  let uploadedUrls: string[] = [];
  if (files.length > 0) {
    try {
      uploadedUrls = await uploadImagesToCloudinary(files);
    } catch {
      return {
        success: false,
        error: 'Không thể tải ảnh lên Cloudinary. Vui lòng thử lại.',
      };
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('products')
    .insert({
      seller_id: user.id,
      category_id: validated.categoryId,
      title: validated.title,
      description: validated.description,
      starting_price: validated.startingPrice,
      current_price: validated.startingPrice,
      bid_step: validated.bidStep,
      start_time: new Date(validated.startTime).toISOString(),
      end_time: new Date(validated.endTime).toISOString(),
      approval_status: 'pending_review',
      image_url: uploadedUrls[0] ?? null,
    } as never)
    .select('id')
    .single<{ id: string }>();

  if (insertError || !inserted) {
    return {
      success: false,
      error: insertError?.message || 'Không thể gửi yêu cầu đấu giá. Vui lòng thử lại.',
    };
  }

  revalidatePath('/ctrl-7x9k2m/products');
  return { success: true, data: { productId: inserted.id } };
}
