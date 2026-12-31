-- Cho phép server-side service_role / sb_secret (auth.uid() IS NULL, từ Next.js Server Action đã xác thực buyer_id)
-- cập nhật order_status sang 'paid'/'completed' cho luồng thanh toán ảo,
-- trong khi vẫn chặn mọi request trực tiếp từ user thường (auth.uid() IS NOT NULL và không phải admin).
create or replace function public.prevent_non_admin_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.order_status is distinct from old.order_status
     and new.order_status in ('paid', 'completed')
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Chỉ quản trị viên mới có quyền xác nhận đơn hàng đã thanh toán.';
  end if;
  return new;
end;
$$;
