import * as yup from "yup";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const auctionFilterSchema = yup.object({
  dateFrom: yup
    .string()
    .default("")
    .test("valid-date-from", "Ngày bắt đầu không hợp lệ.", (value) => {
      if (!value) return true;
      if (!DATE_REGEX.test(value)) return false;
      const date = new Date(`${value}T00:00:00`);
      return !Number.isNaN(date.getTime());
    }),
  dateTo: yup
    .string()
    .default("")
    .test("valid-date-to", "Ngày kết thúc không hợp lệ.", (value) => {
      if (!value) return true;
      if (!DATE_REGEX.test(value)) return false;
      const date = new Date(`${value}T00:00:00`);
      return !Number.isNaN(date.getTime());
    })
    .test(
      "date-range-order",
      "Đến ngày phải lớn hơn hoặc bằng Từ ngày.",
      function (value) {
        const { dateFrom } = this.parent as { dateFrom?: string };
        if (!dateFrom || !value) return true;
        return value >= dateFrom;
      }
    ),
});