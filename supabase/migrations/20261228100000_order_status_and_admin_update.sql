-- ============================================================================
-- Migration: Hoàn thiện cột đơn hàng, chuẩn hóa CHECK constraint order_status
-- và bổ sung RLS policy cho phép Buyer cập nhật thông tin đơn chờ thanh toán,
-- Admin cập nhật trạng thái thanh toán thủ công (Đã thanh toán / Chưa thanh toán).
-- ============================================================================

-- 1. Bổ sung các cột thanh toán còn thiếu trên bảng public.orders (nếu chưa có)
alter table public.orders
  add column if not exists service_fee bigint,
  add column if not exists total_amount bigint,
  add column if not exists payment_method text,
  add column if not exists order_note text,
  add column if not exists paid_at timestamptz;

comment on column public.orders.service_fee is
  'Phí dịch vụ của đơn hàng (VND)';
comment on column public.orders.total_amount is
  'Tổng số tiền thanh toán của đơn hàng (VND)';
comment on column public.orders.payment_method is
  'Mã phương thức thanh toán người mua đã chọn';
comment on column public.orders.order_note is
  'Ghi chú đơn hàng do người mua nhập khi tạo đơn thanh toán';
comment on column public.orders.paid_at is
  'Thời điểm đơn hàng được xác nhận đã thanh toán';

-- 2. Bỏ CHECK constraint cũ trên payment_method (nếu có) để hỗ trợ động mọi cổng từ bảng payment_gateways
alter table public.orders
  drop constraint if exists orders_payment_method_check;

-- 3. Mở rộng CHECK constraint cho order_status để tương thích cả 'paid' và 'completed'
alter table public.orders
  drop constraint if exists orders_order_status_check;

alter table public.orders
  add constraint orders_order_status_check
  check (order_status in ('pending_payment', 'paid', 'completed', 'expired', 'failed'));

-- 3. Trigger ngăn người dùng thường tự đổi order_status sang trạng thái đã thanh toán
create or replace function public.prevent_non_admin_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.order_status is distinct from old.order_status
     and new.order_status in ('paid', 'completed')
     and not public.is_admin() then
    raise exception 'Chỉ quản trị viên mới có quyền xác nhận đơn hàng đã thanh toán.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_prevent_non_admin_status_change on public.orders;
create trigger trg_orders_prevent_non_admin_status_change
  before update on public.orders
  for each row execute function public.prevent_non_admin_order_status_change();

-- 4. RLS policies UPDATE cho public.orders
drop policy if exists "orders_update_buyer_pending" on public.orders;
create policy "orders_update_buyer_pending"
  on public.orders for update
  using (
    (select auth.uid()) = buyer_id
    and order_status = 'pending_payment'
  )
  with check (
    (select auth.uid()) = buyer_id
    and order_status = 'pending_payment'
  );

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());
