'use client';

import { useState } from 'react';
import * as yup from 'yup';
import { deleteMembersAction } from '../actions';
import type { MemberItem } from '../types';
import { deleteMemberSchema } from '../validation';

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

  if (!open) return null;

  const handleClose = () => {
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
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              <path d="m10 11 4 4M14 11l-4 4" />
            </svg>
            <h2 className="text-base font-bold text-slate-900">
              Xóa tài khoản thành viên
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
              Danh sách thành viên sẽ bị xóa ({selectedMembers.length} đã chọn)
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

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Lý do xóa tài khoản <span className="text-red-500">*</span>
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
              placeholder="Nhập lý do xóa tài khoản thành viên..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none"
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
              Hành động này không thể hoàn tác. Toàn bộ thông tin hồ sơ, lịch sử
              đấu giá và điểm cống hiến của các thành viên được chọn sẽ bị xóa
              vĩnh viễn.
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
              {isSubmitting ? 'Đang xóa...' : 'Xác nhận Xóa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}