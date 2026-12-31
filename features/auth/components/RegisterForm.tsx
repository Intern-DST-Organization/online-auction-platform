'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Checkbox, DatePicker, Form, Input } from 'antd';
import { toast } from 'react-toastify';
import { registerUserAction } from '../actions';
import { registerSchema, type RegisterInput } from '../schemas';
import { GoogleAuthButton } from './GoogleAuthButton';
import { OtpVerifyStep } from './OtpVerifyStep';

function generateCaptcha(length = 5): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

interface RegisterFormValues {
  fullName: string;
  username: string;
  email: string;
  dateOfBirth?: { format: (fmt: string) => string } | string;
  phone: string;
  nationalId: string;
  address: string;
  password: string;
  confirmPassword: string;
  captchaInput: string;
  agreeTerms: boolean;
}

export function RegisterForm() {
  const router = useRouter();
  const [form] = Form.useForm<RegisterFormValues>();
  const [captchaCode, setCaptchaCode] = useState<string>(() => generateCaptcha());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otpEmail, setOtpEmail] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<RegisterInput | null>(null);

  const handleRefreshCaptcha = () => {
    setCaptchaCode(generateCaptcha());
    form.setFieldValue('captchaInput', '');
  };

  const handleFinish = async (values: RegisterFormValues) => {
    if ((values.captchaInput ?? '').trim().toUpperCase() !== captchaCode) {
      form.setFields([
        {
          name: 'captchaInput',
          errors: ['Mã CAPTCHA không chính xác.'],
        },
      ]);
      toast.error('Vui lòng nhập đúng mã CAPTCHA.');
      return;
    }

    const dobString =
      typeof values.dateOfBirth === 'string'
        ? values.dateOfBirth
        : values.dateOfBirth?.format('YYYY-MM-DD') ?? '';

    const payload: RegisterInput = {
      fullName: values.fullName ?? '',
      username: values.username ?? '',
      email: values.email ?? '',
      dateOfBirth: dobString,
      phone: values.phone ?? '',
      nationalId: values.nationalId ?? '',
      address: values.address ?? '',
      password: values.password ?? '',
      confirmPassword: values.confirmPassword ?? '',
      agreeTerms: Boolean(values.agreeTerms),
    };

    try {
      await registerSchema.validate(payload, { abortEarly: false });
    } catch (err) {
      if (err && typeof err === 'object' && 'inner' in err) {
        const inner = (err as { inner: Array<{ path?: string; message: string }> }).inner;
        form.setFields(
          inner
            .filter((item) => Boolean(item.path))
            .map((item) => ({
              name: item.path as keyof RegisterFormValues,
              errors: [item.message],
            })),
        );
      }
      toast.error('Vui lòng kiểm tra lại thông tin đăng ký.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerUserAction(payload);
      if (result.success) {
        if (result.data.requiresOtp) {
          setLastPayload(payload);
          setOtpEmail(result.data.email ?? payload.email);
          toast.success(
            'Đăng ký thành công! Vui lòng nhập mã OTP vừa gửi tới email của bạn.',
          );
          return;
        }
        toast.success('Đăng ký tài khoản thành công! Vui lòng đăng nhập.');
        router.push(result.data.redirectTo);
        router.refresh();
      } else {
        if (result.fieldErrors) {
          form.setFields(
            Object.entries(result.fieldErrors).map(([name, errors]) => ({
              name: name as keyof RegisterFormValues,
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
    <div className="flex-1 flex flex-col items-center justify-center bg-[#f9f9f9] px-4 py-10 text-[#1a1c1c]">
      <Link
        href="/"
        className="mb-6 flex items-center gap-2 text-lg font-bold tracking-tight text-[#1a1c1c]"
      >
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#006591] text-sm font-bold text-white">
          A
        </span>
        <span>AuctionHub</span>
      </Link>

      <div className="w-full max-w-2xl rounded-2xl border border-[#bec8d2]/70 bg-white p-6 shadow-sm sm:p-8">
        {otpEmail ? (
          <OtpVerifyStep
            email={otpEmail}
            type="signup"
            title="Nhập mã OTP xác thực tài khoản"
            description="Chúng tôi đã gửi mã OTP 8 số tới địa chỉ email:"
            onVerified={(redirectTo) => {
              router.push(redirectTo);
              router.refresh();
            }}
            onBack={() => setOtpEmail(null)}
          />
        ) : (
          <>
        {/* Segmented Tabs đồng bộ với /login */}
        <div className="mx-auto mb-6 grid max-w-xs grid-cols-2 rounded-xl bg-[#eeeeee] p-1">
          <Link
            href="/login"
            className="rounded-lg py-2 text-center text-sm font-medium text-[#3e4850] hover:text-[#1a1c1c]"
          >
            Đăng nhập
          </Link>
          <span className="rounded-lg bg-white py-2 text-center text-sm font-semibold text-[#006591] shadow-xs">
            Đăng ký
          </span>
        </div>

        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-[#1a1c1c] sm:text-3xl">
            Đăng ký tài khoản
          </h1>
          <p className="mt-1 text-sm text-[#3e4850]">
            Tạo tài khoản AuctionHub của bạn để bắt đầu tham gia đấu giá các vật phẩm giá trị cao một cách an toàn và minh bạch.
          </p>
        </div>

          <Form
            form={form}
            layout="vertical"
            onFinish={handleFinish}
            onFinishFailed={() => toast.error('Vui lòng kiểm tra lại thông tin đăng ký.')}
            requiredMark="optional"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
              <Form.Item
                label="Họ và tên*"
                name="fullName"
                rules={[{ required: true, message: 'Vui lòng nhập họ và tên.' }]}
              >
                <Input size="large" placeholder="Nguyễn Văn A" />
              </Form.Item>

              <Form.Item
                label="Tên đăng nhập*"
                name="username"
                rules={[
                  { required: true, message: 'Vui lòng nhập tên đăng nhập.' },
                  { min: 4, max: 20, message: 'Tên đăng nhập phải từ 4 đến 20 ký tự.' },
                ]}
              >
                <Input size="large" placeholder="nguyenvanahub" />
              </Form.Item>

              <Form.Item
                label="Email*"
                name="email"
                rules={[
                  { required: true, message: 'Vui lòng nhập email.' },
                  { type: 'email', message: 'Email không đúng định dạng.' },
                ]}
              >
                <Input size="large" placeholder="name@example.com" />
              </Form.Item>

              <Form.Item
                label="Ngày sinh*"
                name="dateOfBirth"
                rules={[{ required: true, message: 'Vui lòng chọn ngày sinh.' }]}
              >
                <DatePicker
                  size="large"
                  className="w-full"
                  format="DD/MM/YYYY"
                  placeholder="dd/mm/yyyy"
                />
              </Form.Item>

              <Form.Item
                label="SĐT*"
                name="phone"
                rules={[{ required: true, message: 'Vui lòng nhập số điện thoại.' }]}
              >
                <Input size="large" placeholder="0912345678" />
              </Form.Item>

              <Form.Item
                label="CMND/CCCD*"
                name="nationalId"
                rules={[{ required: true, message: 'Vui lòng nhập CMND/CCCD.' }]}
              >
                <Input size="large" placeholder="001092001234" />
              </Form.Item>
            </div>

            <Form.Item
              label="Địa chỉ*"
              name="address"
              rules={[{ required: true, message: 'Vui lòng nhập địa chỉ.' }]}
            >
              <Input
                size="large"
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
              />
            </Form.Item>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
              <Form.Item
                label="Mật khẩu*"
                name="password"
                rules={[
                  { required: true, message: 'Vui lòng nhập mật khẩu.' },
                  { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự.' },
                ]}
              >
                <Input.Password size="large" placeholder="Nhập mật khẩu" />
              </Form.Item>

              <Form.Item
                label="Nhập lại mật khẩu*"
                name="confirmPassword"
                dependencies={['password']}
                rules={[
                  { required: true, message: 'Vui lòng nhập lại mật khẩu.' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Mật khẩu nhập lại không khớp.'));
                    },
                  }),
                ]}
              >
                <Input.Password size="large" placeholder="Nhập lại mật khẩu" />
              </Form.Item>
            </div>

            {/* CAPTCHA + Link đăng nhập */}
            <div className="pt-3 border-t border-[#e2e8f0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <span
                  aria-label="Mã CAPTCHA"
                  className="select-none px-3.5 py-1.5 rounded-lg bg-[#c9e6ff] text-[#006591] font-mono font-bold tracking-widest text-base"
                >
                  {captchaCode}
                </span>
                <Button
                  type="text"
                  onClick={handleRefreshCaptcha}
                  aria-label="Làm mới CAPTCHA"
                >
                  ↻
                </Button>
                <Form.Item
                  name="captchaInput"
                  noStyle
                  rules={[{ required: true, message: 'Vui lòng nhập mã CAPTCHA.' }]}
                >
                  <Input
                    size="large"
                    maxLength={5}
                    placeholder="Nhập 5 ký tự"
                    className="!w-32"
                  />
                </Form.Item>
              </div>

              <Link
                href="/login"
                className="text-sm font-medium text-[#006591] hover:underline whitespace-nowrap shrink-0"
              >
                Bạn đã có tài khoản? Đăng nhập ngay
              </Link>
            </div>

            <Form.Item
              name="agreeTerms"
              valuePropName="checked"
              rules={[
                {
                  validator: (_, value) =>
                    value
                      ? Promise.resolve()
                      : Promise.reject(
                          new Error('Bạn phải đồng ý với điều khoản của website.'),
                        ),
                },
              ]}
            >
              <Checkbox>
                Tôi đồng ý với{' '}
                <Link href="/terms" className="text-[#006591] hover:underline">
                  điều khoản của website
                </Link>{' '}
                và chính sách bảo mật thông tin người dùng.
              </Checkbox>
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={isSubmitting}
              className="!bg-[#006591] hover:!bg-[#004c6e] !h-11 !font-semibold !rounded-xl"
            >
              {isSubmitting ? 'Đang đăng ký...' : 'Đăng ký'}
            </Button>
          </Form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#e2e8f0]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2.5 text-[#6e7881]">Hoặc</span>
            </div>
          </div>

          <GoogleAuthButton label="Đăng ký nhanh bằng Google" />
          </>
        )}
      </div>

      <Link
        href="/"
        className="mt-5 text-xs text-[#6e7881] hover:text-[#1a1c1c]"
      >
        Về trang chủ
      </Link>
    </div>
  );
}
