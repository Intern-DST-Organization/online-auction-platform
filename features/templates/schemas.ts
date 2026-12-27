import * as yup from 'yup';

export const notificationTemplateSchema = yup.object({
  id: yup.string().optional(),
  code: yup
    .string()
    .trim()
    .matches(/^[a-z0-9_]+$/, 'Mã template chỉ gồm chữ thường, số và dấu gạch dưới.')
    .required('Vui lòng nhập mã template.'),
  name: yup.string().trim().required('Vui lòng nhập tên mẫu.'),
  templateType: yup
    .string()
    .oneOf(['email', 'invoice_pdf', 'in_app', 'legal_doc'])
    .required('Vui lòng chọn loại mẫu.'),
  triggerEvent: yup.string().trim().required('Vui lòng nhập sự kiện kích hoạt.'),
  variablesCount: yup
    .number()
    .integer('Số biến phải là số nguyên.')
    .min(0, 'Số biến không được âm.')
    .default(0),
  content: yup.string().trim().required('Vui lòng nhập nội dung mẫu.'),
  status: yup
    .string()
    .oneOf(['active', 'draft', 'inactive'])
    .required('Vui lòng chọn trạng thái.'),
});

export type NotificationTemplateInput = yup.InferType<typeof notificationTemplateSchema>;
