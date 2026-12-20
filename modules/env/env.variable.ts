import { ENV_KEYS, type EnvKey, type PublicEnvKey } from './env.constant';
import { readEnvValue, type GetEnvOptions } from './env.util';

export interface PublicEnvConfig {
  appUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export interface ServerEnvConfig extends PublicEnvConfig {
  supabaseServiceRoleKey: string;
  nodeEnv: string;
}

/**
 * Lấy giá trị của một biến môi trường theo key chuẩn.
 * Thay thế cho việc gọi trực tiếp `process.env.*`.
 */
export function getEnv(key: EnvKey, options?: GetEnvOptions): string {
  return readEnvValue(key, options);
}

/**
 * Lấy tập biến môi trường public (an toàn để dùng ở cả Client và Server).
 */
export function getPublicEnv(): PublicEnvConfig {
  return {
    appUrl: readEnvValue(ENV_KEYS.APP_URL, { defaultValue: 'http://localhost:3000' }),
    supabaseUrl: readEnvValue(ENV_KEYS.SUPABASE_URL),
    supabaseAnonKey: readEnvValue(ENV_KEYS.SUPABASE_ANON_KEY),
  };
}

/**
 * Lấy tập biến môi trường server-only.
 * Chỉ gọi trong Server Component, Server Action hoặc Route Handler.
 */
export function getServerEnv(): ServerEnvConfig {
  if (typeof window !== 'undefined') {
    throw new Error('[env] Không được phép gọi getServerEnv() ở phía Client.');
  }

  return {
    ...getPublicEnv(),
    supabaseServiceRoleKey: readEnvValue(ENV_KEYS.SUPABASE_SERVICE_ROLE_KEY),
    nodeEnv: readEnvValue(ENV_KEYS.NODE_ENV, { defaultValue: 'development' }),
  };
}

export type { PublicEnvKey };
