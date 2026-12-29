# Online Auction Platform (Nền tảng Đấu giá Trực tuyến C2C)

Ứng dụng web đấu giá trực tuyến mô hình C2C (**AuctionHub**), cho phép thành viên vừa đăng bán sản phẩm của mình vừa tham gia đặt giá thầu mua sản phẩm của thành viên khác, kèm hệ thống kiểm duyệt, thanh toán, hóa đơn điện tử PDF và quản trị tập trung.

---

## 1. Giới thiệu dự án

- **Mô hình:** Sàn đấu giá trực tuyến C2C (Consumer-to-Consumer).
- **Ngôn ngữ mặc định:** Tiếng Việt (chuẩn bị sẵn cấu trúc tách chuỗi để mở rộng VI/EN).
- **3 vai trò chính:**
  - `visitor`: Khách chưa đăng nhập (xem/tìm kiếm/lọc sản phẩm, xem chi tiết, chat tư vấn, xem hướng dẫn, đăng ký).
  - `user`: Thành viên (đăng bán sản phẩm, đặt giá thầu realtime, quản lý giỏ đơn thắng, chọn giao hàng & thanh toán, xem hóa đơn điện tử, quản lý hồ sơ & lịch sử).
  - `admin`: Quản trị viên (kiểm duyệt & quản lý sản phẩm, quản lý/khóa/mở khóa thành viên, quản lý cổng thanh toán, quản lý mẫu Email/PDF bằng Tiptap, xem giao dịch & thống kê, hỗ trợ tư vấn).
- **Vòng đời sản phẩm đấu giá:**
  `pending_review` (Chờ duyệt) → `approved` / `rejected` (Admin duyệt) → `upcoming` (Sắp diễn ra) → `active` (Đang mở) → `ended` (Hết giờ) → Thanh toán & Xuất hóa đơn → `completed` (Hoàn tất).

---

## 2. Sơ đồ luồng nghiệp vụ tổng quan (Business Flow)

### A. Luồng Đấu giá & Thanh toán (C2C)

```mermaid
flowchart TD
    Seller["Người bán (/sell): Gửi yêu cầu đăng bán"] --> Pending["Trạng thái: pending_review"]
    Pending --> AdminReview{"Admin kiểm duyệt (/ctrl-7x9k2m/products)"}
    AdminReview -->|"Từ chối (nhập lý do)"| Rejected["Trạng thái: rejected"]
    AdminReview -->|"Phê duyệt"| Upcoming["Trạng thái: upcoming (Chưa tới giờ)"]
    Upcoming -->|"Đến start_time"| Active["Trạng thái: active (Đang mở đấu giá)"]
    Active --> Bid["Người mua đặt giá (/auctions/[id]): RPC kiểm tra hợp lệ + Realtime"]
    Bid -->|"Cập nhật giá cao nhất"| Active
    Active -->|"Hết end_time (có người thắng)"| OrderCreated["Tạo đơn hàng: pending_payment"]
    OrderCreated --> Checkout["Người mua chọn đơn & giao hàng (/orders -> /shipping-address)"]
    Checkout --> Paid["Hoàn tất thanh toán: completed & Xem hóa đơn (/orders/[id])"]
```

### B. Luồng tự động gửi Email & Hóa đơn PDF

```mermaid
flowchart LR
    InsertEvt["orders INSERT (pending_payment)"] -->|"Supabase Webhook"| ApiHook["POST /api/webhooks/orders-email"]
    UpdateEvt["orders UPDATE (completed / paid)"] -->|"Supabase Webhook"| ApiHook
    ApiHook -->|"Xác thực x-webhook-secret & chống gửi trùng"| FetchTpl["Lấy mẫu HTML active (notification_templates)"]
    FetchTpl --> BuildPdf["Sinh PDF tiếng Việt (@react-pdf/renderer)"]
    BuildPdf --> SendMail["Gửi Email + file PDF (Nodemailer SMTP) & Lưu timestamp"]
```

---

## 3. Cấu hình & Tech Stack

### Tech Stack
- **Framework:** Next.js `16.5.3` (App Router, `cacheComponents: true`, `partialPrefetching: true`)
- **UI & Ngôn ngữ:** React `19.3.1`, TypeScript `^5` (`strict: true`, path alias `@/* -> ./*`)
- **UI Library & Styling:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), Ant Design `^6.7.4`, `react-toastify`
- **Backend-as-a-Service:** Supabase (`@supabase/supabase-js`, `@supabase/ssr` — Auth + Google OAuth, PostgreSQL, Realtime, RLS, Database Webhooks)
- **Media & Validation:** Cloudinary (upload/xóa ảnh sản phẩm), Zod `^4.6.7`
- **Template & Email/PDF:**
  - Tiptap (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-text-align`) + `dompurify` (soạn thảo & làm sạch mẫu HTML)
  - `@react-pdf/renderer` (kèm font Roboto Unicode tiếng Việt) + `nodemailer` (tự động sinh & gửi hóa đơn PDF qua SMTP)
- **Linter & Hooks:** ESLint `^10` (`eslint-config-next` `16.5.3`), Husky (`pre-push`), GitHub Actions CI
- **Package Manager:** `npm`

### Cấu trúc thư mục (Feature-Based Colocation)
- `app/`: Routing, layout, loading/error, metadata và Route Handlers (`api/webhooks/orders-email`, `auth/callback`). Giữ `page.tsx` mỏng.
- `features/<domain>/`: Logic nghiệp vụ theo từng domain:
  `admin`, `auction-requests`, `auctions`, `auth`, `bidding`, `chat`, `guide`, `members`, `orders`, `payments`, `products`, `profile`, `shipping-address`, `templates`.
- `components/`: `ui/` (UI nguyên tử), `layout/` (khung giao diện chung), `admin/` (`AdminShell`), `shared/` (component dùng chung ≥ 2 feature).
- `lib/`: Hạ tầng kỹ thuật thuần TypeScript (`format.ts`, `supabase/`, `email/mailer.ts`, `fonts/`, `env.ts`, `cn.ts`).
- `supabase/`: SQL migrations (`supabase/migrations/`) và `seed.sql`.
- `types/`: Định nghĩa kiểu dữ liệu dùng chung (`common.ts`, `database.types.ts`).
- `docs/`: Tài liệu nghiệp vụ (`BUSINESS_LOGIC.md`, `DECISIONS.md`, `DESIGN.md`).

---

## 4. Các Route & Tính năng hiện có

### Xác thực (`(auth)` & OAuth)
- `/login`: Đăng nhập chung cho cả User và Admin (Email/Username + Mật khẩu, hoặc Google OAuth).
- `/register`: Đăng ký tài khoản mới (kiểm tra tuổi ≥ 18, CAPTCHA).
- `/forgot-password` & `/reset-password`: Luồng quên mật khẩu & đặt lại mật khẩu qua email Supabase.
- `/auth/callback`: Xử lý callback OAuth Google.

### Khách & Thành viên (`(main)`)
- `/` & `/auctions`: Trang chủ, danh sách tìm kiếm & lọc sản phẩm đấu giá.
- `/auctions/[id]`: Chi tiết phiên đấu giá, đặt giá thầu realtime, chặn tự đấu giá.
- `/categories` & `/guide`: Danh mục sản phẩm và hướng dẫn tham gia đấu giá.
- `/sell`: Đăng ký bán sản phẩm đấu giá mới (`pending_review`).
- `/bid-history` & `/profile`: Lịch sử đặt giá, quản lý hồ sơ cá nhân.
- `/orders` & `/orders/[id]`: Giỏ đơn thắng đấu giá, chọn cổng thanh toán (ẩn cổng Sandbox phía User) và trang Hóa đơn điện tử.
- `/shipping-address`: Cập nhật địa chỉ giao hàng 2 cấp (Tỉnh/Thành phố – Phường/Xã) và chọn phương thức thanh toán.

### Quản trị Admin (`/ctrl-7x9k2m/*`)
- `/ctrl-7x9k2m/products`: Kiểm duyệt (Duyệt/Từ chối kèm lý do) & quản lý sản phẩm đấu giá.
- `/ctrl-7x9k2m/members`: Quản lý danh sách, khóa/mở khóa tài khoản thành viên.
- `/ctrl-7x9k2m/transactions`: Theo dõi giao dịch, thống kê doanh thu & biểu đồ.
- `/ctrl-7x9k2m/payments`: Quản lý cổng thanh toán (Bật/Tắt, chế độ Production/Sandbox).
- `/ctrl-7x9k2m/templates` & `/ctrl-7x9k2m/templates/[id]`: Quản lý & chỉnh sửa mẫu Email / Hóa đơn PDF bằng Tiptap (Trực quan ↔ Mã HTML) kèm Live Preview.
- `/ctrl-7x9k2m/support`: Hộp thư hỗ trợ & tư vấn trực tuyến.

### API & Webhook
- `POST /api/webhooks/orders-email`: Nhận Supabase Database Webhook từ bảng `public.orders` (`INSERT` `pending_payment` và `UPDATE` `completed`/`paid`) để tự động sinh hóa đơn PDF và gửi email kèm file đính kèm cho người mua (chống gửi trùng qua `confirmation_email_sent_at` / `invoice_email_sent_at`).

---

## 5. Hướng dẫn phát triển (Dev Guide)

### Yêu cầu môi trường
- **Node.js:** `>= 22` (hiện tại đang phát triển trên Node `v24.11.0`)
- **npm:** `>= 10`

### Cài đặt, cấu hình `.env` & chạy local
```bash
# 1. Cài đặt dependencies (tự động kích hoạt Husky hooks qua script prepare)
npm install

# 2. Tạo file biến môi trường từ mẫu và điền thông tin Supabase, Cloudinary, SMTP, Webhook Secret
cp .env.example .env

# 3. Chạy server development
npm run dev
```
Mở [http://localhost:3000](http://localhost:3000) trên trình duyệt để xem kết quả.

### Cấu hình Database & Webhook (Supabase)
1. Chạy các file SQL trong `supabase/migrations/` (theo thứ tự thời gian) trên Supabase **SQL Editor**.
2. Để bật gửi email hóa đơn PDF tự động:
   - Điền `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (Google App Password 16 ký tự nếu dùng Gmail), `SMTP_FROM` và `ORDER_WEBHOOK_SECRET` trong `.env`.
   - Trong Supabase Dashboard (**Integrations → Webhooks**), tạo webhook cho bảng `public.orders` (`INSERT` + `UPDATE`) trỏ về `<domain-hoac-tunnel>/api/webhooks/orders-email` kèm header `x-webhook-secret`.

### Các lệnh kiểm tra & build
```bash
npm run typecheck   # Kiểm tra kiểu dữ liệu TypeScript (tsc --noEmit)
npm run lint        # Kiểm tra quy tắc ESLint
npm run check       # Chạy đồng thời typecheck + lint (chạy tự động trước khi git push)
npm run build       # Build production
npm run start       # Chạy bản build production
```

> **Lưu ý:** Dự án đã cấu hình **Husky `pre-push`** tự động chạy `npm run check` trước mỗi lần push và **GitHub Actions CI** (`.github/workflows/ci.yml`) chạy `typecheck`, `lint`, `build` khi tạo PR hoặc push lên `main`/`develop`/`master`.

---

## 6. Quy tắc dự án (Project Rules)

Mọi thành viên và công cụ AI khi làm việc trên repo **BẮT BUỘC** đọc và tuân thủ theo thứ tự ưu tiên từ cao xuống thấp:

1. **[docs/DECISIONS.md](docs/DECISIONS.md):** Các quyết định nghiệp vụ mới nhất đã được mentor/team chốt (ưu tiên cao nhất).
2. **[docs/BUSINESS_LOGIC.md](docs/BUSINESS_LOGIC.md):** Đặc tả nghiệp vụ chuẩn hóa & ma trận phân quyền. **Cấm tự ý code các mục đang ở trạng thái `[TBD]`** khi chưa có quyết định trong `DECISIONS.md`.
3. **[AGENTS.md](AGENTS.md):** Kiến trúc Next.js 16 + Supabase, quy ước Feature-Based Colocation, bảo mật và code style.
4. **[my-workspace/doc/git-flow.md](my-workspace/doc/git-flow.md):** Quy trình nhánh (`main`, `develop`, `feature/*`, `bugfix/*`, `release/*`, `hotfix/*`), Conventional Commits và quy tắc Pull Request / Review.
