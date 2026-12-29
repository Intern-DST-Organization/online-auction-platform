import * as yup from 'yup';
import {
  DEFAULT_CONTRIBUTION_POINTS,
  MANUAL_CONTRIBUTION_RULE_CODES,
} from './contribution-rules';
import type { MemberRank } from './types';

export const MEMBER_RANKS: MemberRank[] = [
  'diamond',
  'platinum',
  'gold',
  'silver',
  'bronze',
];

export const memberFilterSchema = yup.object({
  memberCode: yup.string().trim().max(30, 'Mã ID tối đa 30 ký tự').default(''),
  fullName: yup.string().trim().max(100, 'Tên tối đa 100 ký tự').default(''),
  address: yup.string().trim().max(150, 'Địa chỉ tối đa 150 ký tự').default(''),
  email: yup
    .string()
    .trim()
    .test(
      'valid-email-if-present',
      'Email lọc không đúng định dạng',
      (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    )
    .default(''),
  rank: yup
    .string()
    .oneOf(['all', ...MEMBER_RANKS], 'Xếp hạng không hợp lệ')
    .default('all'),
});

export const createMemberSchema = yup.object({
  fullName: yup
    .string()
    .trim()
    .required('Vui lòng nhập họ và tên')
    .min(2, 'Họ và tên tối thiểu 2 ký tự')
    .max(100, 'Họ và tên tối đa 100 ký tự'),
  email: yup
    .string()
    .trim()
    .required('Vui lòng nhập email')
    .email('Email không đúng định dạng'),
  phone: yup
    .string()
    .trim()
    .required('Vui lòng nhập số điện thoại')
    .matches(/^(0|\+84)[3-9]\d{8}$/, 'Số điện thoại Việt Nam không hợp lệ'),
  rank: yup
    .string()
    .oneOf(MEMBER_RANKS, 'Xếp hạng không hợp lệ')
    .default('bronze'),
  address: yup.string().trim().max(255, 'Địa chỉ tối đa 255 ký tự').default(''),
  tempPassword: yup
    .string()
    .required('Vui lòng nhập mật khẩu tạm thời')
    .min(8, 'Mật khẩu tạm thời tối thiểu 8 ký tự'),
  contributionPoints: yup
    .number()
    .transform((value, originalValue) =>
      originalValue === '' || originalValue === null
        ? DEFAULT_CONTRIBUTION_POINTS
        : value,
    )
    .typeError('Điểm cống hiến phải là số')
    .integer('Điểm cống hiến phải là số nguyên')
    .default(DEFAULT_CONTRIBUTION_POINTS),
});

export const lockMemberSchema = yup.object({
  memberIds: yup
    .array()
    .of(yup.string().required())
    .min(1, 'Vui lòng chọn ít nhất 1 thành viên')
    .required(),
  lockedFrom: yup.string().required('Vui lòng chọn ngày bắt đầu khóa'),
  lockedUntil: yup
    .string()
    .default('')
    .test(
      'after-start-date',
      'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu',
      function (value) {
        if (!value) return true;
        const { lockedFrom } = this.parent as { lockedFrom?: string };
        if (!lockedFrom) return true;
        return new Date(value) >= new Date(lockedFrom);
      },
    ),
  reason: yup
    .string()
    .trim()
    .required('Vui lòng nhập lý do khóa tài khoản')
    .min(5, 'Lý do khóa tối thiểu 5 ký tự')
    .max(500, 'Lý do khóa tối đa 500 ký tự'),
});

export const unlockMemberSchema = yup.object({
  memberIds: yup
    .array()
    .of(yup.string().required())
    .min(1, 'Vui lòng chọn ít nhất 1 thành viên')
    .required(),
  note: yup
    .string()
    .trim()
    .max(500, 'Ghi chú mở khóa tối đa 500 ký tự')
    .default(''),
});

export const deleteMemberSchema = yup.object({
  memberIds: yup
    .array()
    .of(yup.string().required())
    .min(1, 'Vui lòng chọn ít nhất 1 thành viên')
    .required(),
  reason: yup
    .string()
    .trim()
    .required('Vui lòng nhập lý do xóa tài khoản')
    .min(5, 'Lý do xóa tối thiểu 5 ký tự')
    .max(500, 'Lý do xóa tối đa 500 ký tự'),
});

export const adjustContributionPointsSchema = yup.object({
  memberId: yup.string().trim().required('Thiếu mã thành viên'),
  ruleCode: yup
    .string()
    .oneOf(MANUAL_CONTRIBUTION_RULE_CODES, 'Quy tắc cộng/trừ điểm không hợp lệ')
    .required('Vui lòng chọn quy tắc cộng/trừ điểm'),
  note: yup
    .string()
    .trim()
    .max(500, 'Ghi chú tối đa 500 ký tự')
    .default(''),
});