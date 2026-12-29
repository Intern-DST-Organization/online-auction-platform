import * as yup from "yup";

export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,20}$/;

export interface ProfileData {
  username: string;
  fullName: string;
  email: string;
  dateOfBirth: string; // YYYY-MM-DD
  idCard: string;
  phone: string;
  address: string;
  memberSince: string;
  avatarUrl?: string;
}

export interface ProfileFormValues {
  fullName: string;
  email: string;
  dateOfBirth: string;
  idCard: string;
  phone: string;
  address: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export const profileSchema = yup.object({
  fullName: yup
    .string()
    .trim()
    .required("Vui lòng nhập họ tên"),
  email: yup
    .string()
    .trim()
    .required("Vui lòng nhập email")
    .email("Email không đúng định dạng"),
  dateOfBirth: yup
    .string()
    .required("Vui lòng chọn ngày sinh"),
  idCard: yup
    .string()
    .trim()
    .required("Vui lòng nhập CMND / CCCD")
    .matches(/^(\d{9}|\d{12})$/, "CMND / CCCD phải gồm 9 hoặc 12 chữ số"),
  phone: yup
    .string()
    .trim()
    .required("Vui lòng nhập số điện thoại")
    .matches(/^0\d{9}$/, "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0"),
  address: yup
    .string()
    .trim()
    .required("Vui lòng nhập địa chỉ"),

  currentPassword: yup.string().when("newPassword", {
    is: (val: string) => Boolean(val && val.length > 0),
    then: (schema) => schema.required("Vui lòng nhập mật khẩu hiện tại"),
    otherwise: (schema) => schema.notRequired(),
  }),
  newPassword: yup
    .string()
    .test(
      "password-rules",
      "Mật khẩu từ 8–20 ký tự, có ít nhất 1 chữ cái và 1 chữ số",
      (value) => !value || PASSWORD_REGEX.test(value)
    )
    .test(
      "not-same-as-current",
      "Mật khẩu mới phải khác mật khẩu hiện tại",
      function (value) {
        if (!value || !this.parent.currentPassword) return true;
        return value !== this.parent.currentPassword;
      }
    ),
  confirmPassword: yup.string().when("newPassword", {
    is: (val: string) => Boolean(val && val.length > 0),
    then: (schema) =>
      schema
        .required("Vui lòng xác nhận mật khẩu mới")
        .oneOf([yup.ref("newPassword")], "Mật khẩu xác nhận không khớp"),
    otherwise: (schema) => schema.notRequired(),
  }),
});