'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Form, Input } from 'antd';
import { toast } from 'react-toastify';
import { forgotPasswordAction } from '../actions';
import { forgotPasswordSchema, type ForgotPasswordInput } from '../schemas';

export function ForgotPasswordForm() {
  const [form] = Form.useForm<ForgotPasswordInput>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFinish = async (values: ForgotPasswordInput) => {
    const payload: ForgotPasswordInput = {
      username: values.username ?? '',
      email: values.email ?? '',
    };

    try {
      await forgotPasswordSchema.validate(payload, { abortEarly: false });
    } catch (err) {
      if (err && typeof err === 'object' && 'inner' in err) {
        const inner = (err as { inner: Array<{ path?: string; message: string }> }).inner;
        form.setFields(
          inner
            .filter((item) => Boolean(item.path))
            .map((item) => ({
              name: item.path as keyof ForgotPasswordInput,
              errors: [item.message],
            })),
        );
      }
      toast.error('Vui lòng kiểm tra lại thông tin khôi phục mật khẩu.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await forgotPasswordAction(payload);
      if (result.success) {
        toast.success(result.data.message);
        form.resetFields();
      } else {
        if (result.fieldErrors) {
          form.setFields(
            Object.entries(result.fieldErrors).map(([name, errors]) => ({
              name: name as keyof ForgotPasswordInput,
              errors,
            })),
          );
        }
        toast.error(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f9f9f9] text-[#1a1c1c]">
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#bec8d2]/70 shadow-sm p-6 sm:p-8">
          <div className="text-center mb-6">
            <Link
              href="/"
              className="inline-block text-lg font-bold tracking-tight text-[#006591] mb-2"
            >
              AuctionHub
            </Link>
            <h1 className="text-2xl font-bold text-[#1a1c1c]">
              Khôi phục mật khẩu
            </h1>
            <p className="text-sm text-[#3e4850] mt-1.5">
              Vui lòng nhập thông tin tài khoản và email của bạn để nhận hướng dẫn khôi phục mật khẩu.
            </p>
          </div>

          <Form
            form={form}
            layout="vertical"
            onFinish={handleFinish}
            onFinishFailed={() =>
              toast.error('Vui lòng kiểm tra lại thông tin khôi phục mật khẩu.')
            }
            requiredMark="optional"
          >
            <Form.Item
              label="Tài khoản*"
              name="username"
              rules={[{ required: true, message: 'Vui lòng nhập tên tài khoản.' }]}
            >
              <Input size="large" placeholder="Nhập tên tài khoản" />
            </Form.Item>

            <Form.Item
              label="Email*"
              name="email"
              rules={[
                { required: true, message: 'Vui lòng nhập email.' },
                { type: 'email', message: 'Email không đúng định dạng.' },
                { max: 255, message: 'Email tối đa 255 ký tự.' },
              ]}
            >
              <Input size="large" placeholder="name@example.com" />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={isSubmitting}
              className="!bg-[#0ea5e9] hover:!bg-[#006591] !h-11 !font-semibold !rounded-xl !mt-1"
            >
              {isSubmitting ? 'Đang gửi...' : 'Gửi lại mật khẩu'}
            </Button>
          </Form>

          <div className="mt-5 text-center">
            <Link
              href="/login"
              className="text-sm font-medium text-[#006591] hover:underline"
            >
              Quay lại đăng nhập
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
