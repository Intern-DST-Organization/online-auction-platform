import * as yup from 'yup';

export const checkoutCartSchema = yup.object({
  orderIds: yup
    .array()
    .of(yup.string().required())
    .min(1, 'Không có sản phẩm nào để thanh toán')
    .required('Không có sản phẩm nào để thanh toán'),
  paymentMethod: yup
    .string()
    .oneOf(['cash_office', 'bank_transfer'], 'Phải chọn hình thức thanh toán')
    .required('Phải chọn hình thức thanh toán'),
  bankName: yup.string().when('paymentMethod', {
    is: 'bank_transfer',
    then: (schema) => schema.trim().required('Trường này không được để trống'),
    otherwise: (schema) => schema.optional(),
  }),
  cardNumber: yup.string().when('paymentMethod', {
    is: 'bank_transfer',
    then: (schema) => schema.trim().required('Trường này không được để trống'),
    otherwise: (schema) => schema.optional(),
  }),
  orderNote: yup.string().max(1000, 'Ghi chú tối đa 1000 ký tự').optional(),
  agreedTerms: yup
    .boolean()
    .oneOf([true], 'Bạn phải đồng ý với các điều khoản mua hàng')
    .required('Bạn phải đồng ý với các điều khoản mua hàng'),
});