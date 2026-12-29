'use client';

import { useState } from 'react';
import * as yup from 'yup';
import { createMemberAction } from '../actions';
import type { CreateMemberInput, MemberRank } from '../types';
import { createMemberSchema } from '../validation';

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

  if (!open) return null;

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M19 8v6M22 11h-6" />
            </svg>
            <h2 className="text-base font-bold text-slate-900">
              Thêm thành viên mới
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
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Họ và tên <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={values.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
              placeholder="Nhập họ và tên thành viên..."
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={values.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="name@domain.com"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Số điện thoại <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={values.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="09xx xxx xxx"
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Xếp hạng
              </label>
              <select
                value={values.rank}
                onChange={(e) =>
                  updateField('rank', e.target.value as MemberRank)
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
              >
                <option value="bronze">Đồng</option>
                <option value="silver">Bạc</option>
                <option value="gold">Vàng</option>
                <option value="platinum">Bạch kim</option>
                <option value="diamond">Kim cương</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Địa chỉ
            </label>
            <input
              type="text"
              value={values.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Quận/Huyện, Tỉnh/Thành phố..."
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
            />
            {errors.address && (
              <p className="mt-1 text-xs text-red-600">{errors.address}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Mật khẩu tạm thời <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={values.tempPassword}
                onChange={(e) => updateField('tempPassword', e.target.value)}
                placeholder="Tối thiểu 8 ký tự..."
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
              />
              {errors.tempPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.tempPassword}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Điểm cống hiến ban đầu
              </label>
              <input
                type="number"
                min={0}
                value={values.contributionPoints}
                onChange={(e) =>
                  updateField(
                    'contributionPoints',
                    e.target.value === '' ? 0 : Number(e.target.value),
                  )
                }
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#006591] focus:outline-none"
              />
              {errors.contributionPoints && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.contributionPoints}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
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
              {isSubmitting ? 'Đang thêm...' : 'Thêm thành viên'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}