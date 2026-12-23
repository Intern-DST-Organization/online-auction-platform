-- ============================================================================
-- Seed tài khoản Admin mặc định cho môi trường phát triển (Dev/Staging)
-- LƯU Ý BẢO MẬT: Đổi mật khẩu ngay sau khi đăng nhập lần đầu trên môi trường thật.
-- ============================================================================

-- Kích hoạt extension pgcrypto nếu chưa bật (dùng để hash mật khẩu bcrypt)
create extension if not exists pgcrypto;

do $$
declare
  v_admin_id uuid := '00000000-0000-0000-0000-000000000001';
  v_admin_email text := 'admin@auctionhub.vn';
  -- Mật khẩu mẫu cho môi trường dev (KHÔNG dùng ngày sinh theo BR-ADM-06)
  v_admin_password text := 'Admin@AuctionHub2026!';
begin
  -- 1. Tạo user trong auth.users nếu chưa tồn tại
  if not exists (select 1 from auth.users where email = v_admin_email) then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_admin_id,
      'authenticated',
      'authenticated',
      v_admin_email,
      crypt(v_admin_password, gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Quản trị viên hệ thống"}',
      now(),
      now(),
      '',
      '',
      '',
      ''
    );
  end if;

  -- 2. Tạm tắt trigger chặn tự đổi role khi chạy seed từ SQL Editor, rồi bật lại ngay
  alter table public.profiles disable trigger trg_profiles_prevent_role_update;

  update public.profiles
  set role = 'admin',
      full_name = 'Quản trị viên hệ thống'
  where id = (select id from auth.users where email = v_admin_email);

  alter table public.profiles enable trigger trg_profiles_prevent_role_update;
end $$;
