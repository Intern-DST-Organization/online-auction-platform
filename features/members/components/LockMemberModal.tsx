'use client';

import { useState } from 'react';
import {
  Alert,
  Button,
  Col,
  Form,
  Input,
  Modal,
  Row,
  Space,
  Tag,
  Typography,
} from 'antd';
import * as yup from 'yup';
import { lockMembersAction } from '../actions';
import type { MemberItem } from '../types';
import { lockMemberSchema } from '../validation';

const { Text } = Typography;

interface LockMemberModalProps {
  open: boolean;
  selectedMembers: MemberItem[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function LockMemberModal({
  open,
  selectedMembers,
  onClose,
  onSuccess,
}: LockMemberModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [lockedFrom, setLockedFrom] = useState(today);
  const [lockedUntil, setLockedUntil] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setLockedFrom(today);
    setLockedUntil('');
    setReason('');
    setErrors({});
    setServerError(null);
    onClose();
  };

  const handleSubmit = async () => {
    setServerError(null);

    const payload = {
      memberIds: selectedMembers.map((m) => m.id),
      lockedFrom,
      lockedUntil,
      reason,
    };

    try {
      await lockMemberSchema.validate(payload, { abortEarly: false });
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
      const result = await lockMembersAction(payload);
      if (!result.success) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        if (result.error) setServerError(result.error);
        return;
      }

      handleClose();
      onSuccess(result.message || 'Đã khóa tài khoản thành viên.');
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
            <rect width="18" height="11" x="3" y="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <Text strong className="text-base text-slate-900">
            Khóa tài khoản thành viên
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
          label={`Danh sách thành viên bị khóa (${selectedMembers.length} đã chọn)`}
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

        <Row gutter={[16, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Từ ngày"
              validateStatus={errors.lockedFrom ? 'error' : undefined}
              help={errors.lockedFrom}
            >
              <Input
                size="large"
                type="date"
                value={lockedFrom}
                onChange={(e) => setLockedFrom(e.target.value)}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              label="Đến ngày (Bỏ trống nếu vĩnh viễn)"
              validateStatus={errors.lockedUntil ? 'error' : undefined}
              help={errors.lockedUntil}
            >
              <Input
                size="large"
                type="date"
                value={lockedUntil}
                onChange={(e) => setLockedUntil(e.target.value)}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label="Lý do khóa tài khoản"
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
            placeholder="Nhập chi tiết vi phạm chính sách đấu giá..."
          />
        </Form.Item>

        <Alert
          type="error"
          showIcon
          className="mb-4!"
          title={
            <span className="text-xs">
              Thành viên bị khóa sẽ không thể đặt giá hoặc tham gia bất kỳ phiên
              đấu giá nào trong thời gian bị khóa.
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
            {isSubmitting ? 'Đang khóa...' : 'Xác nhận Khóa'}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}