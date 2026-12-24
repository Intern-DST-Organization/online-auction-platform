export type BidHistoryStatus =
  | 'leading'       // Đang dẫn đầu
  | 'outbid'        // Bị vượt giá
  | 'won_pending'   // Đã thắng • Chờ thanh toán
  | 'won_completed' // Đã hoàn tất giao hàng
  | 'lost';         // Đã kết thúc • Hoàn cọc / Không trúng

export type BidHistoryFilterTab =
  | 'all'
  | 'leading'
  | 'outbid'
  | 'won'
  | 'lost';

export interface BidHistorySummary {
  totalParticipated: number;
  leadingCount: number;
  wonCount: number;
  totalWonValue: number;
}

export interface BidHistoryRow {
  productId: string;
  productCode: string;
  productTitle: string;
  categoryName: string;
  thumbnailUrl: string | null;
  myHighestBid: number;
  currentHighestBid: number;
  updatedAt: string; // ISO string
  status: BidHistoryStatus;
  orderId: string | null;
}

export interface BidHistoryPageData {
  summary: BidHistorySummary;
  rows: BidHistoryRow[];
  referenceTimeMs: number;
}
