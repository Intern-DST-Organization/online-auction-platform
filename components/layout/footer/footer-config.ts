export interface FooterLinkItem {
  label: string;
  href: string;
}

export interface FooterLinkColumn {
  heading: string;
  links: readonly FooterLinkItem[];
}

export const FOOTER_BRAND = {
  name: 'AuctionHub',
  href: '/',
  description:
    'Sàn đấu giá trực tuyến minh bạch và uy tín. Kết nối người mua và người bán với quy trình kiểm định chặt chẽ, thanh toán an toàn.',
} as const;

export const FOOTER_TRUST_BADGES = [
  { id: 'verified', label: 'Đã kiểm định' },
  { id: 'ssl', label: 'Thanh toán SSL' },
] as const;

export const FOOTER_COLUMNS: readonly FooterLinkColumn[] = [
  {
    heading: 'KHÁM PHÁ',
    links: [
      { label: 'Đấu giá đang diễn ra', href: '/auctions?status=active' },
      { label: 'Danh mục sản phẩm', href: '/categories' },
      { label: 'Phiên sắp kết thúc', href: '/auctions?sort=ending-soon' },
      { label: 'Yêu cầu đấu giá', href: '/auction-requests/new' },
    ],
  },
  {
    heading: 'HỖ TRỢ KHÁCH HÀNG',
    links: [
      { label: 'Trung tâm trợ giúp', href: '/support' },
      { label: 'Hướng dẫn tham gia đấu giá', href: '/guide' },
      { label: 'Chính sách đổi trả & hoàn tiền', href: '/policies/refund' },
      { label: 'Tư vấn trực tuyến 24/7', href: '/support#chat' },
    ],
  },
] as const;

export const FOOTER_CONTACT = {
  heading: 'LIÊN HỆ',
  hotlineLabel: 'Hotline:',
  hotline: '1900 1234',
  hotlineHref: 'tel:19001234',
  email: 'support@auctionhub.vn',
  emailHref: 'mailto:support@auctionhub.vn',
  address: 'Tầng 12, Tòa nhà Innovation, Quận 1, TP. Hồ Chí Minh',
} as const;

export const FOOTER_BOTTOM = {
  copyright: '© 2026 AuctionHub. Bảo lưu mọi quyền.',
  legalLinks: [
    { label: 'Điều khoản dịch vụ', href: '/policies/terms' },
    { label: 'Chính sách bảo mật', href: '/policies/privacy' },
    { label: 'Quy chế hoạt động', href: '/policies/rules' },
  ] as readonly FooterLinkItem[],
} as const;
