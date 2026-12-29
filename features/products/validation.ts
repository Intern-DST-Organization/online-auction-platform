import * as yup from 'yup';

export const productFilterSchema = yup.object({
  title: yup
    .string()
    .trim()
    .max(100, 'Tên sản phẩm tối đa 100 ký tự.')
    .default(''),
  categoryId: yup.string().trim().default('all'),
  sellerName: yup
    .string()
    .trim()
    .max(100, 'Tên người đăng tối đa 100 ký tự.')
    .default(''),
  priceRange: yup
    .string()
    .oneOf(['all', 'under_10m', '10m_to_50m', '50m_to_100m', 'over_100m'])
    .default('all'),
  condition: yup.string().trim().default('all'),
});

export const createProductSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required('Vui lòng nhập tên sản phẩm.')
    .min(3, 'Tên sản phẩm tối thiểu 3 ký tự.')
    .max(200, 'Tên sản phẩm tối đa 200 ký tự.'),
  categoryId: yup.string().trim().required('Vui lòng chọn chủng loại.'),
  condition: yup.string().trim().required('Vui lòng chọn tình trạng.'),
  startingPrice: yup
    .number()
    .typeError('Giá khởi điểm phải là số.')
    .required('Vui lòng nhập giá khởi điểm.')
    .min(1000, 'Giá khởi điểm tối thiểu 1.000 đ.'),
  bidStep: yup
    .number()
    .typeError('Bước giá tối thiểu phải là số.')
    .required('Vui lòng nhập bước giá tối thiểu.')
    .min(1000, 'Bước giá tối thiểu 1.000 đ.'),
  startTime: yup
    .string()
    .trim()
    .required('Vui lòng chọn thời gian bắt đầu.')
    .test('valid-start', 'Thời gian bắt đầu không hợp lệ.', (value) => {
      if (!value) return false;
      return !Number.isNaN(new Date(value).getTime());
    }),
  endTime: yup
    .string()
    .trim()
    .required('Vui lòng chọn thời gian kết thúc.')
    .test('valid-end', 'Thời gian kết thúc không hợp lệ.', (value) => {
      if (!value) return false;
      return !Number.isNaN(new Date(value).getTime());
    })
    .test(
      'after-start',
      'Thời gian kết thúc phải sau thời gian bắt đầu.',
      function (value) {
        const { startTime } = this.parent as { startTime?: string };
        if (!value || !startTime) return true;
        const start = new Date(startTime).getTime();
        const end = new Date(value).getTime();
        if (Number.isNaN(start) || Number.isNaN(end)) return true;
        return end > start;
      },
    ),
  sellerId: yup.string().trim().required('Vui lòng chọn người đăng.'),
  approvalStatus: yup
    .string()
    .oneOf(['pending_review', 'approved', 'rejected', 'cancelled'])
    .required('Vui lòng chọn trạng thái duyệt.'),
  description: yup
    .string()
    .trim()
    .max(2000, 'Mô tả chi tiết tối đa 2000 ký tự.')
    .default(''),
});

export const updateProductSchema = createProductSchema.shape({
  id: yup.string().trim().required('Thiếu mã sản phẩm.'),
});

export const reviewProductSchema = yup.object({
  id: yup.string().trim().required('Thiếu mã sản phẩm.'),
  decision: yup
    .string()
    .oneOf(['approved', 'rejected'])
    .required('Quyết định duyệt không hợp lệ.'),
  rejectReason: yup
    .string()
    .trim()
    .when('decision', {
      is: 'rejected',
      then: (schema) =>
        schema
          .required('Vui lòng nhập lý do không duyệt.')
          .min(5, 'Lý do không duyệt tối thiểu 5 ký tự.')
          .max(500, 'Lý do không duyệt tối đa 500 ký tự.'),
      otherwise: (schema) => schema.max(500).default(''),
    }),
});

export const deleteProductsSchema = yup.object({
  productIds: yup
    .array()
    .of(yup.string().required())
    .min(1, 'Vui lòng chọn ít nhất 1 sản phẩm để xóa.')
    .required(),
  reason: yup
    .string()
    .trim()
    .required('Vui lòng nhập lý do xóa sản phẩm.')
    .min(5, 'Lý do xóa tối thiểu 5 ký tự.')
    .max(500, 'Lý do xóa tối đa 500 ký tự.'),
});

export const restoreProductsSchema = yup.object({
  productIds: yup
    .array()
    .of(yup.string().required())
    .min(1, 'Vui lòng chọn ít nhất 1 sản phẩm để khôi phục.')
    .required(),
});