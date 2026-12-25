-- Danh mục hành chính 2 cấp (Tỉnh/Thành -> Phường/Xã, không còn Quận/Huyện từ 01/07/2025)
create table if not exists public.provinces (
  id text primary key,
  name text not null
);

create table if not exists public.wards (
  id text primary key,
  province_id text not null references public.provinces(id) on delete cascade,
  name text not null
);

create index if not exists idx_wards_province_id on public.wards(province_id);

-- RLS cho phép đọc công khai danh mục địa chính
alter table public.provinces enable row level security;
alter table public.wards enable row level security;

create policy "Anyone can read provinces"
  on public.provinces for select using (true);

create policy "Anyone can read wards"
  on public.wards for select using (true);

-- Bổ sung cột lưu thông tin giao hàng vào bảng orders (nếu chưa có)
alter table public.orders
  add column if not exists shipping_province_id text references public.provinces(id),
  add column if not exists shipping_ward_id text references public.wards(id),
  add column if not exists shipping_address text,
  add column if not exists shipping_phone text,
  add column if not exists shipping_note text,
  add column if not exists shipping_method text,
  add column if not exists shipping_fee bigint default 0;

-- Dữ liệu mẫu để test ngay
insert into public.provinces (id, name) values
  ('hn', 'TP. Hà Nội'),
  ('hcm', 'TP. Hồ Chí Minh'),
  ('dn', 'TP. Đà Nẵng')
on conflict (id) do nothing;

insert into public.wards (id, province_id, name) values
  ('hn-tu-liem', 'hn', 'Phường Từ Liêm'),
  ('hn-cau-giay', 'hn', 'Phường Cầu Giấy'),
  ('hcm-ben-nghe', 'hcm', 'Phường Bến Nghé'),
  ('hcm-ben-thanh', 'hcm', 'Phường Bến Thành'),
  ('dn-hai-chau', 'dn', 'Phường Hải Châu')
on conflict (id) do nothing;