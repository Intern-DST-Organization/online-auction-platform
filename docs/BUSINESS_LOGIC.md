---
title: Business Logic Specification — Online Auction Platform
version: 1.0.0
status: Living Document (Baseline từ SRS v5.0 + Mentor Review + Q&A bổ sung)
last_updated: 2026-12-20
source_baseline: Quan ly website dau gia_SRS_v5.0 SE06.docx (April 2022)
tech_stack: Next.js (App Router) + TypeScript + Supabase (Auth, PostgreSQL, Realtime, Storage, RLS)
related_docs:
  - AGENTS.md
  - docs/DECISIONS.md
  - docs/DOMAIN_MODEL.md
---

# TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BUSINESS LOGIC)

> **Mục đích:** Đây là nguồn chuẩn hóa toàn bộ nghiệp vụ của **Nền tảng Đấu giá Trực tuyến C2C**, giúp lập trình viên và mọi công cụ AI (`anti`/Antigravity, Cursor, GitHub Copilot, Claude Code) hiểu thống nhất cách hệ thống vận hành, tránh tự suy đoán hoặc lặp lại các lỗi của tài liệu SRS cũ.

---

## 0. Quy tắc đọc, thứ tự ưu tiên & Quy trình cập nhật

### 0.1 Thứ tự ưu tiên nguồn sự thật (Source of Truth)
Khi có mâu thuẫn giữa các tài liệu, AI và developer **BẮT BUỘC** áp dụng theo thứ tự từ cao xuống thấp:
1. **`docs/DECISIONS.md`** — Các quyết định mới nhất đã được mentor/team chốt từ Q&A (ưu tiên cao nhất).
2. **`docs/BUSINESS_LOGIC.md`** *(file này)* — Đặc tả nghiệp vụ đã chuẩn hóa.
3. **`AGENTS.md`** — Quy chuẩn kiến trúc, tech stack (Next.js + Supabase), bảo mật và code style.
4. **`Quan ly website dau gia_SRS_v5.0 SE06.docx`** — Tài liệu gốc ban đầu (**chỉ dùng để tham khảo bối cảnh**, KHÔNG làm theo nếu trái với mục 1–3).

### 0.2 Ý nghĩa nhãn trạng thái & Rule ID
Mỗi quy tắc nghiệp vụ có một **mã định danh duy nhất (Rule ID)** dạng `BR-<MODULE>-<SỐ>` kèm một trong các nhãn sau:
- `[CONFIRMED]` — Nghiệp vụ rõ ràng, được phép triển khai ngay.
- `[SRS-FIXED]` — Đã sửa lại từ lỗi/mâu thuẫn/lỗ hổng bảo mật trong SRS v5.0 (phải làm theo bản sửa này).
- `[TBD]` — **CHƯA CHỐT.** AI **PHẢI DỪNG LẠI** hỏi developer hoặc kiểm tra `docs/DECISIONS.md` trước khi code logic liên quan.
- `[DEPRECATED]` — Nghiệp vụ cũ đã bỏ, giữ lại dòng ghi chú để AI không vô tình code lại.

### 0.3 Quy trình cập nhật khi phát sinh thay đổi nghiệp vụ (Change Protocol)
Mỗi khi mentor/PO/team thay đổi hoặc chốt thêm một nghiệp vụ mới, thực hiện đúng **4 bước** sau:
1. **Ghi quyết định:** Cập nhật quyết định cuối cùng, người duyệt và ngày chốt vào `docs/DECISIONS.md`.
2. **Sửa đúng Rule ID tại file này:** Cập nhật nội dung và đổi nhãn `[TBD]` → `[CONFIRMED]` (hoặc `[DEPRECATED]` nếu bỏ), tăng `version` và `last_updated`.
3. **Ghi Nhật ký thay đổi:** Thêm 1 dòng vào mục **6. Nhật ký thay đổi nghiệp vụ (Changelog)** ở cuối file.
4. **Đồng bộ liên tài liệu & code:** Kiểm tra ảnh hưởng tới schema (`docs/DOMAIN_MODEL.md`), Supabase RLS/RPC, Zod schema, UI và test case.

---

## 1. Tổng quan dự án & Ma trận phân quyền

### 1.1 Tổng quan & Vai trò (Actors)
Hệ thống là sàn **đấu giá trực tuyến mô hình C2C**, cho phép thành viên vừa đăng bán sản phẩm của mình, vừa tham gia đặt giá thầu mua sản phẩm của thành viên khác.

| Vai trò (`role`) | Mô tả nghiệp vụ | Trạng thái |
| :--- | :--- | :--- |
| `visitor` | Khách vãng lai chưa đăng nhập: khám phá, tìm kiếm/lọc, xem chi tiết SP, xem hướng dẫn, chat tư vấn và đăng ký tài khoản. | `[CONFIRMED]` |
| `user` | Thành viên đã đăng nhập: có thể đồng thời là **người bán (seller)** và **người mua (buyer)** trên các phiên khác nhau (không được tự đấu giá SP của chính mình). | `[CONFIRMED]` |
| `admin` | Quản trị viên: kiểm duyệt/quản lý sản phẩm, quản lý/khóa/mở khóa thành viên, xem/lọc giao dịch & thống kê, hỗ trợ tư vấn. | `[CONFIRMED]` |

### 1.2 Ma trận phân quyền (Permission Matrix)

| Hành động / Chức năng | `visitor` | `user` | `admin` | Ghi chú / Rule ID |
| :--- | :---: | :---: | :---: | :--- |
| Xem trang chủ, tìm kiếm, lọc SP | Có | Có | Có | `[CONFIRMED]` |
| Xem chi tiết SP & bảng lịch sử đặt giá | Có | Có | Có | `[CONFIRMED]` |
| Xem trang Hướng dẫn / Điều khoản / FAQ | Có | Có | Có | `[CONFIRMED]` |
| Chat tư vấn trực tuyến | Có | Có | Có (trả lời) | `[CONFIRMED]` hội thoại riêng, lịch sử và Admin Inbox (`DEC-08`) |
| Đăng ký / Quên mật khẩu / Đăng nhập User | Có | — | — | `[CONFIRMED]` |
| Đăng nhập trang quản trị `/admin` | — | **KHÔNG** | Có | `[SRS-FIXED]` chặn chéo quyền ở route guard + RLS (`BR-AUTH-07`) |
| Đặt giá thầu (Bid) | **KHÔNG** | Có* | **KHÔNG** | *Trừ khi tự bid SP mình hoặc tài khoản bị khóa (`BR-BID-03`, `BR-BID-04`) |
| Bình luận trên trang SP | **KHÔNG** | Có | `[TBD]` | `[CONFIRMED]` gửi; `[TBD]` sửa/xóa (`DEC-07`) |
| Gửi yêu cầu đăng bán sản phẩm | **KHÔNG** | Có* | Có (tạo hộ) | *Trừ khi tài khoản bị khóa |
| Sửa lại SP bị Admin "Không duyệt" | — | `[TBD]` | Có | Thiếu màn hình ở SRS gốc (`BR-USR-04`) |
| Hủy đăng ký bán SP | — | `[TBD]` | Có | Cần chốt điều kiện hủy (`DEC-03`) |
| Hủy lượt đặt giá thầu đã gửi | — | `[TBD]` | `[TBD]` | Khuyến nghị không cho rút bid (`DEC-03`) |
| Thanh toán đơn thắng & xem/in hóa đơn | — | Có (chủ đơn) | Xem | `[CONFIRMED]` quyền sở hữu; `[TBD]` luồng (`DEC-02`) |
| Xem/sửa hồ sơ cá nhân & xem lịch sử mua/bán | — | Có (của mình) | Xem | `[CONFIRMED]` |
| Duyệt / Không duyệt sản phẩm | — | **KHÔNG** | Có | `[CONFIRMED]` — Không duyệt bắt buộc lý do (`BR-ADM-03`) |
| Thêm / Sửa / Xóa sản phẩm | — | **KHÔNG** | Có* | *Chặn sửa giá/thời gian & xóa khi SP đã có bid (`BR-ADM-04`) |
| Xem / Lọc / Thêm / Khóa / Mở khóa / Xóa TV | — | **KHÔNG** | Có | `[SRS-FIXED]` cấm mật khẩu mặc định = ngày sinh (`BR-ADM-06`) |
| Xem / Lọc giao dịch & Thống kê | — | **KHÔNG** | Có | `[CONFIRMED]` |
| Xóa cứng (hard delete) giao dịch tài chính | — | **KHÔNG** | **KHÔNG** | `[SRS-FIXED]` (`BR-ADM-08`) |
| Quản lý danh mục sản phẩm (CRUD) | — | **KHÔNG** | `[TBD]` | Đề xuất bổ sung (`DEC-10`) |

---

## 2. Từ điển trạng thái & Vòng đời (State Machines)

Tách bạch **4 trục trạng thái độc lập** để tránh trộn lẫn logic như SRS cũ.

### 2.1 Trạng thái kiểm duyệt sản phẩm (`approval_status`)
- `pending_review` (Chờ kiểm duyệt): User vừa gửi yêu cầu đăng bán. Chuyển sang: `approved`, `rejected`, `cancelled` (`[TBD]`).
- `approved` (Được đăng): Admin đã duyệt; không được kiểm duyệt lại (`BR-ADM-02`).
- `rejected` (Không được đăng): Admin từ chối, **bắt buộc có `reject_reason`**.
- `cancelled` (Đã hủy đăng ký): Người bán chủ động rút SP (`[TBD]` `DEC-03`).

### 2.2 Trạng thái phiên đấu giá (`auction_status`)
Chỉ áp dụng khi `approval_status = approved`. Thời gian luôn so sánh theo **giờ server (UTC)**:
```text
approved ──(now < start_time)──► upcoming (Chưa đấu giá / Sắp diễn ra)
                                     │
                        (start_time <= now < end_time)
                                     ▼
                                  active (Đang đấu giá)
                                     │
                            (now >= end_time)
                                     ▼
                                   ended (Đã kết thúc)
                          ┌──────────┴──────────┐
                (có >= 1 bid hợp lệ)       (0 lượt bid)
                          ▼                     ▼
                awaiting_payment             failed / no_bids [TBD]
                 ┌────────┴────────┐
         (đã thanh toán)    (quá hạn thanh toán)
                 ▼                 ▼
             completed           failed ──► relisted [TBD]
                                        └──► offer_to_2nd_bidder [TBD]
```

### 2.3 Trạng thái đơn hàng / giao dịch (`order_status`)
- `pending_payment` (Chờ thanh toán): Tự tạo khi chốt người thắng phiên, kèm `payment_deadline` (`[TBD]` `DEC-01`).
- `completed` / `paid` (Thành công): Người thắng hoàn tất thanh toán hợp lệ trong thời hạn.
- `expired` / `failed` (Thất bại): Quá `payment_deadline` chưa thanh toán.
- `shipping` / `delivered` (Đang giao / Đã giao): Tùy chọn mở rộng (`[TBD]` `DEC-02`).

### 2.4 Trạng thái tài khoản thành viên (`account_status`)
- `pending_verification`: Vừa đăng ký, chưa xác nhận email (`[TBD]` `DEC-09`).
- `active`: Đang hoạt động bình thường.
- `locked`: Bị Admin khóa trong khoảng `[locked_from, locked_until]` kèm `lock_reason`.
- `deactivated`: Ngừng hoạt động / xóa mềm — **giữ nguyên lịch sử đấu giá & giao dịch** (`[SRS-FIXED]`).

---

## 3. Thông số cố định & Quy tắc Validation dùng chung

### 3.1 Thông số nghiệp vụ (Business Constants)
| Mã | Tên thông số | Giá trị hiện hành | Trạng thái |
| :--- | :--- | :--- | :--- |
| `CFG-01` | Khoảng lọc mức giá (VND) | `0–100.000`, `100.000–500.000`, `500.000–1.000.000`, `1.000.000–5.000.000`, `> 5.000.000` | `[CONFIRMED]` |
| `CFG-02` | Bước giá chuẩn (`bid_step`, VND) | `5.000`, `10.000`, `50.000`, `100.000`, `500.000`, `1.000.000` | `[CONFIRMED]` |
| `CFG-03` | Số ảnh tối đa mỗi SP | `5` ảnh (tối thiểu `1` ảnh) | `[CONFIRMED]` |
| `CFG-04` | Danh mục (`category`) | `Công nghệ`, `Gia dụng`, `Thời trang`, `Khác`. **`Hot` KHÔNG phải danh mục** (là cờ `is_hot`). | `[SRS-FIXED]` / `[TBD]` (`DEC-10`) |
| `CFG-05` | Định dạng ngày giờ | Hiển thị `dd/mm/yyyy hh:mm:ss` (24h, `Asia/Ho_Chi_Minh`); DB lưu UTC (`timestamptz`). | `[SRS-FIXED]` |
| `CFG-06` | Hotline hỗ trợ | `0957465734` (lưu trong config/env) | `[CONFIRMED]` |
| `CFG-07` | Hạn thanh toán đơn thắng | `2 giờ` theo SRS gốc (quá ngắn cho nộp tiền mặt) | `[TBD]` (`DEC-02`) |
| `CFG-08` | Điểm cống hiến khởi tạo | `10` điểm khi đăng ký mới | `[CONFIRMED]` |
| `CFG-09` | Độ tuổi tối thiểu | `>= 18` tuổi (tính từ `date_of_birth`) | `[SRS-FIXED]` |
| `CFG-10` | Phí dịch vụ | `10%` xuất hiện ở ảnh hóa đơn SRS cũ nhưng chưa rõ công thức & bên chịu phí | `[TBD]` (`DEC-02`) |

### 3.2 Quy tắc kiểu dữ liệu & Validation (`BR-VAL`)
- `BR-VAL-01` `[SRS-FIXED]`: `phone` và `national_id` **BẮT BUỘC** kiểu `string` để không mất số `0` đầu.
- `BR-VAL-02` `[SRS-FIXED]`: `email` tối đa `255` ký tự, đúng định dạng chuẩn.
- `BR-VAL-03` `[SRS-FIXED]`: `address` tối thiểu `255` ký tự; `description` cho phép `1000–2000+` ký tự.
- `BR-VAL-04` `[SRS-FIXED]`: **KHÔNG** áp luật cấm ký tự đặc biệt toàn cục lên email, địa chỉ (`12/3 Lê Lợi`), tên tiếng Việt có dấu, mô tả SP hay mật khẩu.
- `BR-VAL-05` `[SRS-FIXED]`: Mật khẩu hỗ trợ tối thiểu `6–8` ký tự, không cắt ngắn ở `20` ký tự ở UI (`>= 64–128`).
- `BR-VAL-06` `[CONFIRMED]`: Giá tiền (`starting_price`, `bid_step`, `bid_amount`) phải là **số nguyên dương**.
- `BR-VAL-07` `[SRS-FIXED]`: Hiển thị lỗi validation **ngay bên dưới đúng ô input bị sai/trống**.
- `BR-VAL-08` `[CONFIRMED]`: Validate **2 lớp**: client (UX) và server (Server Action / Route Handler / DB RPC).

---

## 4. Đặc tả nghiệp vụ chi tiết theo Module

### 4.1 Trang chủ & Khám phá (`BR-HOME`)
- `BR-HOME-01` `[CONFIRMED]`: Chỉ hiển thị SP `approval_status = 'approved'`.
- `BR-HOME-02` `[CONFIRMED]`: Tìm kiếm `Tên SP` bằng `ILIKE %keyword%`, kết hợp lọc `Danh mục` và `Mức giá` (`CFG-01`).
- `BR-HOME-03` `[CONFIRMED]`/`[TBD]` (`DEC-11`): Tab `Đang đấu giá`, `Đã kết thúc`, `Kết quả`, `Top đấu giá` (+ đề xuất `Sắp diễn ra`).
- `BR-HOME-04` `[SRS-FIXED]`: Lọc nhanh `Tất cả`, `Gia dụng`, `Công nghệ`, `Hot` (`is_hot`), `Khác`.
- `BR-HOME-05` `[CONFIRMED]`: Card SP gồm ảnh, tên (link chi tiết), giá hiện tại, countdown, nút `Đấu giá`.
- `BR-HOME-06` `[CONFIRMED]`: `visitor` bấm `Đấu giá` → thông báo *"Bạn phải đăng nhập để có thể đấu giá"* và chuyển trang đăng nhập.
- `BR-HOME-07` `[CONFIRMED]`: Trang `Hướng dẫn` gồm *Quy định đấu giá*, *Quy định website*, *FAQ*.
- `BR-HOME-08` `[TBD]` (`DEC-09`): Đa ngôn ngữ VI/EN (mặc định Tiếng Việt; phạm vi dịch chờ chốt).

### 4.2 Xác thực & Tài khoản (`BR-AUTH`)
- `BR-AUTH-01` `[SRS-FIXED]`: Form đăng ký gồm `Họ tên`, `Tên đăng nhập` (4–20 ký tự, unique), `Email` (unique, <= 255), `Ngày sinh` (`>= 18`), `SĐT` (string), `CMND/CCCD` (string), `Địa chỉ`, `Mật khẩu`, `Nhắc lại mật khẩu`, `CAPTCHA` (5 ký tự + làm mới), **1 checkbox** `Đồng ý điều khoản`.
- `BR-AUTH-02` `[TBD]` (`DEC-12`): Đăng nhập User bằng `Email`, `Username`, hay cả hai (đề xuất `Email` cho native Supabase Auth).
- `BR-AUTH-03` `[SRS-FIXED]`: **"Ghi nhớ đăng nhập"** dùng Session/Refresh Token của Supabase Auth (HttpOnly cookie). **CẤM** lưu mật khẩu plain text vào cookie/`localStorage`.
- `BR-AUTH-04` `[SRS-FIXED]`: Kiểm tra `account_status = locked` & `locked_until > now()` khi đăng nhập; hiển thị lý do + thời điểm mở khóa; áp dụng rate limit chống brute-force.
- `BR-AUTH-05` `[TBD]` (`DEC-09`): Chặn hay cho đăng nhập khi `pending_verification`.
- `BR-AUTH-06` `[SRS-FIXED]`: Quên mật khẩu gửi **link đặt lại mật khẩu** qua Supabase Auth (không gửi mật khẩu random plain text).
- `BR-AUTH-07` `[SRS-FIXED]`: `/admin` kiểm tra `role === 'admin'` ở cả server/route guard **lẫn Supabase RLS**. Chặn `user` thường với thông báo *"Bạn không có quyền truy cập trang quản trị"*.
- `BR-AUTH-08` `[TBD]` (`DEC-13`): Thống nhất 1 UI login (`/login` hoặc modal) và quy tắc redirect sau đăng nhập.
- `BR-AUTH-09` `[TBD]` (`DEC-14`): Luồng quên mật khẩu Admin & nút `Nhập lại`.
- `BR-AUTH-10` `[CONFIRMED]`: Bỏ qua mục SRS 7.1.1.7 bị trùng tiêu đề Quên mật khẩu.

### 4.3 Đấu giá cốt lõi, Đăng bán & Bình luận (`BR-SELL`, `BR-BID`, `BR-CMT`)
- `BR-SELL-01` `[SRS-FIXED]`: User nhập `Tên SP`, `Chủng loại`, `Giá ban đầu` (`> 0`), `Bước giá` (`CFG-02`), `1–5 ảnh`, `Thông tin chi tiết`, `start_time`, `end_time`.
- `BR-SELL-02` `[CONFIRMED]`: `start_time >= now` (giờ server) và `end_time > start_time`.
- `BR-SELL-03` `[CONFIRMED]`: Tạo SP ở `approval_status = 'pending_review'`.
- `BR-BID-01` `[SRS-FIXED]`: **Công thức giá đặt hợp lệ (bắt buộc thỏa cả 2):**
  1. Nếu đã có bid: `bid_amount >= current_price + bid_step`. *(Lượt bid đầu tiên: chờ chốt ở `DEC-15`.)*
  2. `(bid_amount - starting_price) % bid_step === 0`. **(CẤM dùng `bid_amount % bid_step === 0`.)**
- `BR-BID-02` `[SRS-FIXED]`: Kiểm tra thời gian server, giá hiện tại và chèn bid + cập nhật `current_price` phải chạy **atomic trong 1 PostgreSQL transaction / Supabase RPC**.
- `BR-BID-03` `[SRS-FIXED]`: **Chặn tự đấu giá** (`seller_id === auth.uid()`).
- `BR-BID-04` `[SRS-FIXED]`: Chặn đặt giá khi `upcoming`, `ended`, chưa duyệt, hoặc tài khoản `locked`.
- `BR-BID-05` `[SRS-FIXED]`: Phát sự kiện **Supabase Realtime** để mọi người đang xem thấy ngay giá mới và dòng lịch sử mới.
- `BR-BID-06` `[CONFIRMED]`: Lịch sử đấu giá hiển thị `STT`, `Số tiền`, `Thời gian` (giờ server), `Thành viên`, nút `Xem tất cả`.
- `BR-BID-07` `[TBD]` (`DEC-01`): Tự động chốt phiên kết thúc, xử lý 0 lượt bid và quá hạn thanh toán (đấu giá lại vs chuyển người cao thứ 2).
- `BR-BID-08` `[TBD]` (`DEC-04`): Giữ hay bỏ `Auto-bid`.
- `BR-CMT-01` `[CONFIRMED]`: Chỉ User đăng nhập (không bị khóa) được bình luận; không để trống.
- `BR-CMT-02` `[TBD]` (`DEC-07`): Quyền sửa/xóa bình luận.

### 4.4 Thanh toán, Giao hàng & Hóa đơn (`BR-CHK`)
- `BR-CHK-01` `[SRS-FIXED]`: Mỗi lượt thắng là **1 sản phẩm duy nhất** (dùng `Checkbox`, bỏ cột số lượng > 1).
- `BR-CHK-02` `[SRS-FIXED]`: **KHÔNG** tự thu thập số thẻ ngân hàng (`Mã số thẻ`). Dùng cổng thanh toán bên thứ 3 hoặc mô phỏng VietQR/xác nhận.
- `BR-CHK-03` `[SRS-FIXED]`: Địa chỉ dùng `ComboBox` cho Tỉnh/Thành, Quận/Huyện, Phường/Xã; `address` >= 255 ký tự; `phone` kiểu `string`.
- `BR-CHK-04` `[TBD]` (`DEC-02`): Gộp luồng thanh toán còn **3 bước** (không chọn hình thức thanh toán 2 lần) + thêm mục **"Đơn chờ thanh toán"** trong Hồ sơ.
- `BR-CHK-05` `[TBD]` (`DEC-02`): Chốt dòng tiền (qua sàn hay trả thẳng người bán), phí dịch vụ (10% hay mức khác, ai chịu), thời hạn thanh toán và danh sách ngân hàng.
- `BR-CHK-06` `[CONFIRMED]`: Hóa đơn PDF hiển thị mã đơn, hạn thanh toán, người nhận, người bán, hình thức giao hàng/thanh toán, chi tiết tiền, nút `In hóa đơn (PDF)`.

### 4.5 Hồ sơ cá nhân & Lịch sử (`BR-USR`)
- `BR-USR-01` `[CONFIRMED]`: Sửa `Họ tên`, `Ngày sinh`, `CMND/CCCD`, `SĐT`, `Địa chỉ`; đổi mật khẩu bắt buộc nhập đúng mật khẩu hiện tại.
- `BR-USR-02` `[TBD]` (`DEC-05`): Khóa `username` không cho đổi.
- `BR-USR-03` `[TBD]` (`DEC-05`): Quy trình xác thực khi đổi `email`.
- `BR-USR-04` `[TBD]` (`DEC-03`): Điều kiện `Hủy đăng ký bán` & màn User sửa gửi lại SP bị `Không duyệt`.
- `BR-USR-05` `[TBD]` (`DEC-03`): Điều kiện `Hủy đấu giá` (khuyến nghị cấm rút bid).

### 4.6 Tư vấn trực tuyến (`BR-CHT`)
- `BR-CHT-01` `[CONFIRMED]`: Hiển thị hotline `CFG-06`; visitor hiển thị `Khách #<mã>` từ cookie 180 ngày, user hiển thị username; chặn gửi tin rỗng và giới hạn 5000 ký tự.
- `BR-CHT-02` `[CONFIRMED]` (`DEC-08`): Mỗi visitor/user có một hội thoại riêng với Admin. Visitor chỉ xem được lịch sử theo cookie hiện tại; user xem toàn bộ lịch sử của mình. Khi visitor đăng nhập, không gộp hội thoại cũ mà tạo hội thoại User-Admin mới.
- `BR-CHT-03` `[CONFIRMED]` (`DEC-08`): Admin Inbox hiển thị mọi hội thoại, sắp xếp theo tin mới nhất, có trạng thái mở/đóng, Admin phụ trách, đánh dấu chưa đọc và cập nhật realtime qua Supabase Realtime.

### 4.7 Quản trị hệ thống (`BR-ADM`)
- `BR-ADM-01` `[CONFIRMED]`: Lọc SP theo `Tên SP`, `Người đăng`, `Loại SP`, `Khoảng giá`, `Tình trạng`.
- `BR-ADM-02` `[SRS-FIXED]`: Tách bạch nút **`Duyệt`** và **`Sửa`** (không dùng chung 1 link `Tên sản phẩm`).
- `BR-ADM-03` `[SRS-FIXED]`: Khi chọn **`Không duyệt`**, bắt buộc nhập `Lý do không duyệt`.
- `BR-ADM-04` `[SRS-FIXED]`: **CẤM** Admin sửa giá, bước giá, thời gian hoặc xóa SP **đã có ít nhất 1 lượt bid**.
- `BR-ADM-05` `[CONFIRMED]`: Admin thêm SP hộ User có bước nhập `ID người đăng` → `Kiểm tra`.
- `BR-ADM-06` `[SRS-FIXED]`: Quản lý thành viên: **CẤM** đặt mật khẩu mặc định = ngày sinh; `email` kiểu `string(255)`.
- `BR-ADM-07` `[CONFIRMED]`/`[TBD]`: Khóa TV phải chọn `Từ >= hiện tại`, `Đến > Từ`, nhập `Lý do`; khuyến nghị xóa mềm (`deactivated`).
- `BR-ADM-08` `[SRS-FIXED]`: **CẤM xóa cứng (hard delete) giao dịch/dữ liệu tài chính**.
- `BR-ADM-09` `[CONFIRMED]`: Thống kê số lượng SP đã đấu giá theo Ngày / Tháng / Năm.
- `BR-ADM-10` `[TBD]` (`DEC-10`): CRUD danh mục sản phẩm.

### 4.8 Điểm cống hiến & Xếp hạng *(SRS Appendix — `[TBD]` `DEC-06`)*
> **Cấm AI tự code tính điểm tự động trước khi chốt `DEC-06`.** SRS gốc có lỗi: khoảng điểm chồng lấn (`< 0` trùng `-30 → 0`), ngưỡng Kim cương `> 2000` bất khả thi (+10/phiên thắng), ưu đãi "nhận 1 SP miễn phí" vô lý với sàn C2C, và một số hành vi trừ điểm cần rà soát lại.

---

## 5. Tổng hợp các mục `[TBD]` (`docs/DECISIONS.md`)

| Decision ID | Vấn đề chưa chốt | Rule ID ảnh hưởng |
| :--- | :--- | :--- |
| `DEC-01` | Tự động chốt phiên, xử lý 0 bid, quá hạn thanh toán (đấu giá lại vs người cao thứ 2). | `BR-BID-07`, 2.2, 2.3 |
| `DEC-02` | Dòng tiền, phí dịch vụ, thời hạn thanh toán, luồng checkout 3 bước, danh sách ngân hàng. | `BR-CHK-04`, `BR-CHK-05`, `CFG-07`, `CFG-10` |
| `DEC-03` | Điều kiện `Hủy đăng ký bán`, `Hủy đấu giá`, màn sửa SP bị từ chối. | `BR-USR-04`, `BR-USR-05` |
| `DEC-04` | Giữ hay bỏ `Auto-bid`. | `BR-BID-08` |
| `DEC-05` | Khóa `username` & xác thực khi đổi `email`. | `BR-USR-02`, `BR-USR-03` |
| `DEC-06` | Công thức điểm cống hiến, ngưỡng hạng & ưu đãi không vô lý. | Mục 4.8 |
| `DEC-07` | Quyền sửa/xóa bình luận. | `BR-CMT-02` |
| `DEC-08` | Admin Inbox chat tư vấn, cookie 180 ngày và lịch sử hội thoại Visitor/User. | `BR-CHT-01`, `BR-CHT-02`, `BR-CHT-03` |
| `DEC-09` | Phạm vi đa ngôn ngữ VI/EN & chặn login khi chưa verify email. | `BR-HOME-08`, `BR-AUTH-05` |
| `DEC-10` | Danh sách danh mục chuẩn & CRUD Danh mục ở Admin. | `CFG-04`, `BR-ADM-10` |
| `DEC-11` | Tiêu chí tab `Top đấu giá` & thêm tab `Sắp diễn ra`. | `BR-HOME-03` |
| `DEC-12` | Đăng nhập User bằng `Email`, `Username`, hay cả hai. | `BR-AUTH-02` |
| `DEC-13` | UI login thống nhất & redirect sau đăng nhập. | `BR-AUTH-08` |
| `DEC-14` | Quên mật khẩu Admin & giữ nút `Nhập lại`. | `BR-AUTH-09` |
| `DEC-15` | Lượt bid đầu tiên: `>= starting_price` hay `>= starting_price + bid_step`. | `BR-BID-01` |

---

## 6. Nhật ký thay đổi nghiệp vụ (Changelog)

| Phiên bản | Ngày | Rule ID / Mục | Nội dung thay đổi | Người duyệt |
| :--- | :--- | :--- | :--- | :--- |
| `1.0.0` | `2026-12-20` | Toàn bộ | Khởi tạo đặc tả nghiệp vụ chuẩn hóa cho dự án Website Đấu Giá (Next.js + Supabase) từ SRS v5.0, Mentor Review và Q&A bổ sung. | Baseline |
| `1.1.0` | `2026-12-21` | `DEC-08`, `BR-CHT-01..03` | Chốt chức năng tư vấn realtime: cookie Visitor 180 ngày, hội thoại riêng theo Visitor/User, không gộp khi đăng nhập, Admin Inbox, trạng thái mở/đóng, unread và tin nhắn text tối đa 5000 ký tự. | Developer |
