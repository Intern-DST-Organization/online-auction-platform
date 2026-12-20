/**
 * Danh sách tên biến môi trường chuẩn của dự án.
 * Khi thêm/sửa biến môi trường, cập nhật tại đây và đồng bộ với `.env.example`.
 */
export const PUBLIC_ENV_KEYS = {
  APP_URL: 'NEXT_PUBLIC_APP_URL',
  SUPABASE_URL: 'NEXT_PUBLIC_SUPABASE_URL',
  SUPABASE_ANON_KEY: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
} as const;

export const SERVER_ENV_KEYS = {
  SUPABASE_SERVICE_ROLE_KEY: 'SUPABASE_SERVICE_ROLE_KEY',
  NODE_ENV: 'NODE_ENV',
} as const;

export const ENV_KEYS = {
  ...PUBLIC_ENV_KEYS,
  ...SERVER_ENV_KEYS,
} as const;

export type PublicEnvKey = (typeof PUBLIC_ENV_KEYS)[keyof typeof PUBLIC_ENV_KEYS];
export type ServerEnvKey = (typeof SERVER_ENV_KEYS)[keyof typeof SERVER_ENV_KEYS];
export type EnvKey = (typeof ENV_KEYS)[keyof typeof ENV_KEYS];
