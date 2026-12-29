'use client';

import { useState } from 'react';
import {
  Alert,
  Button,
  Form,
  Input,
  Modal,
  Select,
  Typography,
} from 'antd';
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

const { Text } = Typography;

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

  const handleSubmit = async () => {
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
    <Modal
      open
      onCancel={() => {
        if (!submitting) onClose();
      }}
      centered
      width={540}
      closable={!submitting}
      mask={{ closable: !submitting }}
      footer={null}
      title={
        <div>
          <Text strong className="block text-base text-slate-900">
            Cộng / Trừ điểm cống hiến
          </Text>
          <Text type="secondary" className="text-sm font-normal">
            {member.fullName}{' '}
            <span className="font-semibold text-[#006591]">
              (#{member.memberCode})
            </span>
          </Text>
        </div>
      }
      styles={{
        body: {
          maxHeight: '75vh',
          overflowY: 'auto',
          paddingTop: 12,
        },
      }}
    >
      <Form layout="vertical" requiredMark={false} onFinish={handleSubmit}>
        {error && (
          <Alert type="error" showIcon title={error} className="mb-4!" />
        )}

        {/* Thông tin điểm hiện tại */}
        <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Điểm hiện tại
            </div>
            <div
              className={`mt-0.5 text-lg font-bold tabular-nums ${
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
              className={`mt-0.5 text-lg font-bold tabular-nums ${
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
          <Alert
            type="warning"
            showIcon
            className="mb-4!"
            title={
              <span className="text-xs">
                <span className="font-semibold">Lưu ý chế tài:</span>{' '}
                {projectedEvaluation.penalty.action === 'DELETE_ACCOUNT'
                  ? 'Điểm sau điều chỉnh < -50 (thuộc diện xóa tài khoản). Hệ thống sẽ cảnh báo để bạn xác nhận xóa.'
                  : `Hệ thống sẽ tự động áp dụng: ${projectedEvaluation.penalty.penaltyText}.`}
              </span>
            }
          />
        )}

        <Form.Item
          label="Lý do / Quy tắc áp dụng"
          validateStatus={fieldErrors.ruleCode ? 'error' : undefined}
          help={fieldErrors.ruleCode}
        >
          <Select
            size="large"
            value={ruleCode}
            onChange={(value) => setRuleCode(value as ContributionRuleCode)}
            options={MANUAL_CONTRIBUTION_RULES.map((rule) => {
              const sign = rule.pointsDelta > 0 ? '+' : '';
              return {
                value: rule.code,
                label: `[${sign}${rule.pointsDelta} điểm] ${rule.label}`,
              };
            })}
          />
        </Form.Item>

        <Form.Item
          label="Ghi chú bổ sung (tùy chọn)"
          validateStatus={fieldErrors.note ? 'error' : undefined}
          help={fieldErrors.note}
        >
          <Input.TextArea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Mã phiên đấu giá, chi tiết vi phạm hoặc xác nhận giao dịch..."
          />
        </Form.Item>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-end">
          <Button
            size="large"
            onClick={onClose}
            disabled={submitting}
            className="w-full! sm:w-auto!"
          >
            Hủy
          </Button>
          <Button
            type="primary"
            danger={selectedRule.pointsDelta < 0}
            htmlType="submit"
            size="large"
            loading={submitting}
            className={
              selectedRule.pointsDelta < 0
                ? 'w-full! sm:w-auto!'
                : 'w-full! bg-[#006591]! hover:bg-[#004f73]! sm:w-auto!'
            }
          >
            {submitting
              ? 'Đang xử lý...'
              : selectedRule.pointsDelta < 0
                ? `Xác nhận (${selectedRule.pointsDelta} điểm)`
                : `Xác nhận (+${selectedRule.pointsDelta} điểm)`}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}