-- ============================================================================
-- Migration khởi tạo schema cho Online Auction Platform (C2C)
-- Bám sát docs/BUSINESS_LOGIC.md & docs/DECISIONS.md
-- ============================================================================

-- 1. Trigger cập nhật updated_at tự động
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Bảng profiles (mở rộng từ auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  full_name text,
  phone text,        -- BẮT BUỘC kiểu text để giữ số 0 đầu (BR-VAL)
  national_id text,  -- BẮT BUỘC kiểu text để giữ số 0 đầu (BR-VAL)
  date_of_birth date,
  address text,
  is_locked boolean not null default false,
  locked_until timestamptz,
  lock_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Helper phân quyền admin (security definer + search_path = '' để tránh đệ quy RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

-- Trigger tự động tạo profile khi user đăng ký (KHÔNG đọc role từ raw_user_meta_data)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'user');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger chặn user thường tự đổi cột role
create or replace function public.prevent_role_self_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Không có quyền thay đổi vai trò tài khoản.';
  end if;
  return new;
end;
$$;

create trigger trg_profiles_prevent_role_update
  before update on public.profiles
  for each row execute function public.prevent_role_self_update();

-- 3. Bảng categories
-- [TBD: DEC-10 / BR-ADM-10] CRUD danh mục sản phẩm bởi Admin
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- 4. Bảng products (sản phẩm đấu giá)
create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  description text not null,
  starting_price bigint not null check (starting_price > 0),
  current_price bigint not null check (current_price >= starting_price),
  bid_step bigint not null check (bid_step > 0),
  start_time timestamptz not null,
  end_time timestamptz not null check (end_time > start_time),
  approval_status text not null default 'pending_review'
    check (approval_status in ('pending_review', 'approved', 'rejected', 'cancelled')),
  -- [TBD: DEC-03 / BR-USR-04] Điều kiện chuyển sang 'cancelled' & sửa lại SP bị 'rejected'
  reject_reason text,
  is_hot boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_products_seller_id on public.products(seller_id);
create index idx_products_category_id on public.products(category_id);
create index idx_products_approval_status on public.products(approval_status);
create index idx_products_time_window on public.products(start_time, end_time);

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 5. Bảng bids (lịch sử đặt giá thầu)
create table public.bids (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  bidder_id uuid not null references public.profiles(id) on delete restrict,
  bid_amount bigint not null check (bid_amount > 0),
  created_at timestamptz not null default now()
);

create index idx_bids_product_id_created_at on public.bids(product_id, created_at desc);
create index idx_bids_bidder_id on public.bids(bidder_id);

-- [TBD: DEC-01 / BR-BID-07] RPC atomic place_bid() & chốt phiên kết thúc (0 bid / quá hạn thanh toán)
-- [TBD: DEC-04 / BR-BID-08] Auto-bid (giữ hay bỏ)

-- 6. Bảng orders (đơn thắng đấu giá — mỗi phiên là 1 sản phẩm duy nhất)
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  seller_id uuid not null references public.profiles(id) on delete restrict,
  winning_price bigint not null check (winning_price > 0),
  order_status text not null default 'pending_payment'
    check (order_status in ('pending_payment', 'completed', 'expired', 'failed')),
  payment_deadline timestamptz,
  -- [TBD: DEC-02 / CFG-07 / CFG-10] Hạn thanh toán, phí dịch vụ (%) và dòng tiền thanh toán
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_orders_buyer_id on public.orders(buyer_id);
create index idx_orders_seller_id on public.orders(seller_id);
create index idx_orders_status on public.orders(order_status);

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- 7. Bảng comments (bình luận trên trang sản phẩm)
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_comments_product_id on public.comments(product_id, created_at desc);
create index idx_comments_user_id on public.comments(user_id);

create trigger trg_comments_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- [TBD: DEC-07 / BR-CMT-02] Quyền sửa/xóa bình luận của User và Admin

-- ============================================================================
-- 8. Bật Row Level Security (RLS) trên toàn bộ bảng public
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.bids enable row level security;
alter table public.orders enable row level security;
alter table public.comments enable row level security;

-- Policies: profiles
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using ((select auth.uid()) = id or public.is_admin());

create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using ((select auth.uid()) = id or public.is_admin())
  with check ((select auth.uid()) = id or public.is_admin());

-- Policies: categories (công khai đọc)
create policy "categories_select_public"
  on public.categories for select
  using (true);

-- Policies: products
create policy "products_select_approved_or_owner_or_admin"
  on public.products for select
  using (
    approval_status = 'approved'
    or (select auth.uid()) = seller_id
    or public.is_admin()
  );

create policy "products_insert_authenticated"
  on public.products for insert
  with check ((select auth.uid()) = seller_id);

-- Policies: bids (công khai xem lịch sử đặt giá của SP đã duyệt)
create policy "bids_select_public"
  on public.bids for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.approval_status = 'approved'
    )
    or public.is_admin()
  );

-- Policies: orders (chỉ người mua, người bán hoặc admin)
create policy "orders_select_participant_or_admin"
  on public.orders for select
  using (
    (select auth.uid()) = buyer_id
    or (select auth.uid()) = seller_id
    or public.is_admin()
  );

-- Policies: comments
create policy "comments_select_public"
  on public.comments for select
  using (true);

create policy "comments_insert_authenticated"
  on public.comments for insert
  with check ((select auth.uid()) = user_id);
