import type { EnvKey } from './env.constant';

export interface GetEnvOptions {
  /** Giá trị mặc định nếu biến môi trường chưa được cấu hình */
  defaultValue?: string;
  /** Bắt buộc phải có giá trị (throw Error nếu thiếu) */
  required?: boolean;
}

/**
 * Đọc biến môi trường an toàn thay cho việc truy cập trực tiếp `process.env`.
 */
export function readEnvValue(key: EnvKey, options: GetEnvOptions = {}): string {
  const rawValue = process.env[key];
  const value = typeof rawValue === 'string' ? rawValue.trim() : '';

  if (value.length > 0) {
    return value;
  }

  if (options.defaultValue !== undefined) {
    return options.defaultValue;
  }

  if (options.required) {
    throw new Error(`[env] Thiếu biến môi trường bắt buộc: ${key}`);
  }

  return '';
}

/**
 * Kiểm tra biến môi trường có đang chạy ở môi trường production hay không.
 */
export function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}
