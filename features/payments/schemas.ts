import * as yup from 'yup';

export const paymentGatewaySchema = yup.object({
  id: yup.string().optional(),
  code: yup
    .string()
    .trim()
    .matches(/^[a-z0-9_]+$/, 'Mã cổng chỉ gồm chữ thường, số và dấu gạch dưới.')
    .required('Vui lòng nhập mã cổng thanh toán.'),
  name: yup.string().trim().required('Vui lòng nhập tên cổng thanh toán.'),
  subtitle: yup.string().trim().default(''),
  gatewayType: yup
    .string()
    .oneOf(['online_qr', 'ewallet', 'card_gateway', 'offline'])
    .required('Vui lòng chọn loại hình.'),
  environment: yup
    .string()
    .oneOf(['production', 'sandbox', 'offline'])
    .required('Vui lòng chọn môi trường.'),
  connectionStatus: yup
    .string()
    .oneOf(['connected', 'untested', 'no_api'])
    .default('untested'),
  status: yup
    .string()
    .oneOf(['active', 'inactive', 'unconfigured'])
    .required('Vui lòng chọn trạng thái.'),
  isEnabled: yup.boolean().default(false),
  displayOrder: yup
    .number()
    .integer('Thứ tự phải là số nguyên.')
    .min(1, 'Thứ tự tối thiểu là 1.')
    .required('Vui lòng nhập thứ tự hiển thị.'),
  description: yup.string().trim().default(''),
});

export type PaymentGatewayInput = yup.InferType<typeof paymentGatewaySchema>;
