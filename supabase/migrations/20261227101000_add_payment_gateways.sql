-- ============================================================================
-- Migration: Bảng quản lý cổng thanh toán (Payment Gateways)
-- ============================================================================

create table if not exists public.payment_gateways (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  subtitle text not null default '',
  gateway_type text not null default 'online_qr'
    check (gateway_type in ('online_qr', 'ewallet', 'card_gateway', 'offline')),
  environment text not null default 'sandbox'
    check (environment in ('production', 'sandbox', 'offline')),
  connection_status text not null default 'untested'
    check (connection_status in ('connected', 'untested', 'no_api')),
  status text not null default 'inactive'
    check (status in ('active', 'inactive', 'unconfigured')),
  is_enabled boolean not null default false,
  display_order integer not null default 1,
  description text not null default '',
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payment_gateways_enabled_order
  on public.payment_gateways(is_enabled, display_order asc);

create trigger trg_payment_gateways_updated_at
  before update on public.payment_gateways
  for each row execute function public.set_updated_at();

-- Bật RLS
alter table public.payment_gateways enable row level security;

-- Public/User chỉ xem được các cổng đang bật và hoạt động
create policy "payment_gateways_select_active"
  on public.payment_gateways for select
  using ((is_enabled = true and status = 'active') or public.is_admin());

-- Chỉ Admin mới được thêm/sửa/xóa cổng thanh toán
create policy "payment_gateways_admin_insert"
  on public.payment_gateways for insert
  with check (public.is_admin());

create policy "payment_gateways_admin_update"
  on public.payment_gateways for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "payment_gateways_admin_delete"
  on public.payment_gateways for delete
  using (public.is_admin());

-- Seed 5 cổng thanh toán mặc định
insert into public.payment_gateways (
  code,
  name,
  subtitle,
  gateway_type,
  environment,
  connection_status,
  status,
  is_enabled,
  display_order,
  description
) values
  (
    'vietqr',
    'Chuyển khoản VietQR',
    'Online QR / NAPAS 24/7',
    'online_qr',
    'production',
    'connected',
    'active',
    true,
    1,
    'Quét mã QR chuyển khoản nhanh 24/7 qua mọi ứng dụng ngân hàng.'
  ),
  (
    'momo',
    'Ví điện tử MoMo',
    'Ví điện tử',
    'ewallet',
    'sandbox',
    'connected',
    'active',
    true,
    2,
    'Thanh toán tức thì bằng ứng dụng Ví MoMo trên điện thoại.'
  ),
  (
    'vnpay',
    'Cổng thanh toán VNPay',
    'ATM / QR / Visa-Master',
    'card_gateway',
    'sandbox',
    'untested',
    'inactive',
    false,
    3,
    'Hỗ trợ thẻ ATM nội địa, thẻ quốc tế Visa/Mastercard và VNPay-QR.'
  ),
  (
    'payos',
    'PayOS',
    'VietQR đối soát tự động',
    'online_qr',
    'sandbox',
    'untested',
    'unconfigured',
    false,
    4,
    'Tự động đối soát giao dịch VietQR tức thì qua Webhook.'
  ),
  (
    'cash_office',
    'Thanh toán trực tiếp tại quầy',
    'Offline / Tiền mặt',
    'offline',
    'offline',
    'no_api',
    'active',
    true,
    5,
    'Thanh toán tiền mặt hoặc quét thẻ trực tiếp khi nhận tài sản tại văn phòng AuctionHub.'
  )
on conflict (code) do nothing;
