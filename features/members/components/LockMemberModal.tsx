'use client';

import { useState } from 'react';
import * as yup from 'yup';
import { lockMembersAction } from '../actions';
import type { MemberItem } from '../types';
import { lockMemberSchema } from '../validation';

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

  if (!open) return null;

  const handleClose = () => {
    setLockedFrom(today);
    setLockedUntil('');
    setReason('');
    setErrors({});
    setServerError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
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
            <h2 className="text-base font-bold text-slate-900">
              Khóa tài khoản thành viên
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Đóng"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {serverError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-600">
              Danh sách thành viên bị khóa ({selectedMembers.length} đã chọn)
            </p>
            <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
              {selectedMembers.map((member) => (
                <span
                  key={member.id}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  <span className="font-semibold text-[#006591]">
                    #{member.memberCode}
                  </span>
                  {member.fullName}
                </span>
              ))}
            </div>
            {errors.memberIds && (
              <p className="mt-1 text-xs text-red-600">{errors.memberIds}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Từ ngày
              </label>
              <input
                type="date"
                value={lockedFrom}
                onChange={(e) => setLockedFrom(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
              />
              {errors.lockedFrom && (
                <p className="mt-1 text-xs text-red-600">{errors.lockedFrom}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Đến ngày (Bỏ trống nếu vĩnh viễn)
              </label>
              <input
                type="date"
                value={lockedUntil}
                onChange={(e) => setLockedUntil(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
              />
              {errors.lockedUntil && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.lockedUntil}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Lý do khóa tài khoản <span className="text-red-500">*</span>
            </label>
            <textarea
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
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
            />
            {errors.reason && (
              <p className="mt-1 text-xs text-red-600">{errors.reason}</p>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4M12 17h.01" />
            </svg>
            <span>
              Thành viên bị khóa sẽ không thể đặt giá hoặc tham gia bất kỳ phiên
              đấu giá nào trong thời gian bị khóa.
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="h-10 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 rounded-lg bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Đang khóa...' : 'Xác nhận Khóa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}