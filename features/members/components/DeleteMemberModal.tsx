'use client';

import { useState } from 'react';
import {
  Alert,
  Button,
  Form,
  Input,
  Modal,
  Space,
  Tag,
  Typography,
} from 'antd';
import * as yup from 'yup';
import { deleteMembersAction } from '../actions';
import type { MemberItem } from '../types';
import { deleteMemberSchema } from '../validation';

const { Text } = Typography;

interface DeleteMemberModalProps {
  open: boolean;
  selectedMembers: MemberItem[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function DeleteMemberModal({
  open,
  selectedMembers,
  onClose,
  onSuccess,
}: DeleteMemberModalProps) {
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setReason('');
    setErrors({});
    setServerError(null);
    onClose();
  };

  const handleSubmit = async () => {
    setServerError(null);

    const payload = {
      memberIds: selectedMembers.map((m) => m.id),
      reason,
    };

    try {
      await deleteMemberSchema.validate(payload, { abortEarly: false });
      setErrors({});
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const nextErrors: Record<string, string> = {};
        err.inner.forEach((item) => {
          if (item.path && !nextErrors[item.path]) {
            nextErrors[item.path] = item.message;
          }
        });
        setErrors(nextErrors);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await deleteMembersAction(payload);
      if (!result.success) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        if (result.error) setServerError(result.error);
        return;
      }

      handleClose();
      onSuccess(result.message || 'Đã xóa tài khoản thành viên.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={() => {
        if (!isSubmitting) handleClose();
      }}
      centered
      width={540}
      closable={!isSubmitting}
      mask={{ closable: !isSubmitting }}
      footer={null}
      title={
        <Space size={8} align="center">
          <svg
            className="h-5 w-5 text-red-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M3 6h18" />
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            <path d="m10 11 4 4M14 11l-4 4" />
          </svg>
          <Text strong className="text-base text-slate-900">
            Xóa tài khoản thành viên
          </Text>
        </Space>
      }
      styles={{
        body: {
          maxHeight: '75vh',
          overflowY: 'auto',
          paddingTop: 12,
        },
      }}
    >
      <Form layout="vertical" requiredMark onFinish={handleSubmit}>
        {serverError && (
          <Alert type="error" showIcon title={serverError} className="mb-4!" />
        )}

        <Form.Item
          label={`Danh sách thành viên sẽ bị xóa (${selectedMembers.length} đã chọn)`}
          validateStatus={errors.memberIds ? 'error' : undefined}
          help={errors.memberIds}
        >
          <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
            {selectedMembers.map((member) => (
              <Tag key={member.id} className="m-0! bg-white! py-0.5!">
                <span className="font-semibold text-[#006591]">
                  #{member.memberCode}
                </span>{' '}
                {member.fullName}
              </Tag>
            ))}
          </div>
        </Form.Item>

        <Form.Item
          label="Lý do xóa tài khoản"
          required
          validateStatus={errors.reason ? 'error' : undefined}
          help={errors.reason}
        >
          <Input.TextArea
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (errors.reason) {
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.reason;
                  return next;
                });
              }
            }}
            placeholder="Nhập lý do xóa tài khoản thành viên..."
          />
        </Form.Item>

        <Alert
          type="error"
          showIcon
          className="mb-4!"
          title={
            <span className="text-xs">
              Hành động này không thể hoàn tác. Toàn bộ thông tin hồ sơ, lịch sử
              đấu giá và điểm cống hiến của các thành viên được chọn sẽ bị xóa
              vĩnh viễn.
            </span>
          }
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-end">
          <Button
            size="large"
            onClick={handleClose}
            disabled={isSubmitting}
            className="w-full! sm:w-auto!"
          >
            Hủy
          </Button>
          <Button
            type="primary"
            danger
            htmlType="submit"
            size="large"
            loading={isSubmitting}
            className="w-full! sm:w-auto!"
          >
            {isSubmitting ? 'Đang xóa...' : 'Xác nhận Xóa'}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}