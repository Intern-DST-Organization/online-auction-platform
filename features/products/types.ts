export type ApprovalStatus =
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export type ProductViewTab = 'active' | 'trash';

export type PriceRangeFilter =
  | 'all'
  | 'under_10m'
  | '10m_to_50m'
  | '50m_to_100m'
  | 'over_100m';

export const PRODUCT_CONDITIONS = [
  'Mới 100%',
  'Like New (98%)',
  'Cổ vật',
  'Đã qua sử dụng',
] as const;

export type ProductCondition = (typeof PRODUCT_CONDITIONS)[number];

export const APPROVAL_STATUS_META: Record<
  ApprovalStatus,
  { label: string; badgeClass: string }
> = {
  pending_review: {
    label: 'Chưa duyệt',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  approved: {
    label: 'Được đăng',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  rejected: {
    label: 'Không được đăng',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  cancelled: {
    label: 'Đã hủy',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export const PRICE_RANGE_OPTIONS: { value: PriceRangeFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả mức giá' },
  { value: 'under_10m', label: 'Dưới 10.000.000 đ' },
  { value: '10m_to_50m', label: '10 - 50 triệu đ' },
  { value: '50m_to_100m', label: '50 - 100 triệu đ' },
  { value: 'over_100m', label: 'Trên 100.000.000 đ' },
];

export interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

export interface SellerOption {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  productCount: number;
}

export interface ProductItem {
  id: string;
  shortCode: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
  sellerAvatarUrl: string | null;
  sellerCreatedAt: string | null;
  sellerProductCount: number;
  startingPrice: number;
  bidStep: number;
  startTime: string | null;
  endTime: string | null;
  approvalStatus: ApprovalStatus;
  rejectReason: string | null;
  condition: string;
  imageUrl: string | null;
  createdAt: string;
  deletedAt: string | null;
  deleteReason: string | null;
}

export interface ProductFilterValues {
  title: string;
  categoryId: string;
  sellerName: string;
  priceRange: PriceRangeFilter;
  condition: string;
}

export interface ProductActionResult {
  success: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}