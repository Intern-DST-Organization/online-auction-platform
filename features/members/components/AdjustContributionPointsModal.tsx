'use client';

import { useState } from 'react';
import * as yup from 'yup';
import { adjustContributionPointsAction } from '../actions';
import {
  CONTRIBUTION_RULES,
  MANUAL_CONTRIBUTION_RULES,
  evaluateContributionStatus,
  type ContributionRuleCode,
} from '../contribution-rules';
import type { MemberItem } from '../types';
import { adjustContributionPointsSchema } from '../validation';

interface AdjustContributionPointsModalProps {
  open: boolean;
  member: MemberItem | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const DEFAULT_RULE_CODE: ContributionRuleCode =
  MANUAL_CONTRIBUTION_RULES[0]?.code ?? 'WIN_AND_BUY';

export function AdjustContributionPointsModal({
  open,
  member,
  onClose,
  onSuccess,
}: AdjustContributionPointsModalProps) {
  if (!open || !member) return null;

  return (
    <AdjustContributionPointsForm
      key={member.id}
      member={member}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function AdjustContributionPointsForm({
  member,
  onClose,
  onSuccess,
}: {
  member: MemberItem;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [ruleCode, setRuleCode] =
    useState<ContributionRuleCode>(DEFAULT_RULE_CODE);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const selectedRule = CONTRIBUTION_RULES[ruleCode];
  const currentEvaluation = evaluateContributionStatus(member.contributionPoints);
  const projectedPoints =
    member.contributionPoints + (selectedRule?.pointsDelta ?? 0);
  const projectedEvaluation = evaluateContributionStatus(projectedPoints);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    try {
      await adjustContributionPointsSchema.validate(
        {
          memberId: member.id,
          ruleCode,
          note,
        },
        { abortEarly: false },
      );
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const nextErrors: Record<string, string> = {};
        err.inner.forEach((item) => {
          if (item.path && !nextErrors[item.path]) {
            nextErrors[item.path] = item.message;
          }
        });
        setFieldErrors(nextErrors);
        return;
      }
      setError('Dữ liệu không hợp lệ.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await adjustContributionPointsAction({
        memberId: member.id,
        ruleCode,
        note: note.trim() || undefined,
      });

      if (!result.success) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        if (result.error) setError(result.error);
        return;
      }

      onSuccess(result.message ?? 'Đã cập nhật điểm cống hiến.');
    } catch {
      setError('Đã xảy ra lỗi khi cập nhật điểm. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Cộng / Trừ điểm cống hiến
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {member.fullName}{' '}
              <span className="font-semibold text-[#006591]">
                (#{member.memberCode})
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Thông tin điểm hiện tại */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm">
            <div>
              <div className="text-xs font-medium text-slate-500">
                Điểm hiện tại
              </div>
              <div
                className={`mt-0.5 text-lg font-bold ${
                  member.contributionPoints < 0
                    ? 'text-red-600'
                    : 'text-slate-900'
                }`}
              >
                {member.contributionPoints.toLocaleString('en-US')}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                {currentEvaluation.penalty.shouldWarn
                  ? currentEvaluation.penalty.penaltyText
                  : `Hạng ${currentEvaluation.tier.label}`}
              </div>
            </div>

            <div className="border-l border-slate-200 pl-3.5">
              <div className="text-xs font-medium text-slate-500">
                Dự kiến sau điều chỉnh
              </div>
              <div
                className={`mt-0.5 text-lg font-bold ${
                  projectedPoints < 0 ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {projectedPoints.toLocaleString('en-US')}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                {projectedEvaluation.penalty.shouldWarn
                  ? projectedEvaluation.penalty.penaltyText
                  : `Hạng ${projectedEvaluation.tier.label}`}
              </div>
            </div>
          </div>

          {/* Cảnh báo chế tài tự động */}
          {projectedEvaluation.penalty.shouldWarn && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              <span className="font-semibold">Lưu ý chế tài:</span>{' '}
              {projectedEvaluation.penalty.action === 'DELETE_ACCOUNT'
                ? 'Điểm sau điều chỉnh < -50 (thuộc diện xóa tài khoản). Hệ thống sẽ cảnh báo để bạn xác nhận xóa.'
                : `Hệ thống sẽ tự động áp dụng: ${projectedEvaluation.penalty.penaltyText}.`}
            </div>
          )}

          {/* Chọn quy tắc */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Lý do / Quy tắc áp dụng
            </label>
            <select
              value={ruleCode}
              onChange={(e) =>
                setRuleCode(e.target.value as ContributionRuleCode)
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-[#006591] focus:outline-none"
            >
              {MANUAL_CONTRIBUTION_RULES.map((rule) => {
                const sign = rule.pointsDelta > 0 ? '+' : '';
                return (
                  <option key={rule.code} value={rule.code}>
                    [{sign}
                    {rule.pointsDelta} điểm] {rule.label}
                  </option>
                );
              })}
            </select>
            {fieldErrors.ruleCode && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.ruleCode}
              </p>
            )}
          </div>

          {/* Ghi chú thêm */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Ghi chú bổ sung (tùy chọn)
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Mã phiên đấu giá, chi tiết vi phạm hoặc xác nhận giao dịch..."
              className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#006591] focus:outline-none"
            />
            {fieldErrors.note && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.note}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`h-10 rounded-lg px-5 text-sm font-semibold text-white disabled:opacity-60 ${
                selectedRule.pointsDelta < 0
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-[#006591] hover:bg-[#004f73]'
              }`}
            >
              {submitting
                ? 'Đang xử lý...'
                : selectedRule.pointsDelta < 0
                  ? `Xác nhận (${selectedRule.pointsDelta} điểm)`
                  : `Xác nhận (+${selectedRule.pointsDelta} điểm)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}