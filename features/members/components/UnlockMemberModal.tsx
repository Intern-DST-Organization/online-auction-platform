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
import { unlockMembersAction } from '../actions';
import type { MemberItem } from '../types';
import { unlockMemberSchema } from '../validation';

const { Text } = Typography;

interface UnlockMemberModalProps {
  open: boolean;
  selectedMembers: MemberItem[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function UnlockMemberModal({
  open,
  selectedMembers,
  onClose,
  onSuccess,
}: UnlockMemberModalProps) {
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setNote('');
    setErrors({});
    setServerError(null);
    onClose();
  };

  const handleSubmit = async () => {
    setServerError(null);

    const payload = {
      memberIds: selectedMembers.map((m) => m.id),
      note,
    };

    try {
      await unlockMemberSchema.validate(payload, { abortEarly: false });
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
      const result = await unlockMembersAction(payload);
      if (!result.success) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        if (result.error) setServerError(result.error);
        return;
      }

      handleClose();
      onSuccess(result.message || 'Đã mở khóa tài khoản thành viên.');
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
            className="h-5 w-5 text-[#006591]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <rect width="18" height="11" x="3" y="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 9.9-1" />
          </svg>
          <Text strong className="text-base text-slate-900">
            Mở khóa tài khoản thành viên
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
      <Form layout="vertical" requiredMark={false} onFinish={handleSubmit}>
        {serverError && (
          <Alert type="error" showIcon title={serverError} className="mb-4!" />
        )}

        <Form.Item
          label={`Danh sách thành viên được mở khóa (${selectedMembers.length} đã chọn)`}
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
          label="Ghi chú mở khóa"
          validateStatus={errors.note ? 'error' : undefined}
          help={errors.note}
        >
          <Input.TextArea
            rows={3}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              if (errors.note) {
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.note;
                  return next;
                });
              }
            }}
            placeholder="Nhập lý do hoặc ghi chú mở khóa tài khoản (không bắt buộc)..."
          />
        </Form.Item>

        <Alert
          type="info"
          showIcon
          className="mb-4!"
          title={
            <span className="text-xs">
              Sau khi mở khóa, các thành viên được chọn có thể đăng nhập lại,
              đặt giá và tham gia các phiên đấu giá.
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
            htmlType="submit"
            size="large"
            loading={isSubmitting}
            className="w-full! bg-[#006591]! hover:bg-[#004f73]! sm:w-auto!"
          >
            {isSubmitting ? 'Đang mở khóa...' : 'Xác nhận Mở khóa'}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}