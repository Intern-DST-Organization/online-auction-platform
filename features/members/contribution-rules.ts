import type { MemberRank } from './types';

export const DEFAULT_CONTRIBUTION_POINTS = 10;

export type ContributionRuleCode =
  | 'WELCOME_BONUS'
  | 'JOIN_5_AUCTIONS'
  | 'WIN_AND_BUY'
  | 'LISTING_APPROVED'
  | 'INACTIVE_ACTIVITY_6M'
  | 'INACTIVE_LOGIN_6M'
  | 'BAD_PRODUCT'
  | 'UNHEALTHY_LISTING'
  | 'WIN_NO_CONTACT';

export interface ContributionRule {
  code: ContributionRuleCode;
  label: string;
  pointsDelta: number;
  type: 'bonus' | 'penalty';
  manualAllowed: boolean;
}

export const CONTRIBUTION_RULES: Record<ContributionRuleCode, ContributionRule> = {
  WELCOME_BONUS: {
    code: 'WELCOME_BONUS',
    label: 'Đăng ký thành viên mới',
    pointsDelta: 10,
    type: 'bonus',
    manualAllowed: false,
  },
  JOIN_5_AUCTIONS: {
    code: 'JOIN_5_AUCTIONS',
    label: 'Tham gia 5 phiên đấu giá',
    pointsDelta: 2,
    type: 'bonus',
    manualAllowed: false,
  },
  WIN_AND_BUY: {
    code: 'WIN_AND_BUY',
    label: 'Đấu giá thành công và mua sản phẩm',
    pointsDelta: 10,
    type: 'bonus',
    manualAllowed: true,
  },
  LISTING_APPROVED: {
    code: 'LISTING_APPROVED',
    label: 'Yêu cầu đăng đấu giá 1 sản phẩm được ban quản trị chấp nhận',
    pointsDelta: 5,
    type: 'bonus',
    manualAllowed: true,
  },
  INACTIVE_ACTIVITY_6M: {
    code: 'INACTIVE_ACTIVITY_6M',
    label: 'Không tham gia đấu giá hay yêu cầu đăng sản phẩm trong vòng 6 tháng',
    pointsDelta: -50,
    type: 'penalty',
    manualAllowed: false,
  },
  INACTIVE_LOGIN_6M: {
    code: 'INACTIVE_LOGIN_6M',
    label: 'Không đăng nhập trong vòng 6 tháng',
    pointsDelta: -50,
    type: 'penalty',
    manualAllowed: false,
  },
  BAD_PRODUCT: {
    code: 'BAD_PRODUCT',
    label: 'Sản phẩm không đúng mô tả, bị hư hỏng hoặc chất lượng kém',
    pointsDelta: -10,
    type: 'penalty',
    manualAllowed: true,
  },
  UNHEALTHY_LISTING: {
    code: 'UNHEALTHY_LISTING',
    label: 'Yêu cầu đấu giá sản phẩm không lành mạnh',
    pointsDelta: -10,
    type: 'penalty',
    manualAllowed: true,
  },
  WIN_NO_CONTACT: {
    code: 'WIN_NO_CONTACT',
    label: 'Thắng đấu giá nhưng không liên hệ với người đăng để mua sản phẩm',
    pointsDelta: -10,
    type: 'penalty',
    manualAllowed: true,
  },
};

export const MANUAL_CONTRIBUTION_RULES = Object.values(CONTRIBUTION_RULES).filter(
  (rule) => rule.manualAllowed,
);

export const MANUAL_CONTRIBUTION_RULE_CODES = MANUAL_CONTRIBUTION_RULES.map(
  (rule) => rule.code,
);

export type ContributionPenaltyAction =
  | 'NONE'
  | 'LOCK_7_DAYS'
  | 'LOCK_30_DAYS'
  | 'DELETE_ACCOUNT';

export interface ContributionTier {
  rank: MemberRank | 'none';
  label: string;
  discountPercent: number;
  discountScope: 'ALL_PRODUCTS' | 'NEXT_10_AUCTIONS' | 'NONE';
  freeMonthlyProduct: boolean;
  benefitText: string;
}

export interface ContributionPenalty {
  action: ContributionPenaltyAction;
  shouldWarn: boolean;
  lockDays: number | null;
  penaltyText: string;
}

export interface ContributionEvaluation {
  points: number;
  tier: ContributionTier;
  penalty: ContributionPenalty;
}

export const CONTRIBUTION_TIERS: Record<MemberRank | 'none', ContributionTier> = {
  diamond: {
    rank: 'diamond',
    label: 'Kim cương',
    discountPercent: 5,
    discountScope: 'ALL_PRODUCTS',
    freeMonthlyProduct: true,
    benefitText:
      'Được giảm 5% tổng giá trị sản phẩm và hàng tháng được nhận một sản phẩm bất kỳ miễn phí',
  },
  platinum: {
    rank: 'platinum',
    label: 'Bạch kim',
    discountPercent: 5,
    discountScope: 'ALL_PRODUCTS',
    freeMonthlyProduct: false,
    benefitText: 'Được giảm 5% tổng giá trị sản phẩm',
  },
  gold: {
    rank: 'gold',
    label: 'Vàng',
    discountPercent: 2,
    discountScope: 'ALL_PRODUCTS',
    freeMonthlyProduct: false,
    benefitText: 'Được giảm 2% tổng giá trị cho tất cả sản phẩm',
  },
  silver: {
    rank: 'silver',
    label: 'Bạc',
    discountPercent: 2,
    discountScope: 'NEXT_10_AUCTIONS',
    freeMonthlyProduct: false,
    benefitText:
      'Được giảm 2% tổng giá trị sản phẩm cho 10 sản phẩm đấu giá sắp tới',
  },
  bronze: {
    rank: 'bronze',
    label: 'Đồng',
    discountPercent: 0,
    discountScope: 'NONE',
    freeMonthlyProduct: false,
    benefitText: '',
  },
  none: {
    rank: 'none',
    label: 'Chưa xếp hạng',
    discountPercent: 0,
    discountScope: 'NONE',
    freeMonthlyProduct: false,
    benefitText: '',
  },
};

export function evaluateContributionStatus(points: number): ContributionEvaluation {
  // 1. Xếp hạng & ưu đãi (>= 0)
  if (points > 2000) {
    return {
      points,
      tier: CONTRIBUTION_TIERS.diamond,
      penalty: {
        action: 'NONE',
        shouldWarn: false,
        lockDays: null,
        penaltyText: '',
      },
    };
  }
  if (points >= 1000) {
    return {
      points,
      tier: CONTRIBUTION_TIERS.platinum,
      penalty: {
        action: 'NONE',
        shouldWarn: false,
        lockDays: null,
        penaltyText: '',
      },
    };
  }
  if (points >= 500) {
    return {
      points,
      tier: CONTRIBUTION_TIERS.gold,
      penalty: {
        action: 'NONE',
        shouldWarn: false,
        lockDays: null,
        penaltyText: '',
      },
    };
  }
  if (points >= 200) {
    return {
      points,
      tier: CONTRIBUTION_TIERS.silver,
      penalty: {
        action: 'NONE',
        shouldWarn: false,
        lockDays: null,
        penaltyText: '',
      },
    };
  }
  if (points >= 0) {
    return {
      points,
      tier: CONTRIBUTION_TIERS.bronze,
      penalty: {
        action: 'NONE',
        shouldWarn: false,
        lockDays: null,
        penaltyText: '',
      },
    };
  }

  // 2. Chế tài (< 0)
  if (points < -50) {
    return {
      points,
      tier: CONTRIBUTION_TIERS.none,
      penalty: {
        action: 'DELETE_ACCOUNT',
        shouldWarn: true,
        lockDays: null,
        penaltyText: 'Bị nhắc nhở • Xóa tài khoản',
      },
    };
  }
  if (points < -30) {
    return {
      points,
      tier: CONTRIBUTION_TIERS.none,
      penalty: {
        action: 'LOCK_30_DAYS',
        shouldWarn: true,
        lockDays: 30,
        penaltyText: 'Bị nhắc nhở • Khóa tài khoản 1 tháng',
      },
    };
  }

  // -30 <= points < 0
  return {
    points,
    tier: CONTRIBUTION_TIERS.none,
    penalty: {
      action: 'LOCK_7_DAYS',
      shouldWarn: true,
      lockDays: 7,
      penaltyText: 'Bị nhắc nhở • Khóa tài khoản 1 tuần',
    },
  };
}