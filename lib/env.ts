import { z } from 'zod';

const supabasePublicEnvSchema = z.object({
  url: z.string().url('NEXT_PUBLIC_SUPABASE_URL phải là URL hợp lệ.'),
  publishableKey: z
    .string()
    .min(1, 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY không được để trống.'),
});

const supabaseSecretEnvSchema = z.object({
  secretKey: z.string().min(1, 'SUPABASE_SECRET_KEY không được để trống.'),
});

export interface SupabasePublicEnv {
  url: string;
  publishableKey: string;
}

export interface SupabaseSecretEnv {
  secretKey: string;
}

/**
 * Lazy getter cho biến môi trường Supabase public.
 * Validate bằng Zod khi được gọi (không throw lúc import file).
 */
export function getSupabasePublicEnv(): SupabasePublicEnv {
  const parsed = supabasePublicEnvSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
  });

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => issue.message).join(' ');
    throw new Error(`[env] Cấu hình Supabase public chưa hợp lệ: ${details}`);
  }

  return parsed.data;
}

/**
 * Lazy getter cho biến môi trường Supabase server-only.
 * Chỉ được phép gọi ở Server Component, Server Action hoặc Route Handler.
 */
export function getSupabaseSecretEnv(): SupabaseSecretEnv {
  if (typeof window !== 'undefined') {
    throw new Error('[env] Không được phép gọi getSupabaseSecretEnv() ở phía Client.');
  }

  const parsed = supabaseSecretEnvSchema.safeParse({
    secretKey: process.env.SUPABASE_SECRET_KEY ?? '',
  });

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => issue.message).join(' ');
    throw new Error(`[env] Cấu hình Supabase secret chưa hợp lệ: ${details}`);
  }

  return parsed.data;
}

const cloudinaryEnvSchema = z.object({
  cloudName: z.string().min(1, 'CLOUDINARY_CLOUD_NAME không được để trống.'),
  apiKey: z.string().min(1, 'CLOUDINARY_API_KEY không được để trống.'),
  apiSecret: z.string().min(1, 'CLOUDINARY_API_SECRET không được để trống.'),
});

export interface CloudinaryEnv {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

/**
 * Lazy getter cho biến môi trường Cloudinary (server-only).
 */
export function getCloudinaryEnv(): CloudinaryEnv {
  if (typeof window !== 'undefined') {
    throw new Error('[env] Không được phép gọi getCloudinaryEnv() ở phía Client.');
  }

  const parsed = cloudinaryEnvSchema.safeParse({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    apiKey: process.env.CLOUDINARY_API_KEY ?? '',
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
  });

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => issue.message).join(' ');
    throw new Error(`[env] Cấu hình Cloudinary chưa hợp lệ: ${details}`);
  }

  return parsed.data;
}
