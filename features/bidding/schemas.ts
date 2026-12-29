import * as yup from "yup";

export interface BidValidationContext {
  currentPrice: number;
  startingPrice: number;
  bidStep: number;
}

export function createPlaceBidSchema(ctx: BidValidationContext) {
  const minValidBid = ctx.currentPrice + ctx.bidStep;

  return yup.object({
    bidAmount: yup
      .number()
      .typeError("Giá đấu giá phải là số nguyên dương")
      .required("Giá đấu giá phải là số nguyên dương")
      .integer("Giá đấu giá phải là số nguyên dương")
      .positive("Giá đấu giá phải là số nguyên dương")
      .min(
        minValidBid,
        "Giá đấu giá phải lớn hơn hoặc bằng giá hiện tại + Bước giá"
      )
      .test(
        "is-bid-step-multiple",
        "Giá đấu giá phải là bội số của bước giá",
        (value) => {
          if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
            return true; // Để rule positive/integer báo lỗi trước
          }
          return (value - ctx.startingPrice) % ctx.bidStep === 0;
        }
      ),
  });
}