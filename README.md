# Online Auction Platform (Nền tảng Đấu giá Trực tuyến C2C)

Ứng dụng web đấu giá trực tuyến mô hình C2C, cho phép thành viên vừa đăng bán sản phẩm của mình vừa tham gia đặt giá thầu mua sản phẩm của thành viên khác, kèm hệ thống kiểm duyệt và quản trị tập trung.

---

## 1. Giới thiệu dự án

- **Mô hình:** Sàn đấu giá trực tuyến C2C (Consumer-to-Consumer).
- **Ngôn ngữ mặc định:** Tiếng Việt (chuẩn bị sẵn cấu trúc tách chuỗi để mở rộng VI/EN).
- **3 vai trò chính:**
  - `visitor`: Khách chưa đăng nhập (xem/tìm kiếm/lọc sản phẩm, xem chi tiết, chat tư vấn, đăng ký).
  - `user`: Thành viên (đăng bán sản phẩm, đặt giá thầu, bình luận, thanh toán đơn thắng, quản lý hồ sơ & lịch sử).
  - `admin`: Quản trị viên (kiểm duyệt & quản lý sản phẩm, quản lý/khóa/mở khóa thành viên, xem giao dịch & thống kê, hỗ trợ tư vấn).
- **Vòng đời sản phẩm đấu giá:**
  `pending_review` (Chờ duyệt) → `approved` / `rejected` (Admin duyệt) → `upcoming` (Sắp diễn ra) → `active` (Đang mở) → `ended` (Hết giờ) → Thanh toán → `completed` (Hoàn tất).

---

## 2. Cấu hình & Tech Stack

### Tech Stack
- **Framework:** Next.js `16.5.3` (App Router, `cacheComponents: true`, `partialPrefetching: true`)
- **UI & Ngôn ngữ:** React `19.3.1`, TypeScript `^5` (`strict: true`, path alias `@/* -> ./*`)
- **Styling:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
- **Linter & Hooks:** ESLint `^10` (`eslint-config-next` `16.5.3`), Husky (`pre-push`), GitHub Actions CI
- **Backend-as-a-Service (dự kiến tích hợp):** Supabase (Auth, PostgreSQL, Realtime, Storage, RLS)
- **Package Manager:** `npm`

### Cấu trúc thư mục (Feature-Based Colocation)
- `app/`: Routing, layout, loading/error, metadata và Route Handlers (`api/`). Giữ `page.tsx` mỏng.
- `features/<domain>/`: Logic nghiệp vụ theo từng domain (`auth`, `auctions`, `bidding`, `orders`, `payments`, `profile`, `admin`, ...).
- `components/`: `ui/` (UI nguyên tử), `layout/` (khung giao diện chung), `shared/` (component dùng chung ≥ 2 feature).
- `lib/`: Hạ tầng kỹ thuật thuần TypeScript (`format.ts`, `supabase/`, `env.ts`, `cn.ts`).
- `types/`: Định nghĩa kiểu dữ liệu dùng chung (`common.ts`, `database.types.ts`).
- `docs/`: Tài liệu nghiệp vụ (`BUSINESS_LOGIC.md`, `DECISIONS.md`).

---

## 3. Hướng dẫn phát triển (Dev Guide)

### Yêu cầu môi trường
- **Node.js:** `>= 22` (hiện tại đang phát triển trên Node `v24.11.0`)
- **npm:** `>= 10`

### Cài đặt & chạy local
```bash
# 1. Cài đặt dependencies (tự động kích hoạt Husky hooks qua script prepare)
npm install

# 2. Chạy server development
npm run dev
```
Mở [http://localhost:3000](http://localhost:3000) trên trình duyệt để xem kết quả.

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

## 4. Quy tắc dự án (Project Rules)

Mọi thành viên và công cụ AI khi làm việc trên repo **BẮT BUỘC** đọc và tuân thủ theo thứ tự ưu tiên từ cao xuống thấp:

1. **[docs/DECISIONS.md](docs/DECISIONS.md):** Các quyết định nghiệp vụ mới nhất đã được mentor/team chốt (ưu tiên cao nhất).
2. **[docs/BUSINESS_LOGIC.md](docs/BUSINESS_LOGIC.md):** Đặc tả nghiệp vụ chuẩn hóa & ma trận phân quyền. **Cấm tự ý code các mục đang ở trạng thái `[TBD]`** khi chưa có quyết định trong `DECISIONS.md`.
3. **[AGENTS.md](AGENTS.md):** Kiến trúc Next.js 16 + Supabase, quy ước Feature-Based Colocation, bảo mật và code style.
4. **[my-workspace/doc/git-flow.md](my-workspace/doc/git-flow.md):** Quy trình nhánh (`main`, `develop`, `feature/*`, `bugfix/*`, `release/*`, `hotfix/*`), Conventional Commits và quy tắc Pull Request / Review.
