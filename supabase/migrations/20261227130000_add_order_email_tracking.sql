-- Track automated email notifications for orders (idempotency & audit)
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS confirmation_email_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS invoice_email_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS email_last_error text;

COMMENT ON COLUMN public.orders.confirmation_email_sent_at IS
  'Thời điểm đã gửi email xác nhận thắng đấu giá (pending_payment)';
COMMENT ON COLUMN public.orders.invoice_email_sent_at IS
  'Thời điểm đã gửi email hóa đơn điện tử PDF (paid/completed)';
COMMENT ON COLUMN public.orders.email_last_error IS
  'Lỗi gần nhất nếu quá trình gửi email tự động thất bại';
