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

function isAtLeast18YearsOld(dateStr: string | undefined): boolean {
  if (!dateStr) return false;
  const dob = new Date(dateStr);
  if (Number.isNaN(dob.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 18;
}

export const registerSchema = yup.object({
  fullName: yup
    .string()
    .trim()
    .required('Vui lòng nhập họ và tên.'),
  username: yup
    .string()
    .trim()
    .min(4, 'Tên đăng nhập phải từ 4 đến 20 ký tự.')
    .max(20, 'Tên đăng nhập phải từ 4 đến 20 ký tự.')
    .required('Vui lòng nhập tên đăng nhập.'),
  email: yup
    .string()
    .trim()
    .max(255, 'Email tối đa 255 ký tự.')
    .email('Email không đúng định dạng.')
    .required('Vui lòng nhập email.'),
  dateOfBirth: yup
    .string()
    .required('Vui lòng chọn ngày sinh.')
    .test('age-18', 'Bạn phải đủ 18 tuổi trở lên để tham gia đấu giá.', isAtLeast18YearsOld),
  phone: yup
    .string()
    .trim()
    .matches(/^0\d{8,10}$/, 'Số điện thoại không hợp lệ (ví dụ: 0912345678).')
    .required('Vui lòng nhập số điện thoại.'),
  nationalId: yup
    .string()
    .trim()
    .matches(/^\d{9,12}$/, 'CMND/CCCD phải gồm 9 đến 12 chữ số.')
    .required('Vui lòng nhập CMND/CCCD.'),
  address: yup
    .string()
    .trim()
    .required('Vui lòng nhập địa chỉ.'),
  password: yup
    .string()
    .min(6, 'Mật khẩu phải có ít nhất 6 ký tự.')
    .required('Vui lòng nhập mật khẩu.'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Mật khẩu nhập lại không khớp.')
    .required('Vui lòng nhập lại mật khẩu.'),
  agreeTerms: yup
    .boolean()
    .oneOf([true], 'Bạn phải đồng ý với điều khoản của website.')
    .required('Bạn phải đồng ý với điều khoản của website.'),
});

export type RegisterInput = yup.InferType<typeof registerSchema>;

export const forgotPasswordSchema = yup.object({
  username: yup
    .string()
    .trim()
    .required('Vui lòng nhập tên tài khoản.'),
  email: yup
    .string()
    .trim()
    .max(255, 'Email tối đa 255 ký tự.')
    .email('Email không đúng định dạng.')
    .required('Vui lòng nhập email.'),
});

export type ForgotPasswordInput = yup.InferType<typeof forgotPasswordSchema>;

export const resetPasswordSchema = yup.object({
  password: yup
    .string()
    .min(8, 'Mật khẩu phải có tối thiểu 8 ký tự.')
    .matches(/[a-z]/, 'Mật khẩu phải có chữ thường.')
    .matches(/[A-Z]/, 'Mật khẩu phải có chữ hoa.')
    .matches(/\d/, 'Mật khẩu phải có ít nhất 1 chữ số.')
    .matches(/[^A-Za-z0-9]/, 'Mật khẩu phải có ít nhất 1 ký tự đặc biệt.')
    .required('Vui lòng nhập mật khẩu mới.'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Mật khẩu xác nhận không khớp.')
    .required('Vui lòng nhập lại mật khẩu mới.'),
});

export type ResetPasswordInput = yup.InferType<typeof resetPasswordSchema>;
