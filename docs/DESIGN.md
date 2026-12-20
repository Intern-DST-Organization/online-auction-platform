# DESIGN.md — Tài liệu Thiết kế Giao diện (UI Living Document)

> **Mục đích:** Chuẩn hóa toàn bộ Design Tokens, Typography, Layout, Trạng thái Component và Luồng UI cho **Online Auction Platform** (Light Mode, Mobile-first `390px` → Desktop `1440px`).
> **Thứ tự ưu tiên:** Khi có xung đột giữa tài liệu này và nghiệp vụ, áp dụng theo thứ tự: `docs/DECISIONS.md` > `docs/BUSINESS_LOGIC.md` > `docs/DESIGN.md`.

---

## 1. Brand & Aesthetic

- **Phong cách:** Minimalist SaaS E-commerce — chuyên nghiệp, minh bạch, tạo cảm giác **khẩn trương nhưng điềm tĩnh** (*calm urgency*) cho các phiên đấu giá trực tuyến.
- **Nền tảng hiển thị:** Ưu tiên **Light Mode**, khoảng trắng thoáng, viền phân tách mảnh (`#E2E8F0` / `#BEC8D2`), đổ bóng nhẹ nhàng.
- **Asset / Icon:** `[TBD - cần xác nhận asset trong repo]` (dùng icon thư viện chuẩn hoặc SVG tối giản, không hardcode đường dẫn ngoài repo).

---

## 2. Design Tokens

### 2.1 Màu sắc (Color Palette)
- **Surface & Background:**
  - `background` / `surface`: `#f9f9f9` (nền tổng thể)
  - `surface-container-lowest`: `#ffffff` (card, modal, bảng dữ liệu)
  - `surface-container-low`: `#f3f3f4`
  - `surface-container`: `#eeeeee`
  - `surface-container-high`: `#e8e8e8`
  - `surface-container-highest`: `#e2e2e2`
- **Text & Borders:**
  - `on-surface` / `on-background`: `#1a1c1c` (chữ chính, độ tương phản cao)
  - `on-surface-variant`: `#3e4850` (chữ phụ, label)
  - `outline`: `#6e7881`
  - `outline-variant`: `#bec8d2` (viền input, divider)
- **Brand & Interactive (Primary / Secondary):**
  - `primary`: `#006591` (`on-primary`: `#ffffff`)
  - `primary-container`: `#0ea5e9` (`on-primary-container`: `#003751`) — CTA chính, nút **Đặt giá thầu**, trạng thái active
  - `secondary`: `#006398` (`secondary-container`: `#5bb8fe`)
- **Urgent & Error (Đếm ngược / Cảnh báo):**
  - `tertiary` / Urgent Accent: `#b91a24` / `#ef4444` — dành riêng cho đồng hồ đếm ngược sắp hết giờ, cảnh báo bị vượt giá (*outbid*)
  - `error`: `#ba1a1a` (`on-error`: `#ffffff`, `error-container`: `#ffdad6`, `on-error-container`: `#93000a`)

### 2.2 Typography
- **Font chính:** `Inter` (sử dụng `tabular-nums` cho toàn bộ giá tiền VND và đồng hồ đếm ngược để tránh nhảy layout khi số thay đổi).
- **Scale:**
  - `display-lg`: `40px` / `48px`, weight `700`, letter-spacing `-0.02em`
  - `headline-lg`: `32px` / `40px`, weight `600`, letter-spacing `-0.01em`
  - `headline-md`: `24px` / `32px`, weight `600`, letter-spacing `-0.01em`
  - `headline-sm`: `18px` / `24px`, weight `600`
  - `body-lg`: `16px` / `24px`, weight `400`
  - `body-md`: `14px` / `20px`, weight `400`
  - `body-sm`: `12px` / `16px`, weight `400`
  - `label-md`: `14px` / `20px`, weight `500`
  - `label-sm`: `12px` / `16px`, weight `500`
  - `tabular-nums`: `14px` / `20px`, weight `600`

### 2.3 Bo góc & Khoảng cách (Radius & Spacing)
- **Border Radius:** `sm` (`0.25rem`), `DEFAULT` (`0.5rem`), `md` (`0.75rem`), `lg` (`1rem`), `xl` (`1.5rem`), `full` (`9999px`).
- **Spacing (4px/8px grid):** `xs` (`0.25rem`), `sm` (`0.5rem`), `md` (`1rem`), `lg` (`1.5rem`), `xl` (`2.5rem`), `2xl` (`4rem`).
- **Grid & Margins:** 12-column fluid grid; gutter `1.5rem` (`24px`); outer margin `16px` (mobile `390px`) → `32px` (desktop `1440px`).

---

## 3. Quy chuẩn Layout, Responsive & Trạng thái Component

- **Mobile-first (`390px` → `1440px`):**
  - Chuyển bảng dữ liệu rộng (lịch sử đấu giá, danh sách sản phẩm/giao dịch Admin) sang dạng **card list** hoặc bọc scroll ngang gọn gàng trên mobile.
  - Ghim thanh hành động chính (`sticky bottom-0`) cho các nút quan trọng như **Đặt giá thầu**, **Thanh toán**.
- **4 trạng thái bắt buộc của mọi màn hình/component lấy dữ liệu:**
  1. **Loading / Submitting:** Skeleton hoặc spinner rõ ràng, disable nút bấm khi đang gửi request.
  2. **Empty State:** Thông báo thân thiện bằng tiếng Việt kèm hướng dẫn/CTA phù hợp.
  3. **Error State:** Hiển thị thông báo lỗi tiếng Việt rõ ràng; lỗi validation form hiển thị **ngay bên dưới đúng ô input bị sai/trống**.
  4. **Disabled State:** Vô hiệu hóa thao tác khi chưa đăng nhập, tài khoản bị khóa, phiên chưa mở (`upcoming`) hoặc đã kết thúc (`ended`).

---

## 4. Bản đồ Luồng UI & Màn hình chính

### 4.1 Luồng Public & Xác thực (`visitor`)
- **Trang chủ (Desktop & Mobile):** Thanh tìm kiếm, bộ lọc danh mục, các tab trạng thái phiên đấu giá, lưới thẻ sản phẩm (ảnh, tên, giá hiện tại, đếm ngược, nhãn nổi bật `Hot`).
- **Chi tiết sản phẩm đấu giá (Desktop & Mobile):** Gallery ảnh, thông tin sản phẩm, đồng hồ đếm ngược, form đặt giá thầu (ghim `sticky bottom-0` trên mobile), bảng lịch sử đặt giá (realtime), khu vực bình luận.
- **Đăng nhập / Đăng ký / Quên mật khẩu (Desktop & Mobile):** Form xác thực, kiểm tra đủ 18 tuổi khi đăng ký, hiển thị lỗi ngay dưới input.
- **Chat tư vấn trực tuyến (Desktop & Mobile):** Khung chat hỗ trợ cho Visitor/User.

### 4.2 Luồng Thành viên (`user`)
- **Yêu cầu đấu giá sản phẩm (Desktop & Mobile):** Form gửi thông tin sản phẩm mới (`pending_review`).
- **Quản lý hồ sơ & Lịch sử (Desktop & Mobile):** Thông tin cá nhân, lịch sử đặt giá, lịch sử sản phẩm đã đăng bán, đơn thắng đấu giá.
- **Luồng Thanh toán & Đơn hàng (Desktop & Mobile):** Chọn địa chỉ & hình thức giao hàng → Thanh toán đơn thắng → Xem tình trạng đơn hàng & hóa đơn điện tử.

### 4.3 Luồng Quản trị (`admin`)
- **Đăng nhập Admin:** Cổng đăng nhập riêng cho quản trị viên.
- **Dashboard & Thống kê (Mobile & Desktop):** Tổng quan số liệu phiên đấu giá, giao dịch, doanh thu.
- **Quản lý sản phẩm & Thêm/Cập nhật sản phẩm (Desktop & Mobile):** Danh sách kiểm duyệt (`pending_review`), thao tác Duyệt / Không duyệt (bắt buộc lý do), Thêm / Sửa sản phẩm.
- **Quản lý thành viên:** Danh sách, lọc, thêm thành viên, khóa / mở khóa tài khoản.
- **Quản lý giao dịch & Thống kê:** Danh sách hóa đơn/giao dịch, bộ lọc trạng thái.

---

## 5. Đối chiếu lệch pha giữa Thiết kế Stitch và Nghiệp vụ (`docs/BUSINESS_LOGIC.md`)

> **Lưu ý:** Nếu phát hiện điểm lệch pha hoặc chạm mục `[TBD]`, **BẮT BUỘC** tuân thủ `docs/DECISIONS.md` và `docs/BUSINESS_LOGIC.md`, không tự ý code theo UI mẫu nếu trái nghiệp vụ.

| Hạng mục | Thiết kế Stitch | Nghiệp vụ (`BUSINESS_LOGIC.md` / `DECISIONS.md`) | Hành động |
| :--- | :--- | :--- | :--- |
| **Thanh toán & Giỏ hàng** | Có màn hình tên mang ngữ nghĩa "Giỏ hàng / Thanh toán" | Mỗi lượt đấu giá là **1 sản phẩm duy nhất** (không làm giỏ hàng bán lẻ số lượng > 1); luồng thanh toán 3 bước đang `[TBD]` (`DEC-02`). | Dùng luồng thanh toán đơn thắng 1 sản phẩm; chờ chốt `DEC-02`. |
| **Hỗ trợ Chat Admin** | Có màn hình Chat cho Visitor/User | Thiếu màn hình **Admin Inbox** để Admin trả lời chat (`[TBD]` `DEC-08`). | Chờ chốt `DEC-08` trước khi code Admin Inbox. |
| **Sửa SP bị từ chối** | Chưa tách rõ màn hình User sửa lại SP bị "Không duyệt" | `[TBD]` `BR-USR-04` (thiếu màn hình ở SRS gốc). | Chờ chốt `DEC-03` / `BR-USR-04`. |
| **Ngôn ngữ giao diện** | Một số tên token/mô tả bằng tiếng Anh | Giao diện mặc định **Tiếng Việt** (`BR-HOME-08` `[TBD]` `DEC-09` cho đa ngôn ngữ). | Toàn bộ nhãn UI hiển thị Tiếng Việt. |
