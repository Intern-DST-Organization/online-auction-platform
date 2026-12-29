'use client';

import { Button, Collapse } from 'antd';
import Link from 'next/link';

const GENERAL_RULES = [
  {
    number: '1. Minh bạch & Công bằng tuyệt đối',
    description:
      'Mọi lượt trả giá đều được ghi nhận theo thời gian thực của hệ thống. Nghiêm cấm mọi hành vi sử dụng phần mềm tự động (bot), thông đồng đẩy giá, tự đấu giá sản phẩm của chính mình hoặc gây nhiễu hệ thống.',
  },
  {
    number: '2. Hàng hóa & Sản phẩm hợp lệ',
    description:
      'Tất cả sản phẩm đăng bán trên AuctionHub đều phải có thông tin rõ ràng, trung thực và được quản trị viên kiểm duyệt trước khi mở phiên đấu giá. Tuyệt đối cấm các mặt hàng vi phạm pháp luật.',
  },
  {
    number: '3. Bảo mật thông tin tài khoản',
    description:
      'Thành viên phải đủ 18 tuổi trở lên và chịu trách nhiệm bảo mật thông tin đăng nhập. Mọi lượt đặt giá hoặc giao dịch phát sinh từ tài khoản đã xác thực được xem là ý chí tự nguyện của chủ tài khoản.',
  },
  {
    number: '4. Giải quyết tranh chấp',
    description:
      'Trong trường hợp phát sinh khiếu nại về tình trạng sản phẩm hoặc kết quả phiên đấu giá, AuctionHub đóng vai trò trung gian phân xử dựa trên dữ liệu lịch sử hệ thống.',
  },
];

const BIDDING_STEPS = [
  {
    step: 'Bước 01',
    title: 'Đăng ký & Xác thực tài khoản',
    description:
      'Hoàn tất đăng ký tài khoản với thông tin chính xác (Họ tên, Email, SĐT, CMND/CCCD, Địa chỉ) và xác nhận đủ 18 tuổi trở lên để tham gia giao dịch.',
    footer: 'Hỗ trợ đăng nhập Email & Google',
  },
  {
    step: 'Bước 02',
    title: 'Tìm kiếm & Theo dõi phiên',
    description:
      'Khám phá các sản phẩm đã được kiểm duyệt, kiểm tra giá khởi điểm, bước giá quy định và thời gian bắt đầu / kết thúc của từng phiên.',
    footer: 'Cập nhật trạng thái realtime',
  },
  {
    step: 'Bước 03',
    title: 'Bước giá & Trả giá hợp lệ',
    description:
      'Mỗi lượt trả giá phải lớn hơn hoặc bằng giá hiện tại cộng tối thiểu 1 bước giá, đồng thời mức chênh lệch so với giá khởi điểm phải chia hết cho bước giá.',
    footer: 'Không được tự đấu giá SP của mình',
  },
  {
    step: 'Bước 04',
    title: 'Thanh toán & Nhận hàng',
    description:
      'Khi phiên kết thúc, người trả giá hợp lệ cao nhất sẽ tiến hành xác nhận địa chỉ nhận hàng, chọn hình thức giao hàng và thanh toán đơn thắng.',
    footer: 'Mỗi đơn thắng là 1 sản phẩm',
  },
];

const FAQ_ITEMS = [
  {
    key: '1',
    label: 'Làm thế nào để tham gia đặt giá thầu trên AuctionHub?',
    children: (
      <p className="text-sm text-[#3e4850] leading-relaxed">
        Bạn cần đăng ký và đăng nhập tài khoản thành viên (từ 18 tuổi trở lên). Sau đó truy cập trang chi tiết sản phẩm đang trong thời gian mở phiên, nhập mức giá hợp lệ theo bước giá quy định và bấm nút &quot;Đặt giá thầu&quot;.
      </p>
    ),
  },
  {
    key: '2',
    label: 'Công thức tính giá đặt hợp lệ là gì?',
    children: (
      <p className="text-sm text-[#3e4850] leading-relaxed">
        Giá đặt phải lớn hơn hoặc bằng giá hiện tại cộng bước giá, đồng thời hiệu số giữa giá đặt và giá khởi điểm phải chia hết cho bước giá: (Giá đặt - Giá khởi điểm) % Bước giá = 0.
      </p>
    ),
  },
  {
    key: '3',
    label: 'Tôi có thể tự đấu giá sản phẩm do chính mình đăng bán không?',
    children: (
      <p className="text-sm text-[#3e4850] leading-relaxed">
        Không. Hệ thống nghiêm cấm và tự động chặn hành vi người bán tự đặt giá trên sản phẩm của chính mình để đảm bảo tính minh bạch và công bằng cho mọi người mua.
      </p>
    ),
  },
  {
    key: '4',
    label: 'Tôi có thể đăng bán sản phẩm của mình như thế nào?',
    children: (
      <p className="text-sm text-[#3e4850] leading-relaxed">
        Thành viên đã đăng nhập có thể gửi yêu cầu đăng bán sản phẩm kèm hình ảnh, giá khởi điểm, bước giá và thời gian đấu giá. Sau khi quản trị viên kiểm duyệt đạt yêu cầu, phiên đấu giá sẽ tự động mở theo đúng lịch trình.
      </p>
    ),
  },
];

export function GuideContentClient() {
  return (
    <div className="bg-[#f9f9f9] text-[#1a1c1c]">
      {/* Hero */}
      <section className="bg-white border-b border-[#e2e8f0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c9e6ff] px-3 py-1 text-xs font-semibold text-[#004c6e] mb-4">
            Trung tâm Thông tin &amp; Pháp lý
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1a1c1c] tracking-tight">
            Hướng dẫn &amp; Quy định Đấu giá
          </h1>
          <p className="text-sm sm:text-base text-[#3e4850] mt-2.5 max-w-2xl">
            Tìm hiểu quy trình tham gia đấu giá trực tuyến an toàn, minh bạch và hiệu quả trên AuctionHub. Nắm vững các quy tắc để tối ưu hóa cơ hội chiến thắng của bạn.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 mt-6">
            <a
              href="#quy-dinh-chung"
              className="rounded-lg border border-[#bec8d2] bg-[#f9f9f9] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#1a1c1c] hover:border-[#006591] hover:text-[#006591] transition-colors"
            >
              Quy định chung
            </a>
            <a
              href="#quy-dinh-dang-ky"
              className="rounded-lg border border-[#bec8d2] bg-[#f9f9f9] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#1a1c1c] hover:border-[#006591] hover:text-[#006591] transition-colors"
            >
              Quy định đăng ký
            </a>
            <a
              href="#faq"
              className="rounded-lg border border-[#bec8d2] bg-[#f9f9f9] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#1a1c1c] hover:border-[#006591] hover:text-[#006591] transition-colors"
            >
              Câu hỏi thường gặp
            </a>
          </div>
        </div>
      </section>

      {/* Phần 01: Quy định chung */}
      <section id="quy-dinh-chung" className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6e7881]">
          Phần 01
        </p>
        <h2 className="text-2xl font-bold text-[#1a1c1c] mt-1">
          Quy định chung của Website
        </h2>
        <p className="text-sm text-[#3e4850] mt-1 max-w-2xl">
          Mọi thành viên tham gia sàn giao dịch AuctionHub đều phải tuân thủ các nguyên tắc cốt lõi nhằm đảm bảo môi trường đấu giá công bằng và tin cậy.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          {GENERAL_RULES.map((rule) => (
            <div
              key={rule.number}
              className="bg-white rounded-xl border border-[#bec8d2]/70 p-5 sm:p-6 shadow-xs"
            >
              <h3 className="text-base font-semibold text-[#1a1c1c]">
                {rule.number}
              </h3>
              <p className="text-sm text-[#3e4850] mt-2 leading-relaxed">
                {rule.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Phần 02: Quy định đăng ký & Tham gia đấu giá */}
      <section
        id="quy-dinh-dang-ky"
        className="bg-white border-y border-[#e2e8f0] py-12"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6e7881]">
            Phần 02
          </p>
          <h2 className="text-2xl font-bold text-[#1a1c1c] mt-1">
            Quy định đăng ký &amp; Tham gia đấu giá
          </h2>
          <p className="text-sm text-[#3e4850] mt-1">
            Quy trình 4 bước tiêu chuẩn giúp bạn đủ điều kiện đặt giá và hoàn tất giao dịch một cách nhanh chóng.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            {BIDDING_STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-[#f9f9f9] rounded-xl border border-[#bec8d2]/70 p-5 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block rounded-md bg-[#c9e6ff] px-2.5 py-0.5 text-xs font-semibold text-[#004c6e]">
                    {item.step}
                  </span>
                  <h3 className="text-base font-semibold text-[#1a1c1c] mt-3">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#3e4850] mt-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <p className="text-xs text-[#6e7881] mt-4 pt-3 border-t border-[#e2e8f0]">
                  {item.footer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Phần 03: FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6e7881]">
            Phần 03
          </p>
          <h2 className="text-2xl font-bold text-[#1a1c1c] mt-1">
            Câu hỏi thường gặp (FAQ)
          </h2>
          <p className="text-sm text-[#3e4850] mt-1">
            Giải đáp nhanh các thắc mắc phổ biến nhất của người tham gia đấu giá.
          </p>
        </div>

        <Collapse
          accordion
          defaultActiveKey={['1']}
          items={FAQ_ITEMS}
          className="!bg-white !border-[#bec8d2]/70 !rounded-xl"
        />
      </section>

      {/* Banner hỗ trợ cuối trang */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-12">
        <div className="rounded-2xl bg-[#c9e6ff]/60 border border-[#89ceff] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-[#003751]">Cần hỗ trợ thêm?</h3>
            <p className="text-sm text-[#004c6e] mt-1">
              Đội ngũ chuyên viên tư vấn của AuctionHub luôn sẵn sàng giải đáp mọi thắc mắc về quy trình, thủ tục và hỗ trợ kỹ thuật.
            </p>
          </div>
          <Link href="/categories" className="shrink-0">
            <Button
              type="primary"
              size="large"
              className="!bg-[#006591] hover:!bg-[#004c6e] !font-semibold !rounded-xl"
            >
              Khám phá phiên đấu giá
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
