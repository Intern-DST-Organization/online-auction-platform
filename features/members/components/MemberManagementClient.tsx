'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Col,
  Divider,
  Empty,
  Form,
  Input,
  Pagination,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  type TableColumnsType,
} from 'antd';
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

const { Title, Text } = Typography;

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

function getRankTagColor(rank: MemberItem['rank']): string {
  switch (rank) {
    case 'diamond':
      return 'cyan';
    case 'platinum':
      return 'purple';
    case 'gold':
      return 'gold';
    case 'silver':
      return 'default';
    case 'bronze':
      return 'orange';
    default:
      return 'default';
  }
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

  const handleFilterSubmit = async () => {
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

  const columns: TableColumnsType<MemberItem> = [
    {
      title: 'ID',
      dataIndex: 'memberCode',
      key: 'memberCode',
      width: 100,
      render: (code: string) => (
        <Text strong className="whitespace-nowrap text-[#006591]!">
          #{code}
        </Text>
      ),
    },
    {
      title: 'Tên thành viên',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (fullName: string, member) => (
        <div>
          <Text strong className="block text-slate-900">
            {fullName}
          </Text>
          {!isTrashView && member.isLocked && (
            <Tag color="red" className="mt-1! m-0! text-[10px]! font-semibold!">
              Đang khóa
            </Tag>
          )}
        </div>
      ),
    },
    {
      title: 'Địa chỉ',
      dataIndex: 'address',
      key: 'address',
      render: (address: string) => (
        <Text className="text-slate-600">{address || '—'}</Text>
      ),
    },
    {
      title: 'Xếp hạng',
      key: 'rank',
      render: (_value, member) => {
        const evaluation = evaluateContributionStatus(member.contributionPoints);
        const displayRank =
          evaluation.tier.rank === 'none' ? member.rank : evaluation.tier.rank;
        const rankInfo = RANK_META[displayRank];

        if (evaluation.penalty.shouldWarn && !isTrashView) {
          return (
            <Tag color="red" className="m-0! font-medium!">
              Cảnh báo
            </Tag>
          );
        }

        return (
          <Tag
            color={getRankTagColor(displayRank)}
            title={evaluation.tier.benefitText || undefined}
            className="m-0! font-medium!"
          >
            {rankInfo.label}
          </Tag>
        );
      },
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      render: (email: string) => (
        <Text className="text-slate-600">{email}</Text>
      ),
    },
    ...(isTrashView
      ? ([
          {
            title: 'Lý do xóa',
            dataIndex: 'deleteReason',
            key: 'deleteReason',
            render: (reason: string | null | undefined) => (
              <Text type="secondary" className="block max-w-52 text-xs">
                {reason || '—'}
              </Text>
            ),
          },
          {
            title: 'Ngày xóa',
            dataIndex: 'deletedAt',
            key: 'deletedAt',
            render: (deletedAt: string | null | undefined) => (
              <Text type="secondary" className="whitespace-nowrap text-xs">
                {formatDateTime(deletedAt)}
              </Text>
            ),
          },
          {
            title: 'Khôi phục',
            key: 'restore',
            align: 'right',
            render: (_value: unknown, member: MemberItem) => {
              const isRowRestoring = restoringIds.includes(member.id);
              return (
                <Button
                  size="small"
                  loading={isRowRestoring}
                  disabled={isBulkRestoring && !isRowRestoring}
                  onClick={() => void handleRestoreMembers([member.id])}
                  className="border-emerald-200! bg-emerald-50! font-semibold! text-emerald-700! hover:bg-emerald-100!"
                >
                  {isRowRestoring ? 'Đang khôi phục...' : 'Khôi phục'}
                </Button>
              );
            },
          },
        ] satisfies TableColumnsType<MemberItem>)
      : ([
          {
            title: 'SĐT',
            dataIndex: 'phone',
            key: 'phone',
            render: (phone: string) => (
              <Text className="whitespace-nowrap text-slate-600">
                {phone || '—'}
              </Text>
            ),
          },
          {
            title: 'Lần đăng nhập cuối',
            dataIndex: 'lastLoginAt',
            key: 'lastLoginAt',
            render: (lastLoginAt: string | null | undefined) => (
              <Text type="secondary" className="whitespace-nowrap text-xs">
                {formatDateTime(lastLoginAt)}
              </Text>
            ),
          },
          {
            title: 'Điểm cống hiến',
            dataIndex: 'contributionPoints',
            key: 'contributionPoints',
            align: 'right',
            render: (points: number) => {
              const evaluation = evaluateContributionStatus(points);
              const isNegativePoints = points < 0;
              return (
                <div>
                  <Text
                    strong
                    className={`tabular-nums ${
                      isNegativePoints ? 'text-red-600!' : 'text-slate-900!'
                    }`}
                  >
                    {points.toLocaleString('en-US')}
                  </Text>
                  {evaluation.penalty.shouldWarn && (
                    <div className="mt-0.5 text-[11px] font-medium text-red-600">
                      {evaluation.penalty.penaltyText}
                    </div>
                  )}
                </div>
              );
            },
          },
        ] satisfies TableColumnsType<MemberItem>)),
  ];

  const tabItems = [
    {
      key: 'active',
      label: (
        <Space size={8}>
          <span>Danh sách thành viên</span>
          <Badge
            count={activeTotal}
            showZero
            color={!isTrashView ? '#e0f2fe' : '#e2e8f0'}
            styles={{
              indicator: {
                color: !isTrashView ? '#006591' : '#475569',
                fontWeight: 600,
              },
            }}
          />
        </Space>
      ),
    },
    {
      key: 'trash',
      label: (
        <Space size={8}>
          <span>Thùng rác</span>
          <Badge
            count={trashedTotal}
            showZero
            color={isTrashView ? '#e0f2fe' : '#e2e8f0'}
            styles={{
              indicator: {
                color: isTrashView ? '#006591' : '#475569',
                fontWeight: 600,
              },
            }}
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header + Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <Title level={3} className="mb-1! text-slate-900!">
            Quản lý thành viên
          </Title>
          <Text type="secondary" className="text-sm">
            Kiểm soát tài khoản, phân loại xếp hạng và quản lý trạng thái khóa
            thành viên.
          </Text>
        </div>

        <Space wrap size={8}>
          {isTrashView ? (
            <Button
              size="large"
              type="primary"
              loading={isBulkRestoring}
              disabled={selectedIds.length === 0 || isBulkRestoring}
              onClick={() => void handleRestoreMembers(selectedIds)}
              className="bg-emerald-600! hover:bg-emerald-700!"
            >
              Khôi phục đã chọn
            </Button>
          ) : (
            <>
              <Button
                size="large"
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
                className="border-sky-200! bg-sky-50! text-[#006591]! hover:bg-sky-100!"
              >
                Điểm cống hiến
              </Button>
              <Button
                size="large"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  setNotice(null);
                  setShowDeleteModal(true);
                }}
              >
                Xóa
              </Button>
              <Button
                size="large"
                danger
                disabled={selectedIds.length === 0}
                onClick={() => {
                  setNotice(null);
                  setShowLockModal(true);
                }}
              >
                Khóa
              </Button>
              <Button
                size="large"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  setNotice(null);
                  setShowUnlockModal(true);
                }}
              >
                Mở Khóa
              </Button>
              <Button
                size="large"
                type="primary"
                onClick={() => {
                  setNotice(null);
                  setShowCreateModal(true);
                }}
                className="bg-[#006591]! hover:bg-[#004f73]!"
              >
                + Thêm mới
              </Button>
            </>
          )}
        </Space>
      </div>

      {/* Tabs */}
      <Tabs
        activeKey={view}
        items={tabItems}
        onChange={(key) => handleSwitchView(key as MemberView)}
        className="mb-0!"
      />

      {notice && (
        <Alert
          type={notice.type}
          showIcon
          closable
          onClose={() => setNotice(null)}
          title={notice.text}
        />
      )}

      {/* Card bộ lọc */}
      <Card
        className="rounded-2xl border-slate-200 shadow-sm"
        styles={{ body: { padding: 20 } }}
      >
        <Form
          layout="vertical"
          requiredMark={false}
          onFinish={handleFilterSubmit}
        >
          <Row gutter={[16, 12]}>
            <Col xs={24} sm={12} lg={5}>
              <Form.Item
                label="ID thành viên"
                validateStatus={filterErrors.memberCode ? 'error' : undefined}
                help={filterErrors.memberCode}
                className="mb-0!"
              >
                <Input
                  size="large"
                  allowClear
                  value={filters.memberCode}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, memberCode: e.target.value }))
                  }
                  placeholder="VD: MB-8492"
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} lg={5}>
              <Form.Item
                label="Tên thành viên"
                validateStatus={filterErrors.fullName ? 'error' : undefined}
                help={filterErrors.fullName}
                className="mb-0!"
              >
                <Input
                  size="large"
                  allowClear
                  value={filters.fullName}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, fullName: e.target.value }))
                  }
                  placeholder="Nhập tên..."
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} lg={5}>
              <Form.Item
                label="Địa chỉ"
                validateStatus={filterErrors.address ? 'error' : undefined}
                help={filterErrors.address}
                className="mb-0!"
              >
                <Input
                  size="large"
                  allowClear
                  value={filters.address}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, address: e.target.value }))
                  }
                  placeholder="Tỉnh/Thành phố..."
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} lg={5}>
              <Form.Item
                label="Email"
                validateStatus={filterErrors.email ? 'error' : undefined}
                help={filterErrors.email}
                className="mb-0!"
              >
                <Input
                  size="large"
                  allowClear
                  value={filters.email}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="name@domain.com"
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} lg={4}>
              <Form.Item label="Xếp hạng" className="mb-0!">
                <Select
                  size="large"
                  value={filters.rank}
                  onChange={(value) => {
                    const nextRank = value as MemberRankFilter;
                    const nextFilters = { ...filters, rank: nextRank };
                    setFilters(nextFilters);
                    lastAppliedFiltersRef.current = serializeFilters(nextFilters);
                    setSelectedIds([]);
                    pushQuery(nextFilters, 1, view);
                  }}
                  options={[
                    { value: 'all', label: 'Tất cả xếp hạng' },
                    { value: 'diamond', label: 'Kim cương' },
                    { value: 'platinum', label: 'Bạch kim' },
                    { value: 'gold', label: 'Vàng' },
                    { value: 'silver', label: 'Bạc' },
                    { value: 'bronze', label: 'Đồng' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider className="my-4!" />

          <div className="flex items-center justify-end gap-3">
            <Button type="text" onClick={handleResetFilters}>
              Đặt lại
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              className="bg-[#006591]! hover:bg-[#004f73]!"
            >
              Lọc kết quả
            </Button>
          </div>
        </Form>
      </Card>

      {/* Giao diện Desktop: Bảng */}
      <Card
        className="hidden overflow-hidden rounded-2xl border-slate-200 shadow-sm md:block"
        styles={{ body: { padding: 0 } }}
      >
        <Table<MemberItem>
          rowKey="id"
          columns={columns}
          dataSource={members}
          scroll={{ x: 'max-content' }}
          rowSelection={{
            selectedRowKeys: selectedIds,
            onChange: (keys) => setSelectedIds(keys.map(String)),
          }}
          rowClassName={(member) =>
            member.contributionPoints < 0 && !isTrashView ? 'bg-red-50/25' : ''
          }
          locale={{
            emptyText: (
              <Empty
                description={
                  isTrashView
                    ? 'Thùng rác đang trống.'
                    : 'Không tìm thấy thành viên nào phù hợp.'
                }
              />
            ),
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: false,
            onChange: (nextPage) => pushQuery(filters, nextPage, view),
            showTotal: (totalCount, range) =>
              `Hiển thị ${range[0]}-${range[1]} trong tổng số ${totalCount.toLocaleString('en-US')} thành viên`,
            className: 'px-5 py-2',
          }}
        />
      </Card>

      {/* Giao diện Mobile: Danh sách Card (không cần cuộn ngang) */}
      <div className="space-y-3 md:hidden">
        {members.length === 0 ? (
          <Card className="rounded-2xl border-slate-200 shadow-sm">
            <Empty
              description={
                isTrashView
                  ? 'Thùng rác đang trống.'
                  : 'Không tìm thấy thành viên nào phù hợp.'
              }
            />
          </Card>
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
              <Card
                key={member.id}
                size="small"
                className={`rounded-2xl shadow-sm ${
                  isChecked
                    ? 'border-[#006591] bg-sky-50/30'
                    : isNegativePoints && !isTrashView
                      ? 'border-red-200 bg-red-50/20'
                      : 'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={isChecked}
                    onChange={(e) => {
                      setSelectedIds((prev) =>
                        e.target.checked
                          ? [...prev, member.id]
                          : prev.filter((id) => id !== member.id),
                      );
                    }}
                    className="mt-1!"
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Text strong className="text-xs text-[#006591]!">
                        #{member.memberCode}
                      </Text>

                      {evaluation.penalty.shouldWarn && !isTrashView ? (
                        <Tag color="red" className="m-0! text-[11px]!">
                          Cảnh báo
                        </Tag>
                      ) : (
                        <Tag
                          color={getRankTagColor(displayRank)}
                          className="m-0! text-[11px]!"
                        >
                          {rankInfo.label}
                        </Tag>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Text strong className="text-sm text-slate-900">
                        {member.fullName}
                      </Text>
                      {!isTrashView && member.isLocked && (
                        <Tag color="red" className="m-0! text-[10px]!">
                          Đang khóa
                        </Tag>
                      )}
                    </div>

                    <div className="space-y-0.5 text-xs text-slate-600">
                      <p className="truncate">{member.email}</p>
                      {member.address && <p>Địa chỉ: {member.address}</p>}
                    </div>

                    {isTrashView ? (
                      <div className="space-y-0.5 pt-1 text-xs text-slate-500">
                        <p>Lý do: {member.deleteReason || '—'}</p>
                        <p>Ngày xóa: {formatDateTime(member.deletedAt)}</p>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <span className="text-slate-500">
                          SĐT: {member.phone || '—'}
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            isNegativePoints ? 'text-red-600' : 'text-slate-900'
                          }`}
                        >
                          {member.contributionPoints.toLocaleString('en-US')}{' '}
                          điểm
                        </span>
                      </div>
                    )}

                    {!isTrashView && (
                      <p className="text-[11px] text-slate-400">
                        Đăng nhập cuối: {formatDateTime(member.lastLoginAt)}
                      </p>
                    )}

                    {!isTrashView && evaluation.penalty.shouldWarn && (
                      <p className="text-[11px] font-medium text-red-600">
                        {evaluation.penalty.penaltyText}
                      </p>
                    )}
                  </div>
                </div>

                {isTrashView && (
                  <>
                    <Divider className="my-2.5!" />
                    <div className="flex justify-end">
                      <Button
                        size="small"
                        loading={isRowRestoring}
                        disabled={isBulkRestoring && !isRowRestoring}
                        onClick={() => void handleRestoreMembers([member.id])}
                        className="border-emerald-200! bg-emerald-50! font-semibold! text-emerald-700!"
                      >
                        {isRowRestoring ? 'Đang khôi phục...' : 'Khôi phục'}
                      </Button>
                    </div>
                  </>
                )}
              </Card>
            );
          })
        )}

        {total > 0 && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
            <Text type="secondary" className="text-xs">
              Hiển thị {(page - 1) * pageSize + 1}-
              {Math.min(page * pageSize, total)} /{' '}
              {total.toLocaleString('en-US')} thành viên
            </Text>
            <Pagination
              current={page}
              pageSize={pageSize}
              total={total}
              size="small"
              showSizeChanger={false}
              onChange={(nextPage) => pushQuery(filters, nextPage, view)}
            />
          </div>
        )}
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