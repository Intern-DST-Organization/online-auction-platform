export type AuctionStatus = "upcoming" | "active" | "ended";

export type AuctionTab = "active" | "ended" | "results" | "top";

export type PriceRangeKey =
  | "all"
  | "0-100k"
  | "100k-500k"
  | "500k-1m"
  | "1m-5m"
  | "over-5m";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

export interface AuctionProduct {
  id: string;
  title: string;
  description: string;
  startingPrice: number;
  currentPrice: number;
  bidStep: number;
  startTime: string;
  endTime: string;
  approvalStatus: "pending_review" | "approved" | "rejected" | "cancelled";
  isHot: boolean;
  category: CategoryItem | null;
  bidCount: number;
  status: AuctionStatus;
  imageUrl: string | null;
}

export interface AuctionBid {
  id: string;
  bidderId: string;
  bidderUsername: string | null;
  bidAmount: number;
  createdAt: string;
}

export interface AuctionComment {
  id: string;
  userId: string;
  userName: string;
  userAvatarUrl: string | null;
  content: string;
  createdAt: string;
}

export interface AuctionProductDetail extends AuctionProduct {
  sellerId: string;
  bids: AuctionBid[];
  comments: AuctionComment[];
}