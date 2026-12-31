'use client';

import { useState } from 'react';
import { Button, Input } from 'antd';
import { toast } from 'react-toastify';
import { verifyEmailOtpAction } from '../actions';

interface OtpVerifyStepProps {
  email: string;
  type: 'signup' | 'recovery';
  title: string;
  description: string;
  onVerified: (redirectTo: string) => void;
  onResend?: () => Promise<void>;
  onBack?: () => void;
}

export function OtpVerifyStep({
  email,
  type,
  title,
  description,
  onVerified,
  onResend,
  onBack,
}: OtpVerifyStepProps) {
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleVerify = async () => {
    const cleanOtp = otp.trim();
    if (!/^\d{6,8}$/.test(cleanOtp)) {
      toast.error('Vui lòng nhập đầy đủ mã OTP từ email.');
      return;
    }

    setIsVerifying(true);
    try {
      const res = await verifyEmailOtpAction({
        email,
        token: cleanOtp,
        type,
      });

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        type === 'recovery'
          ? 'Xác thực OTP thành công! Vui lòng đặt mật khẩu mới.'
          : 'Xác thực tài khoản thành công!',
      );
      onVerified(res.data.redirectTo);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!onResend) return;
    setIsResending(true);
    try {
      await onResend();
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="space-y-5 text-center">
      <div>
        <h2 className="text-xl font-bold text-[#1a1c1c]">{title}</h2>
        <p className="mt-1.5 text-sm text-[#3e4850]">{description}</p>
        <p className="mt-1 text-sm font-semibold text-[#006591]">{email}</p>
      </div>

      <div className="flex justify-center overflow-x-auto py-1">
        <Input.OTP
          length={8}
          size="middle"
          value={otp}
          onChange={setOtp}
          formatter={(str) => str.replace(/\D/g, '')}
        />
      </div>

      <p className="text-xs text-[#6e7881]">
        Mã OTP có hiệu lực trong vòng <strong>5 phút</strong>. Bạn cũng có thể bấm nút xác thực trực tiếp trong email.
      </p>

      <Button
        type="primary"
        size="large"
        block
        loading={isVerifying}
        onClick={handleVerify}
        className="!h-11 !rounded-xl !bg-[#006591] !font-semibold hover:!bg-[#004c6e]"
      >
        {isVerifying ? 'Đang xác thực...' : 'Xác nhận mã OTP'}
      </Button>

      <div className="flex items-center justify-center gap-4 text-xs">
        {onResend && (
          <button
            type="button"
            disabled={isResending}
            onClick={handleResend}
            className="font-medium text-[#006591] hover:underline disabled:opacity-50"
          >
            {isResending ? 'Đang gửi lại...' : 'Gửi lại mã OTP'}
          </button>
        )}
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="font-medium text-[#6e7881] hover:text-[#1a1c1c]"
          >
            Quay lại chỉnh thông tin
          </button>
        )}
      </div>
    </div>
  );
}
