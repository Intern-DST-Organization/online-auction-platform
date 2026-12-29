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
  Select,
  Space,
  Typography,
} from 'antd';
import * as yup from 'yup';
import { createMemberAction } from '../actions';
import type { CreateMemberInput, MemberRank } from '../types';
import { createMemberSchema } from '../validation';

const { Text } = Typography;

interface CreateMemberModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const INITIAL_VALUES: CreateMemberInput = {
  fullName: '',
  email: '',
  phone: '',
  rank: 'bronze',
  address: '',
  tempPassword: '',
  contributionPoints: 0,
};

export function CreateMemberModal({
  open,
  onClose,
  onSuccess,
}: CreateMemberModalProps) {
  const [values, setValues] = useState<CreateMemberInput>(INITIAL_VALUES);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = <K extends keyof CreateMemberInput>(
    field: K,
    value: CreateMemberInput[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (serverError) setServerError(null);
  };

  const handleClose = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setServerError(null);
    onClose();
  };

  const handleSubmit = async () => {
    setServerError(null);

    try {
      await createMemberSchema.validate(values, { abortEarly: false });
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
      const result = await createMemberAction(values);
      if (!result.success) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        if (result.error) setServerError(result.error);
        return;
      }

      setValues(INITIAL_VALUES);
      setErrors({});
      onSuccess(result.message || 'Đã thêm thành viên thành công.');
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
      width={560}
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
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M19 8v6M22 11h-6" />
          </svg>
          <Text strong className="text-base text-slate-900">
            Thêm thành viên mới
          </Text>
        </Space>
      }
      styles={{
        body: {
          maxHeight: '78vh',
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
          label="Họ và tên"
          required
          validateStatus={errors.fullName ? 'error' : undefined}
          help={errors.fullName}
        >
          <Input
            size="large"
            value={values.fullName}
            onChange={(e) => updateField('fullName', e.target.value)}
            placeholder="Nhập họ và tên thành viên..."
          />
        </Form.Item>

        <Form.Item
          label="Email"
          required
          validateStatus={errors.email ? 'error' : undefined}
          help={errors.email}
        >
          <Input
            size="large"
            type="email"
            value={values.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder="name@domain.com"
          />
        </Form.Item>

        <Row gutter={[16, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Số điện thoại"
              required
              validateStatus={errors.phone ? 'error' : undefined}
              help={errors.phone}
            >
              <Input
                size="large"
                type="tel"
                value={values.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="09xx xxx xxx"
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item label="Xếp hạng">
              <Select
                size="large"
                value={values.rank}
                onChange={(value) => updateField('rank', value as MemberRank)}
                options={[
                  { value: 'bronze', label: 'Đồng' },
                  { value: 'silver', label: 'Bạc' },
                  { value: 'gold', label: 'Vàng' },
                  { value: 'platinum', label: 'Bạch kim' },
                  { value: 'diamond', label: 'Kim cương' },
                ]}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label="Địa chỉ"
          validateStatus={errors.address ? 'error' : undefined}
          help={errors.address}
        >
          <Input
            size="large"
            value={values.address}
            onChange={(e) => updateField('address', e.target.value)}
            placeholder="Quận/Huyện, Tỉnh/Thành phố..."
          />
        </Form.Item>

        <Row gutter={[16, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Mật khẩu tạm thời"
              required
              validateStatus={errors.tempPassword ? 'error' : undefined}
              help={errors.tempPassword}
            >
              <Input.Password
                size="large"
                value={values.tempPassword}
                onChange={(e) => updateField('tempPassword', e.target.value)}
                placeholder="Tối thiểu 8 ký tự..."
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              label="Điểm cống hiến ban đầu"
              validateStatus={errors.contributionPoints ? 'error' : undefined}
              help={errors.contributionPoints}
            >
              <Input
                size="large"
                type="number"
                min={0}
                value={values.contributionPoints}
                onChange={(e) =>
                  updateField(
                    'contributionPoints',
                    e.target.value === '' ? 0 : Number(e.target.value),
                  )
                }
              />
            </Form.Item>
          </Col>
        </Row>

        <div className="flex flex-col-reverse gap-2 pt-3 sm:flex-row sm:items-center sm:justify-end">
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
            {isSubmitting ? 'Đang thêm...' : 'Thêm thành viên'}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}