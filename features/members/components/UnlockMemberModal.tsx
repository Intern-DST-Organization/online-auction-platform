'use client';

import { useState } from 'react';
import * as yup from 'yup';
import { unlockMembersAction } from '../actions';
import type { MemberItem } from '../types';
import { unlockMemberSchema } from '../validation';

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

  if (!open) return null;

  const handleClose = () => {
    setNote('');
    setErrors({});
    setServerError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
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
            <h2 className="text-base font-bold text-slate-900">
              Mở khóa tài khoản thành viên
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
              Danh sách thành viên được mở khóa ({selectedMembers.length} đã
              chọn)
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
              Ghi chú mở khóa
            </label>
            <textarea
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
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
            />
            {errors.note && (
              <p className="mt-1 text-xs text-red-600">{errors.note}</p>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2.5 text-xs text-sky-900">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-[#006591]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
            <span>
              Sau khi mở khóa, các thành viên được chọn có thể đăng nhập lại,
              đặt giá và tham gia các phiên đấu giá.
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
              className="h-10 rounded-lg bg-[#006591] px-5 text-sm font-semibold text-white hover:bg-[#004f73] disabled:opacity-60"
            >
              {isSubmitting ? 'Đang mở khóa...' : 'Xác nhận Mở khóa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}