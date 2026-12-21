# DECISIONS.md — Danh sách nghiệp vụ TBD (Chưa chốt)

> **Quy tắc bắt buộc:** Nếu task liên quan đến bất kỳ mục `TBD` nào dưới đây mà chưa có **Quyết định cuối cùng**, AI và developer phải **DỪNG LẠI** hỏi mentor/team để chốt trước khi code.

| ID | Vấn đề | Trạng thái | Quyết định cuối cùng | Ngày chốt |
| :--- | :--- | :--- | :--- | :--- |
| TBD-01 | Xử lý khi phiên kết thúc mà 0 ai đặt giá, hoặc người thắng quá hạn thanh toán (đấu giá lại hay chuyển cho người cao thứ 2). | `TBD` | — | — |
| TBD-02 | Dòng tiền thanh toán (chuyển thẳng người bán hay qua tài khoản sàn), phí dịch vụ (mức % và ai trả), thời hạn thanh toán (2h hay nới rộng cho tiền mặt/chuyển khoản), và luồng gộp bước chọn giao hàng / thanh toán. | `TBD` | — | — |
| TBD-03 | Quyền & điều kiện hủy đăng ký bán / hủy lượt đặt giá đã gửi. | `TBD` | — | — |
| TBD-04 | Có làm Auto-bid (đấu giá tự động) hay bỏ hẳn. | `TBD` | — | — |
| TBD-05 | Cho phép User đổi `username` / quy trình xác thực khi đổi `email`. | `TBD` | — | — |
| TBD-06 | Quy tắc tính & phân ngưỡng điểm cống hiến (khắc phục khoảng điểm chồng nhau và ưu đãi hạng Kim cương vô lý). | `TBD` | — | — |
| TBD-07 | Quyền sửa/xóa bình luận của User và Admin. | `TBD` | — | — |
| TBD-08 | Hộp thư Admin trả lời chat tư vấn & cách định danh phiên chat của Visitor. | `CONFIRMED` | Visitor được định danh bằng cookie tồn tại 180 ngày, hiển thị dạng `Khách #<mã>`. Mỗi Visitor/User có một hội thoại riêng với Admin; Visitor chỉ xem được lịch sử trong cookie hiện tại, User xem toàn bộ lịch sử của mình, Admin xem tất cả hội thoại. Khi Visitor đăng nhập, không gộp hội thoại cũ; tạo hội thoại User-Admin mới. Hội thoại có trạng thái mở/đóng và Admin phụ trách; tin nhắn chỉ là text, tối đa 5000 ký tự, realtime qua Supabase Realtime. | `2026-12-21` |
| TBD-09 | Phạm vi đa ngôn ngữ VI/EN (chỉ nhãn tĩnh UI hay cả nội dung SP) và chính sách xác thực email khi đăng nhập. | `TBD` | — | — |
