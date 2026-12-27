-- ============================================================================
-- Migration: Bảng Quản lý mẫu thông báo & tài liệu (Notification Templates)
-- ============================================================================

create table if not exists public.notification_templates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  template_type text not null default 'email'
    check (template_type in ('email', 'invoice_pdf', 'in_app', 'legal_doc')),
  trigger_event text not null default '',
  variables_count integer not null default 0,
  content text not null default '',
  status text not null default 'draft'
    check (status in ('active', 'draft', 'inactive')),
  updated_by text not null default 'Admin',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notification_templates_type_status
  on public.notification_templates(template_type, status);

create trigger trg_notification_templates_updated_at
  before update on public.notification_templates
  for each row execute function public.set_updated_at();

alter table public.notification_templates enable row level security;

create policy "notification_templates_admin_all"
  on public.notification_templates for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.notification_templates (
  code,
  name,
  template_type,
  trigger_event,
  variables_count,
  content,
  status,
  updated_by
) values
  (
    'auction_won_payment',
    'Thông báo thắng đấu giá & nhắc thanh toán',
    'email',
    'Khi phiên kết thúc có người thắng',
    9,
    'Xin chào {{buyer_name}}, chúc mừng bạn đã thắng phiên đấu giá {{product_title}} với giá {{winning_price}}. Vui lòng thanh toán trước {{payment_deadline}}.',
    'active',
    'Admin'
  ),
  (
    'invoice_order_pdf',
    'Hóa đơn điện tử thắng đấu giá',
    'invoice_pdf',
    'Khi đơn hàng chuyển đã thanh toán',
    12,
    'HÓA ĐƠN ĐIỆN TỬ #{{order_code}} - Người mua: {{buyer_name}} - Sản phẩm: {{product_title}} - Tổng thanh toán: {{total_amount}}.',
    'active',
    'Admin'
  ),
  (
    'auth_reset_password',
    'Xác nhận đặt lại mật khẩu',
    'email',
    'Khi yêu cầu khôi phục mật khẩu',
    4,
    'Xin chào {{username}}, bấm vào liên kết sau để đặt lại mật khẩu tài khoản AuctionHub: {{reset_link}}.',
    'active',
    'Admin'
  ),
  (
    'deposit_confirmed',
    'Xác nhận hoàn tất đặt cọc',
    'email',
    'Khi hệ thống nhận tiền cọc',
    7,
    'Hệ thống đã ghi nhận khoản đặt cọc {{deposit_amount}} cho phiên {{product_title}}.',
    'active',
    'Admin'
  ),
  (
    'deposit_refund_pdf',
    'Biên nhận hoàn tiền / giải phóng cọc',
    'invoice_pdf',
    'Khi kết thúc phiên (người thua)',
    8,
    'BIÊN NHẬN HOÀN CỌC - Thành viên: {{user_name}} - Số tiền hoàn: {{refund_amount}}.',
    'draft',
    'Admin'
  ),
  (
    'payment_deadline_reminder',
    'Nhắc sắp hết hạn thanh toán',
    'in_app',
    'Trước hạn thanh toán',
    5,
    'Đơn hàng {{order_code}} sắp hết hạn thanh toán. Vui lòng hoàn tất ngay để giữ đơn.',
    'active',
    'Admin'
  ),
  (
    'asset_handover_doc',
    'Biên bản xác nhận bàn giao tài sản',
    'legal_doc',
    'Khi hoàn tất giao nhận',
    10,
    'BIÊN BẢN BÀN GIAO TÀI SẢN - Bên giao: {{seller_name}} - Bên nhận: {{buyer_name}} - Tài sản: {{product_title}}.',
    'inactive',
    'Admin'
  )
on conflict (code) do nothing;
