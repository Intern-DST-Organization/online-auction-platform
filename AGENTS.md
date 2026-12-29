# AGENTS.md — Single Source of Truth

Tài liệu này là nguồn quy tắc duy nhất cho toàn bộ team và mọi AI coding assistant khi làm việc trên dự án **Online Auction Platform**. Đọc kỹ tài liệu này và [docs/DECISIONS.md](docs/DECISIONS.md) trước khi viết bất kỳ dòng code nào.

---

## Tài liệu nghiệp vụ & Thứ tự ưu tiên
Khi làm việc liên quan đến luồng người dùng, validation, API/RPC, Supabase schema/RLS hoặc phân quyền, BẮT BUỘC đọc theo thứ tự từ cao xuống thấp:
1. `docs/DECISIONS.md` (quyết định đã chốt mới nhất — ưu tiên cao nhất)
2. `docs/BUSINESS_LOGIC.md` (tra cứu đúng `Rule ID`; CẤM tự code các mục `[TBD]`)
3. `docs/DESIGN.md` (design tokens, layout, trạng thái component, luồng UI)
4. `AGENTS.md` (kiến trúc Next.js + Supabase, bảo mật, code style)

### Quy trình cập nhật nghiệp vụ (Change Protocol)
Khi có quyết định mới từ mentor, agent PHẢI chạy đủ 3 bước:
1. Ghi nhận vào `docs/DECISIONS.md`.
2. Sửa đúng `Rule ID` trong `docs/BUSINESS_LOGIC.md`, đổi `[TBD]` → `[CONFIRMED]`, tăng `version` và thêm dòng vào mục Changelog.
3. Liệt kê các file bị ảnh hưởng trong `app/` / Zod / Supabase RPC / RLS **trước khi** sửa code.

---

## 1. Tổng quan dự án (Project Context)

- **Tên / Loại dự án:** Nền tảng đấu giá trực tuyến C2C (Online Auction Platform), xây dựng từ SRS v5.0 (tài liệu gốc có một số lỗi và thiếu sót đã được mentor rà soát — **MỌI quy tắc trong file này ưu tiên cao hơn tài liệu SRS cũ**).
- **Ngôn ngữ giao diện mặc định:** Tiếng Việt (chuẩn bị sẵn cấu trúc tách chuỗi để dễ hỗ trợ VI/EN).
- **3 vai trò (Roles):**
  - `visitor`: Khách chưa đăng nhập (xem/tìm kiếm/lọc SP, xem chi tiết, chat tư vấn, đăng ký).
  - `user`: Thành viên (vừa là người bán gửi yêu cầu đăng SP, vừa là người mua đặt giá thầu, bình luận, thanh toán đơn thắng, quản lý hồ sơ & lịch sử).
  - `admin`: Quản trị viên (kiểm duyệt & CRUD SP, quản lý/khóa/mở khóa thành viên, xem giao dịch & thống kê, hỗ trợ tư vấn).
- **Vòng đời chuẩn của sản phẩm đấu giá:**
  `pending_review` (User đăng ký bán) → `approved` / `rejected` (Admin duyệt) → `upcoming` (Chưa tới giờ bắt đầu) → `active` (Đang mở) → `ended` (Hết giờ) → Chốt kết quả & thanh toán → `completed` (Hoàn tất) / Hủy hoặc đấu giá lại.

---

## 2. Tech Stack & Kiến trúc Frontend + Supabase

- **Framework:** Next.js `16.5.3` (App Router, `cacheComponents: true`, `partialPrefetching: true`)
- **UI & Ngôn ngữ:** React `19.3.1`, TypeScript `^5` (`strict: true`, path alias `@/* -> ./*`)
- **Styling:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`) + Mobile-first responsive (`390px` → `1440px`)
- **Package Manager:** `npm` (`package-lock.json`)
- **Linter:** ESLint `^10` (`eslint-config-next` `16.5.3`)
- **Backend-as-a-Service:** Supabase (Auth, PostgreSQL, Realtime, Storage, Row Level Security - RLS) — `[CHƯA CÀI - đề xuất: @supabase/supabase-js, @supabase/ssr]`
- **Validation:** `[CHƯA CÀI - đề xuất: zod]`
- **UI Library / Icons / i18n:** `[CHƯA CÀI - đề xuất: shadcn/ui, lucide-react, next-intl hoặc dictionary tách chuỗi]`

### Quy tắc Next.js 16 bắt buộc
- **Mặc định dùng Server Components.** Chỉ thêm `'use client'` ở component thực sự cần tương tác (form, countdown timer, modal, Supabase Realtime subscription).
- **Async Request APIs:** Trong Next.js 16, `params`, `searchParams`, `cookies()`, và `headers()` đều là **async** — bắt buộc phải `await`.
- **Tách riêng Supabase client theo ngữ cảnh:** browser client, server client, và file refresh session (`proxy.ts` theo chuẩn Next.js 16) tách bạch.
- **Mutation & API:** Dùng Server Actions cho form/mutation nội bộ và Route Handlers (`app/api/**/route.ts`) cho webhook/endpoint bên ngoài.
- **Validate dữ liệu 2 lớp** bằng schema dùng chung (ví dụ: Zod) cho cả form FE và Server Action / Route Handler.
- **Bảo mật key:** Tuyệt đối không để `SUPABASE_SERVICE_ROLE_KEY` hoặc secret key ở client component hay biến `NEXT_PUBLIC_*`.

---

## Quy ước cấu trúc thư mục & Tạo component mới
Dự án áp dụng **Feature-Based Colocation** (`app/` nằm ở root, alias `@/*` -> `./*`).

### Bản đồ thư mục
- `app/`: CHỈ chứa routing, layout, loading/error, metadata và Route Handlers (`api/` cho webhook thanh toán, xuất PDF, OAuth callback). `page.tsx` giữ mỏng (~20–50 dòng), không viết query Supabase dài hoặc UI phức tạp trực tiếp tại đây. Tổ chức route bằng Route Group: `(public)`, `(auth)`, `(member)`, `(admin)`.
- `features/<domain>/`: `auth`, `auctions`, `bidding`, `auction-requests`, `orders`, `payments`, `profile`, `admin`. Chỉ tạo thư mục/file con khi thực sự có code: `components/`, `hooks/`, `actions.ts` (`'use server'`), `queries.ts`, `schemas.ts` (Zod khớp `docs/BUSINESS_LOGIC.md`), `types.ts`, `utils.ts`.
- `components/ui/`: UI nguyên tử không gắn nghiệp vụ (`Button`, `Input`, `Dialog`, `Badge`, `Table`).
- `components/layout/`: khung giao diện chung (`SiteHeader`, `SiteFooter`, `AdminSidebar`, `MobileNav`).
- `components/shared/`: component nghiệp vụ trung tính dùng lặp lại ở ≥ 2 feature (`CountdownTimer`, `CurrencyText`, `EmptyState`, `ConfirmModal`).
- `lib/`: hạ tầng kỹ thuật thuần TS, không chứa JSX (`supabase/client.ts`, `supabase/server.ts`, `supabase/admin.ts` bắt buộc `import 'server-only'`, `env.ts`, `format.ts`, `cn.ts`, `constants.ts`).
- `hooks/`: custom hook thuần kỹ thuật dùng chung (`useDebounce`, `useMediaQuery`).
- `types/`: `database.types.ts` (auto-gen từ Supabase CLI, không sửa tay) và `common.ts`.
- `supabase/`: migrations, RLS policies, RPC functions, `seed.sql` (không chứa secret).

### Rule kiến trúc bắt buộc
1. **Chiều phụ thuộc một chiều:** `app/` -> `features/` -> `components/`, `hooks/`, `lib/`, `types/`. Tầng dưới tuyệt đối KHÔNG import ngược lên tầng trên.
2. **Hạn chế import chéo giữa feature:** phần dùng chung đẩy lên `components/shared/` hoặc `lib/`. Nếu buộc phải đọc dữ liệu từ feature khác, chỉ import file công khai (`queries.ts`, `types.ts`), cấm import sâu vào component nội bộ.
3. **Mặc định Server Component:** lấy dữ liệu ở RSC qua `queries.ts`; chỉ đẩy `'use client'` ra component lá cần state/tương tác/Realtime.
4. **Ranh giới bảo mật:** `lib/supabase/admin.ts` (`service_role`) và hàm nhạy cảm bắt buộc có `import 'server-only'` ở dòng đầu. Thao tác tiền/đặt giá/duyệt đơn luôn đi qua Server Action (`actions.ts`) hoặc Route Handler + Supabase RPC.
5. **Rule of Three:** dùng ở 1 feature -> để trong `features/<domain>/`; chỉ tách lên `components/shared/`, `hooks/` hoặc `lib/` khi dùng ở ≥ 2–3 feature.
6. **Quy ước đặt tên:** thư mục `kebab-case`, component `PascalCase.tsx` (trùng tên export), hook `useCamelCase.ts`. Cấm đặt tên `misc/`, `helpers/`, `temp/`, `utils2.ts`, cấm tạo thư mục rỗng và hạn chế file `index.ts` re-export khổng lồ.
7. **Auth/session đúng tầng:** dùng convention bảo vệ route/refresh session đúng phiên bản Next.js hiện cài trong `package.json`, và luôn kiểm tra quyền thật tại Server Component / Server Action / RLS Supabase (không chỉ dựa vào redirect ở tầng route).

### Quy trình 6 bước khi tạo mới 1 component
1. **Chọn đúng vị trí:** UI nguyên tử -> `components/ui/`; dùng ở ≥ 2 feature -> `components/shared/`; chỉ 1 feature (hoặc chưa chắc) -> `features/<domain>/components/`.
2. **Xác định Server / Client:** không cần state/event/Realtime -> giữ Server Component; có tương tác -> tách phần nhỏ nhất làm `'use client'`.
3. **Tách dữ liệu & validate khỏi UI:** Zod ở `schemas.ts`, đọc DB ở `queries.ts`, ghi/RPC ở `actions.ts`.
4. **Props tối giản & an toàn:** khai báo `interface <ComponentName>Props`, chỉ truyền đúng field UI cần từ Server sang Client (không truyền nguyên bản ghi DB thô).
5. **Xử lý đủ 4 trạng thái:** loading/submitting, empty, error (message tiếng Việt rõ ràng), disabled (chưa đăng nhập, phiên đóng, đang gửi bid).
6. **Gắn vào route mỏng ở `app/`:** đối chiếu rule liên quan trong `docs/BUSINESS_LOGIC.md`, sau đó chạy kiểm tra lint/type-check.

---

## 3. Quy tắc nghiệp vụ cốt lõi (BẮT BUỘC TUÂN THỦ — ĐÃ CHỐT)

### A. Đấu giá & Chốt giá (Core Bidding Rules)
- **Công thức giá đặt hợp lệ (bắt buộc thỏa cả 2):**
  1. Nếu đã có lượt đặt giá: `bid_amount >= current_price + bid_step`. (Nếu chưa có lượt nào: tối thiểu theo `starting_price`; kiểm tra lại rule chính xác trong `docs/DECISIONS.md` nếu có cập nhật.)
  2. `(bid_amount - starting_price) % bid_step === 0`. (**KHÔNG** dùng `bid_amount % bid_step === 0`.)
- **Thời gian & Concurrency:** Mọi kiểm tra `start_time <= now < end_time` và so sánh giá khi 2 người đặt cùng lúc phải thực hiện ở **server / atomic PostgreSQL transaction (RPC)** theo giờ server — tuyệt đối KHÔNG tin giờ máy khách.
- **Realtime:** Khi có giá thầu mới hợp lệ, phát cập nhật realtime (Supabase Realtime) cho tất cả người đang xem phiên đó.
- **Chặn tự đấu giá:** Người bán (`product.seller_id === user.id`) không được đặt giá trên sản phẩm của chính mình.
- **Chặn sai trạng thái phiên:** Trả lỗi rõ ràng nếu đặt giá khi phiên chưa bắt đầu (`upcoming`) hoặc đã kết thúc (`ended`).

### B. Tài khoản, Xác thực & Bảo mật
- Dùng cơ chế session/token của **Supabase Auth** cho "Ghi nhớ đăng nhập" — tuyệt đối KHÔNG lưu mật khẩu dạng plain text vào cookie hoặc `localStorage`.
- Khi Admin tạo thành viên, tuyệt đối KHÔNG đặt mật khẩu mặc định là ngày sinh.
- Bắt buộc kiểm tra phân quyền (`role === 'admin'`) ở cả route guard/server **lẫn Supabase RLS Policy**; tài khoản `user` thường không được truy cập trang hoặc API `/admin`.
- Kiểm tra trạng thái tài khoản bị khóa (`is_locked` / `locked_until`) khi đăng nhập và khi thao tác quan trọng (đặt giá, đăng bán). Áp dụng giới hạn đăng nhập sai (rate limit) và thông báo lỗi rõ ràng, đúng ngữ cảnh (đã sửa lỗi chính tả SRS `"lỗi đang nhập"`).
- Giới hạn tuổi tham gia giao dịch: `>= 18` tuổi (xác thực theo ngày sinh khi đăng ký).

### C. Kiểu dữ liệu & Validation (Khắc phục lỗi SRS cũ)
- `phone` (SĐT) và `national_id` (CMND/CCCD): **BẮT BUỘC** lưu kiểu `string` để không mất số `0` đầu (không dùng `number`).
- `email`: độ dài tối đa `255` ký tự (không giới hạn 20).
- `address` và `description` (thông tin chi tiết SP): cho phép độ dài hợp lý (không giới hạn 30 hoặc 15 ký tự).
- **KHÔNG** áp luật cấm ký tự đặc biệt toàn cục lên email, địa chỉ (ví dụ `12/3 Lê Lợi`), tên có dấu tiếng Việt hay mật khẩu.
- **Mật khẩu:** hỗ trợ mật khẩu mạnh (không cắt ở 20 ký tự ở UI).
- **Hiển thị lỗi:** Hiển thị thông báo lỗi **ngay bên dưới đúng ô input bị sai/trống**.

### D. Quản trị & Toàn vẹn dữ liệu tài chính
- **KHÔNG** xóa cứng (hard delete) dữ liệu giao dịch / hóa đơn / lịch sử tài chính.
- **KHÔNG** cho phép Admin sửa giá/thời gian hoặc xóa sản phẩm **khi đã có lượt đặt giá**.
- Tách bạch rõ hành động **Duyệt sản phẩm** (Review/Approve) và **Sửa sản phẩm** (Edit), không gộp chung 1 link mơ hồ.
- Khi Admin chọn **Không duyệt (Reject)**, bắt buộc phải nhập lý do từ chối.
- `Hot` là cờ/nhãn nổi bật (`is_featured` / `is_hot`), không phải danh mục (`category`).
- Mỗi lượt đấu giá là **1 sản phẩm duy nhất** (không làm cột số lượng > 1 kiểu giỏ hàng bán lẻ trừ khi có quyết định mới).

---

## 4. Danh sách nghiệp vụ `TBD` (CHƯA CHỐT — CẤM AI TỰ BỊA)

> **CẢNH BÁO:** Nếu task đụng đến bất kỳ mục nào dưới đây mà `docs/DECISIONS.md` chưa có câu trả lời của mentor/team, AI phải **DỪNG LẠI** hỏi lại developer, tuyệt đối không tự code giả định:

1. Xử lý khi phiên kết thúc mà 0 ai đặt giá, hoặc người thắng quá hạn thanh toán (đấu giá lại hay chuyển cho người cao thứ 2).
2. Dòng tiền thanh toán (chuyển thẳng người bán hay qua tài khoản sàn), phí dịch vụ (mức % và ai trả), thời hạn thanh toán (2h hay nới rộng cho tiền mặt/chuyển khoản), và luồng gộp bước chọn giao hàng / thanh toán.
3. Quyền & điều kiện hủy đăng ký bán / hủy lượt đặt giá đã gửi.
4. Có làm Auto-bid (đấu giá tự động) hay bỏ hẳn.
5. Cho phép User đổi `username` / quy trình xác thực khi đổi `email`.
6. Quy tắc tính & phân ngưỡng điểm cống hiến (khắc phục khoảng điểm chồng nhau và ưu đãi hạng Kim cương vô lý).
7. Quyền sửa/xóa bình luận của User và Admin.
8. Hộp thư Admin trả lời chat tư vấn & cách định danh phiên chat của Visitor.
9. Phạm vi đa ngôn ngữ VI/EN (chỉ nhãn tĩnh UI hay cả nội dung SP) và chính sách xác thực email khi đăng nhập.

---

## 5. Quy chuẩn UI/UX, Code Style & Git

- **UI/UX:** Thiết kế hiện đại, sạch, ưu tiên light mode, tái sử dụng component chung. Trên mobile (`390px`), chuyển bảng dữ liệu rộng sang dạng card list hoặc bọc scroll ngang gọn gàng; nút hành động chính (`Đặt giá thầu`, `Thanh toán`) ghim `sticky bottom-0`.
- **Code Style:** TypeScript nghiêm ngặt, cấm dùng `any` bừa bãi. Tổ chức code theo feature/domain rõ ràng, không nhồi logic DB trực tiếp vào component JSX. Đặt tên file/biến tiếng Anh rõ nghĩa; comment ngắn gọn giải thích "tại sao" (nhất là với rule đấu giá & bảo mật).
- **Trạng thái bắt buộc cho mọi màn hình lấy dữ liệu:** Loading (skeleton/spinner), Empty state, Error state (thân thiện bằng tiếng Việt).
- **Git & PR (tuân thủ [my-workspace/doc/git-flow.md](my-workspace/doc/git-flow.md)):**
  - **Cấu trúc nhánh:** `main` (chỉ nhận code sạch đã/sẵn sàng release, cấm commit trực tiếp), `develop` (nhánh tích hợp trung gian, luôn build được), `feature/*` & `bugfix/*` (tách từ `develop`, xong merge về `develop` qua PR), `release/*` (tách từ `develop`, chỉ sửa bug cuối kỳ/format/version, xong merge vào cả `main` và `develop` + tag), `hotfix/*` (tách từ `main`/tag khi lỗi production khẩn cấp, xong merge vào cả `main` và `develop`).
  - **Đặt tên nhánh:** Viết thường, không dấu, dùng `-` và `_`: `feature/#<issue>_<short-description>`, `bugfix/#<issue>_<short-description>`, `release/<version>`, `hotfix/<version>_<short-description>`. Không dùng tên mơ hồ (`temp`, `test`, `new-branch`).
  - **Commit:** Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`). Commit nhỏ, rõ mục đích; tự review diff, xóa code thừa/debug log trước khi commit; không commit kiểu `wip`/`update` chung chung. Không commit file `.env*` chứa key thật (chỉ cập nhật `.env.example`). Không tự ý sửa `AGENTS.md` hoặc đổi schema DB nếu chưa ghi rõ lý do trong PR/commit.
  - **Pull Request & Merge:** Mọi thay đổi lên nhánh chung phải qua PR (kèm mô tả issue, mục tiêu, bằng chứng/ảnh chụp, rủi ro, assignee & reviewer). Phải qua bot review + ít nhất 1 người review Approve, xử lý hết comment (không tự ý `resolve` comment của người khác), build/test đạt mới được merge. Cấm `force push` lên nhánh chung.

---

## 6. Quy trình bắt buộc cho AI khi thực hiện task

1. Đọc `AGENTS.md` và `docs/DECISIONS.md` trước khi code.
2. Nếu đụng đến mục `TBD`, dừng lại xác nhận với developer.
3. Trước khi báo hoàn thành: kiểm tra TypeScript (`npx tsc --noEmit` / `typecheck`), lint (`npm run lint`) và đảm bảo không phá luồng hiện có. Nếu có thay đổi biến môi trường, cập nhật `.env.example`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
