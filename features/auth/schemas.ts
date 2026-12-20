import { z } from 'zod';

export const adminLoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập email hoặc tên tài khoản.'),
  password: z
    .string()
    .min(1, 'Vui lòng nhập mật khẩu.'),
  rememberMe: z.boolean().optional().default(true),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
