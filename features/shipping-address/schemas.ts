import * as yup from 'yup';

// Bắt đầu bằng 0 hoặc +84, sau đó đủ 9 chữ số (tổng 10 chữ số nếu tính 0; không tính +84)
export const VN_PHONE_REGEX = /^(?:\+84|0)\d{9}$/;

export const shippingAddressSchema = yup.object({
  provinceId: yup.string().trim().required('Vui lòng chọn Tỉnh / Thành phố'),
  wardId: yup.string().trim().required('Vui lòng chọn Phường / Xã'),
  address: yup
    .string()
    .trim()
    .required('Vui lòng nhập địa chỉ cụ thể')
    .max(255, 'Địa chỉ tối đa 255 ký tự'),
  phone: yup
    .string()
    .trim()
    .required('Vui lòng nhập số điện thoại di động')
    .max(15, 'Số điện thoại tối đa 15 ký tự')
    .matches(
      VN_PHONE_REGEX,
      'Số điện thoại phải bắt đầu bằng 0 hoặc +84 và đủ 10 chữ số (không tính +84)'
    ),
  deliveryNote: yup
    .string()
    .trim()
    .max(255, 'Hướng dẫn giao hàng tối đa 255 ký tự')
    .optional(),
  shippingMethod: yup
    .string()
    .oneOf(['standard', 'express'], 'Vui lòng chọn hình thức giao hàng')
    .required('Vui lòng chọn hình thức giao hàng'),
});