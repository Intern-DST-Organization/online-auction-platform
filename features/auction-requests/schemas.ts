import * as yup from 'yup';

export const sellRequestSchema = yup.object({
  title: yup
    .string()
    .trim()
    .min(3, 'Tên sản phẩm phải có ít nhất 3 ký tự.')
    .max(200, 'Tên sản phẩm tối đa 200 ký tự.')
    .required('Vui lòng nhập tên sản phẩm.'),
  categoryId: yup
    .string()
    .required('Vui lòng chọn chủng loại sản phẩm.'),
  startingPrice: yup
    .number()
    .typeError('Giá ban đầu phải là số.')
    .integer('Giá ban đầu phải là số nguyên.')
    .moreThan(0, 'Giá ban đầu phải lớn hơn 0.')
    .required('Vui lòng nhập giá ban đầu.'),
  bidStep: yup
    .number()
    .typeError('Bước giá phải là số.')
    .integer('Bước giá phải là số nguyên.')
    .moreThan(0, 'Bước giá phải lớn hơn 0.')
    .required('Vui lòng chọn bước giá.'),
  description: yup
    .string()
    .trim()
    .min(10, 'Thông tin chi tiết tối thiểu 10 ký tự.')
    .max(3000, 'Thông tin chi tiết tối đa 3000 ký tự.')
    .required('Vui lòng nhập thông tin chi tiết / mô tả tình trạng.'),
  startTime: yup
    .string()
    .required('Vui lòng chọn thời gian bắt đầu dự kiến.')
    .test('future-start', 'Thời gian bắt đầu phải từ thời điểm hiện tại trở đi.', (val) => {
      if (!val) return false;
      return new Date(val).getTime() >= Date.now() - 60_000;
    }),
  endTime: yup
    .string()
    .required('Vui lòng chọn thời gian kết thúc dự kiến.')
    .test('after-start', 'Thời gian kết thúc phải sau thời gian bắt đầu.', function (val) {
      const { startTime } = this.parent as { startTime?: string };
      if (!val || !startTime) return false;
      return new Date(val).getTime() > new Date(startTime).getTime();
    }),
});

export type SellRequestInput = yup.InferType<typeof sellRequestSchema>;
