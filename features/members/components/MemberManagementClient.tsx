'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as yup from 'yup';
import { ADMIN_BASE_PATH } from '@/lib/admin-path';
import { restoreMembersAction } from '../actions';
import { evaluateContributionStatus } from '../contribution-rules';
import {
  RANK_META,
  type MemberFilterValues,
  type MemberItem,
  type MemberRankFilter,
  type MemberView,
} from '../types';
import { memberFilterSchema } from '../validation';
import { AdjustContributionPointsModal } from './AdjustContributionPointsModal';
import { CreateMemberModal } from './CreateMemberModal';
import { DeleteMemberModal } from './DeleteMemberModal';
import { LockMemberModal } from './LockMemberModal';
import { UnlockMemberModal } from './UnlockMemberModal';

interface MemberManagementClientProps {
  members: MemberItem[];
  total: number;
  activeTotal: number;
  trashedTotal: number;
  page: number;
  pageSize: number;
  view: MemberView;
  initialFilters: MemberFilterValues;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Chưa đăng nhập';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function serializeFilters(f: MemberFilterValues): string {
  return JSON.stringify({
    memberCode: f.memberCode.trim(),
    fullName: f.fullName.trim(),
    address: f.address.trim(),
    email: f.email.trim(),
    rank: f.rank,
  });
}

export function MemberManagementClient({
  members,
  total,
  activeTotal,
  trashedTotal,
  page,
  pageSize,
  view,
  initialFilters,
}: MemberManagementClientProps) {
  const router = useRouter();
  const [filters, setFilters] = useState<MemberFilterValues>(initialFilters);
  const [filterErrors, setFilterErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showLockModal, setShowLockModal] = useState(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAdjustPointsModal, setShowAdjustPointsModal] = useState(false);
  const [restoringIds, setRestoringIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const lastAppliedFiltersRef = useRef<string>(serializeFilters(initialFilters));
  const isTrashView = view === 'trash';
  const isBulkRestoring = restoringIds.length > 0;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(total, page * pageSize);

  const allSelected =
    members.length > 0 && members.every((m) => selectedIds.includes(m.id));

  const selectedMembers = useMemo(
    () => members.filter((m) => selectedIds.includes(m.id)),
    [members, selectedIds],
  );

  const singleSelectedMember =
    selectedMembers.length === 1 ? selectedMembers[0] : null;

  const pushQuery = (
    nextFilters: MemberFilterValues,
    nextPage = 1,
    nextView: MemberView = view,
  ) => {
    const params = new URLSearchParams();
    if (nextView === 'trash') params.set('view', 'trash');
    if (nextFilters.memberCode.trim()) {
      params.set('memberCode', nextFilters.memberCode.trim());
    }
    if (nextFilters.fullName.trim()) {
      params.set('fullName', nextFilters.fullName.trim());
    }
    if (nextFilters.address.trim()) {
      params.set('address', nextFilters.address.trim());
    }
    if (nextFilters.email.trim()) {
      params.set('email', nextFilters.email.trim());
    }
    if (nextFilters.rank && nextFilters.rank !== 'all') {
      params.set('rank', nextFilters.rank);
    }
    if (nextPage > 1) params.set('page', String(nextPage));

    const queryString = params.toString();
    router.push(
      `${ADMIN_BASE_PATH}/members${queryString ? `?${queryString}` : ''}`,
    );
  };

  // Tự động lọc khi người dùng gõ hoặc chọn mục (debounce 350ms)
  useEffect(() => {
    const serialized = serializeFilters(filters);
    if (serialized === lastAppliedFiltersRef.current) return;

    const timer = window.setTimeout(async () => {
      try {
        const validated = await memberFilterSchema.validate(filters, {
          abortEarly: false,
        });
        setFilterErrors({});
        const nextFilters: MemberFilterValues = {
          memberCode: validated.memberCode,
          fullName: validated.fullName,
          address: validated.address,
          email: validated.email,
          rank: validated.rank as MemberRankFilter,
        };
        lastAppliedFiltersRef.current = serializeFilters(nextFilters);
        setSelectedIds([]);
        pushQuery(nextFilters, 1, view);
      } catch (err) {
        if (err instanceof yup.ValidationError) {
          const nextErrors: Record<string, string> = {};
          err.inner.forEach((item) => {
            if (item.path && !nextErrors[item.path]) {
              nextErrors[item.path] = item.message;
            }
          });
          setFilterErrors(nextErrors);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, view]);

  const handleFilterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    try {
      const validated = await memberFilterSchema.validate(filters, {
        abortEarly: false,
      });
      setFilterErrors({});
      const nextFilters: MemberFilterValues = {
        memberCode: validated.memberCode,
        fullName: validated.fullName,
        address: validated.address,
        email: validated.email,
        rank: validated.rank as MemberRankFilter,
      };
      lastAppliedFiltersRef.current = serializeFilters(nextFilters);
      setSelectedIds([]);
      pushQuery(nextFilters, 1, view);
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const nextErrors: Record<string, string> = {};
        err.inner.forEach((item) => {
          if (item.path && !nextErrors[item.path]) {
            nextErrors[item.path] = item.message;
          }
        });
        setFilterErrors(nextErrors);
      }
    }
  };

  const handleResetFilters = () => {
    const empty: MemberFilterValues = {
      memberCode: '',
      fullName: '',
      address: '',
      email: '',
      rank: 'all',
    };
    lastAppliedFiltersRef.current = serializeFilters(empty);
    setFilters(empty);
    setFilterErrors({});
    setSelectedIds([]);
    pushQuery(empty, 1, view);
  };

  const handleSwitchView = (nextView: MemberView) => {
    if (nextView === view) return;
    setNotice(null);
    setSelectedIds([]);
    pushQuery(filters, 1, nextView);
  };

  const handleRestoreMembers = async (ids: string[]) => {
    if (ids.length === 0) return;
    setNotice(null);
    setRestoringIds(ids);
    try {
      const res = await restoreMembersAction(ids);
      if (!res.success) {
        setNotice({
          type: 'error',
          text: res.error || 'Không thể khôi phục thành viên.',
        });
        return;
      }
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      setNotice({
        type: 'success',
        text: res.message || 'Đã khôi phục thành viên.',
      });
      router.refresh();
    } finally {
      setRestoringIds([]);
    }
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(members.map((m) => m.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleModalSuccess = (message: string) => {
    setShowCreateModal(false);
    setShowLockModal(false);
    setShowUnlockModal(false);
    setShowDeleteModal(false);
    setShowAdjustPointsModal(false);
    setSelectedIds([]);
    setNotice({ type: 'success', text: message });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {/* Header + Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quản lý thành viên
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kiểm soát tài khoản, phân loại xếp hạng và quản lý trạng thái khóa
            thành viên.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isTrashView ? (
            <button
              type="button"
              disabled={selectedIds.length === 0 || isBulkRestoring}
              onClick={() => handleRestoreMembers(selectedIds)}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-55"
            >
              Khôi phục đã chọn
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={selectedIds.length !== 1}
                title={
                  selectedIds.length !== 1
                    ? 'Chọn đúng 1 thành viên để điều chỉnh điểm'
                    : 'Cộng/trừ điểm cống hiến'
                }
                onClick={() => {
                  setNotice(null);
                  setShowAdjustPointsModal(true);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 text-sm font-medium text-[#006591] hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Điểm cống hiến
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  setNotice(null);
                  setShowDeleteModal(true);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Xóa
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  setNotice(null);
                  setShowLockModal(true);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 text-sm font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Khóa
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  setNotice(null);
                  setShowUnlockModal(true);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Mở Khóa
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  setShowCreateModal(true);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#006591] px-4 text-sm font-semibold text-white hover:bg-[#004f73]"
              >
                <span>+</span>
                Thêm mới
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs đồng bộ kiểu Quản lý sản phẩm */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleSwitchView('active')}
          className={`relative inline-flex items-center gap-2 pb-3 text-sm font-semibold transition-colors ${
            !isTrashView
              ? 'text-[#006591]'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>Danh sách thành viên</span>
          <span
            className={`inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
              !isTrashView
                ? 'bg-sky-100 text-[#006591]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {activeTotal}
          </span>
          {!isTrashView && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#006591]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSwitchView('trash')}
          className={`relative inline-flex items-center gap-2 pb-3 text-sm font-semibold transition-colors ${
            isTrashView
              ? 'text-[#006591]'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>Thùng rác</span>
          <span
            className={`inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
              isTrashView
                ? 'bg-sky-100 text-[#006591]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {trashedTotal}
          </span>
          {isTrashView && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#006591]" />
          )}
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Card bộ lọc */}
      <form
        onSubmit={handleFilterSubmit}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              ID thành viên
            </label>
            <input
              type="text"
              value={filters.memberCode}
              onChange={(e) =>
                setFilters((p) => ({ ...p, memberCode: e.target.value }))
              }
              placeholder="VD: MB-8492"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
            />
            {filterErrors.memberCode && (
              <p className="mt-1 text-xs text-red-600">
                {filterErrors.memberCode}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Tên thành viên
            </label>
            <input
              type="text"
              value={filters.fullName}
              onChange={(e) =>
                setFilters((p) => ({ ...p, fullName: e.target.value }))
              }
              placeholder="Nhập tên..."
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
            />
            {filterErrors.fullName && (
              <p className="mt-1 text-xs text-red-600">
                {filterErrors.fullName}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Địa chỉ
            </label>
            <input
              type="text"
              value={filters.address}
              onChange={(e) =>
                setFilters((p) => ({ ...p, address: e.target.value }))
              }
              placeholder="Tỉnh/Thành phố..."
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
            />
            {filterErrors.address && (
              <p className="mt-1 text-xs text-red-600">
                {filterErrors.address}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Email
            </label>
            <input
              type="text"
              value={filters.email}
              onChange={(e) =>
                setFilters((p) => ({ ...p, email: e.target.value }))
              }
              placeholder="name@domain.com"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#006591] focus:outline-none"
            />
            {filterErrors.email && (
              <p className="mt-1 text-xs text-red-600">{filterErrors.email}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Xếp hạng
            </label>
            <select
              value={filters.rank}
              onChange={(e) => {
                const nextRank = e.target.value as MemberRankFilter;
                const nextFilters = { ...filters, rank: nextRank };
                setFilters(nextFilters);
                lastAppliedFiltersRef.current = serializeFilters(nextFilters);
                setSelectedIds([]);
                pushQuery(nextFilters, 1, view);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-[#006591] focus:outline-none"
            >
              <option value="all">Tất cả xếp hạng</option>
              <option value="diamond">Kim cương</option>
              <option value="platinum">Bạch kim</option>
              <option value="gold">Vàng</option>
              <option value="silver">Bạc</option>
              <option value="bronze">Đồng</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-4 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-sm font-medium text-slate-500 hover:text-slate-700"
          >
            Đặt lại
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[#006591] px-5 text-sm font-semibold text-white hover:bg-[#004f73]"
          >
            Lọc kết quả
          </button>
        </div>
      </form>

      {/* Bảng danh sách */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50/80 text-left text-xs font-semibold text-slate-600">
              {isTrashView ? (
                <tr>
                  <th className="w-10 px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 rounded border-slate-300 text-[#006591]"
                    />
                  </th>
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Tên thành viên</th>
                  <th className="px-4 py-3.5">Địa chỉ</th>
                  <th className="px-4 py-3.5">Xếp hạng</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Lý do xóa</th>
                  <th className="px-4 py-3.5">Ngày xóa</th>
                  <th className="px-4 py-3.5 text-right">Khôi phục</th>
                </tr>
              ) : (
                <tr>
                  <th className="w-10 px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 rounded border-slate-300 text-[#006591]"
                    />
                  </th>
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Tên thành viên</th>
                  <th className="px-4 py-3.5">Địa chỉ</th>
                  <th className="px-4 py-3.5">Xếp hạng</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">SĐT</th>
                  <th className="px-4 py-3.5">Lần đăng nhập cuối</th>
                  <th className="px-4 py-3.5 text-right">Điểm cống hiến</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {members.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    {isTrashView
                      ? 'Thùng rác đang trống.'
                      : 'Không tìm thấy thành viên nào phù hợp.'}
                  </td>
                </tr>
              ) : (
                members.map((member) => {
                  const evaluation = evaluateContributionStatus(
                    member.contributionPoints,
                  );
                  const displayRank =
                    evaluation.tier.rank === 'none'
                      ? member.rank
                      : evaluation.tier.rank;
                  const rankInfo = RANK_META[displayRank];
                  const isChecked = selectedIds.includes(member.id);
                  const isNegativePoints = member.contributionPoints < 0;
                  const isRowRestoring = restoringIds.includes(member.id);

                  return (
                    <tr
                      key={member.id}
                      className={
                        isChecked
                          ? 'bg-sky-50/40'
                          : isNegativePoints && !isTrashView
                            ? 'bg-red-50/25 hover:bg-red-50/40'
                            : 'hover:bg-slate-50/60'
                      }
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleOne(member.id)}
                          className="h-4 w-4 rounded border-slate-300 text-[#006591]"
                        />
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#006591]">
                        #{member.memberCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {member.fullName}
                        </div>
                        {!isTrashView && member.isLocked && (
                          <span className="mt-0.5 inline-block rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                            Đang khóa
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {member.address}
                      </td>
                      <td className="px-4 py-3.5">
                        {evaluation.penalty.shouldWarn && !isTrashView ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                            Cảnh báo
                          </span>
                        ) : (
                          <span
                            title={evaluation.tier.benefitText || undefined}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${rankInfo.badgeClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${rankInfo.dotClass}`}
                            />
                            {rankInfo.label}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {member.email}
                      </td>

                      {isTrashView ? (
                        <>
                          <td className="px-4 py-3.5 text-slate-600">
                            {member.deleteReason || '—'}
                          </td>
                          <td className="px-4 py-3.5 text-slate-500">
                            {formatDateTime(member.deletedAt)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              disabled={isBulkRestoring}
                              onClick={() => handleRestoreMembers([member.id])}
                              className="inline-flex h-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isRowRestoring ? 'Đang khôi phục...' : 'Khôi phục'}
                            </button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-3.5 text-slate-600">
                            {member.phone}
                          </td>
                          <td className="px-4 py-3.5 text-slate-500">
                            {formatDateTime(member.lastLoginAt)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div
                              className={`font-semibold ${
                                isNegativePoints
                                  ? 'text-red-600'
                                  : 'text-slate-900'
                              }`}
                            >
                              {member.contributionPoints.toLocaleString('en-US')}
                            </div>
                            {evaluation.penalty.shouldWarn && (
                              <div className="mt-0.5 text-[11px] font-medium text-red-600">
                                {evaluation.penalty.penaltyText}
                              </div>
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-sm sm:flex-row">
          <p className="text-slate-500">
            Hiển thị{' '}
            <span className="font-semibold text-slate-800">
              {startItem}-{endItem}
            </span>{' '}
            trong tổng số{' '}
            <span className="font-semibold text-slate-800">
              {total.toLocaleString('en-US')}
            </span>{' '}
            thành viên
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => pushQuery(filters, page - 1, view)}
              className="h-8 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              Trước
            </button>
            <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#006591] px-2.5 text-xs font-semibold text-white">
              {page}
            </span>
            <span className="px-1 text-xs text-slate-400">/ {totalPages}</span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => pushQuery(filters, page + 1, view)}
              className="h-8 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      <AdjustContributionPointsModal
        open={showAdjustPointsModal}
        member={singleSelectedMember}
        onClose={() => setShowAdjustPointsModal(false)}
        onSuccess={handleModalSuccess}
      />

      <CreateMemberModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleModalSuccess}
      />

      <LockMemberModal
        open={showLockModal}
        selectedMembers={selectedMembers}
        onClose={() => setShowLockModal(false)}
        onSuccess={handleModalSuccess}
      />

      <UnlockMemberModal
        open={showUnlockModal}
        selectedMembers={selectedMembers}
        onClose={() => setShowUnlockModal(false)}
        onSuccess={handleModalSuccess}
      />

      <DeleteMemberModal
        open={showDeleteModal}
        selectedMembers={selectedMembers}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleModalSuccess}
      />
    </div>
  );
}