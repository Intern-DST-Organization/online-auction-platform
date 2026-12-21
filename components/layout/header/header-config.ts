export interface HeaderNavItem {
  label: string;
  href: string;
  matchPrefixes?: string[];
}

export const HEADER_BRAND = {
  name: 'AuctionHub',
  href: '/',
} as const;

export const HEADER_TOP_BAR = {
  trustText: 'Đấu giá minh bạch • Bảo vệ người mua 100% • Hotline:',
  hotline: '1900 1234',
  promoText: 'Phiên đấu giá giờ vàng từ 1.000đ mỗi ngày!',
} as const;

export const HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [
  {
    label: 'Đấu giá trực tuyến',
    href: '/',
    matchPrefixes: ['/auctions'],
  },
  {
    label: 'Danh mục',
    href: '/categories',
  },
  {
    label: 'Yêu cầu đấu giá',
    href: '/auction-requests/new',
    matchPrefixes: ['/auction-requests'],
  },
  {
    label: 'Hướng dẫn',
    href: '/guide',
  },
] as const;

export const HEADER_COPY = {
  searchPlaceholder: 'Tìm sản phẩm...',
  searchLabel: 'Tìm kiếm sản phẩm đấu giá',
  notificationsLabel: 'Thông báo',
  ordersLabel: 'Đơn thắng đấu giá',
  loginLabel: 'Đăng nhập',
  registerLabel: 'Đăng ký',
  openMenuLabel: 'Mở menu điều hướng',
  closeMenuLabel: 'Đóng menu điều hướng',
  menuTitle: 'Menu',
  userMenuLabel: 'Menu tài khoản',
  profileLabel: 'Hồ sơ cá nhân',
  myRequestsLabel: 'Yêu cầu đấu giá của tôi',
  adminLabel: 'Trang quản trị',
  logoutLabel: 'Đăng xuất',
  loggingOutLabel: 'Đang đăng xuất...',
} as const;

export const HEADER_ROUTES = {
  auctions: '/auctions',
  notifications: '/notifications',
  orders: '/orders',
  login: '/login',
  register: '/register',
  profile: '/profile',
  myRequests: '/auction-requests/new',
  admin: '/admin',
} as const;
