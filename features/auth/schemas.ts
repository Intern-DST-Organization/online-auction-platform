import * as yup from 'yup';

export const adminLoginSchema = yup.object({
  identifier: yup
    .string()
    .trim()
    .required('Vui lòng nhập email hoặc tên tài khoản.'),
  password: yup
    .string()
    .required('Vui lòng nhập mật khẩu.'),
  rememberMe: yup.boolean().default(true),
});

export type AdminLoginInput = yup.InferType<typeof adminLoginSchema>;

export const userLoginSchema = yup.object({
  identifier: yup
    .string()
    .trim()
    .required('Vui lòng nhập email hoặc tên đăng nhập.'),
  password: yup
    .string()
    .required('Vui lòng nhập mật khẩu.'),
  rememberMe: yup.boolean().default(true),
});

export type UserLoginInput = yup.InferType<typeof userLoginSchema>;
