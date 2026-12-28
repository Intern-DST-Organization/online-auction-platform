'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Input, Segmented, Select, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { formatDateTimeVN, formatVND } from '@/lib/format';
import {
  updateOrderPaymentStatusAction,
  type AdminOrderPaymentTarget,
} from '../actions';
import type {
  AdminTransactionItem,
  AdminTransactionStats,
  OrderStatusFilter,
} from '../types';

interface TransactionsDashboardProps {
  items: AdminTransactionItem[];
  stats: AdminTransactionStats;
}

const STATUS_MAP: Record<
  AdminTransactionItem['orderStatus'],
  { label: string; color: string }
> = {
  completed: { label: 'Đã thanh toán', color: 'green' },
  paid: { label: 'Đã thanh toán', color: 'green' },
  pending_payment: { label: 'Chưa thanh toán', color: 'orange' },
  expired: { label: 'Quá hạn', color: 'red' },
  failed: { label: 'Thất bại', color: 'red' },
};

export function TransactionsDashboard({
  items,
  stats,
}: TransactionsDashboardProps) {
  const router = useRouter();
  const [sellerFilter, setSellerFilter] = useState('');
  const [buyerFilter, setBuyerFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('all');
  const [chartRange, setChartRange] = useState<'day' | 'month' | 'year'>('day');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handlePaymentStatusChange = async (
    orderId: string,
    target: AdminOrderPaymentTarget,
  ) => {
    setFeedback(null);
    setUpdatingOrderId(orderId);
    try {
      const result = await updateOrderPaymentStatusAction(orderId, target);
      if (!result.ok) {
        setFeedback({ type: 'error', text: result.message });
        return;
      }
      setFeedback({ type: 'success', text: result.message });
      router.refresh();
    } catch {
      setFeedback({
        type: 'error',
        text: 'Không thể kết nối máy chủ khi cập nhật tình trạng đơn hàng.',
      });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (
        sellerFilter &&
        !item.sellerName.toLowerCase().includes(sellerFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        buyerFilter &&
        !item.buyerName.toLowerCase().includes(buyerFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        productFilter &&
        !item.productTitle.toLowerCase().includes(productFilter.toLowerCase())
      ) {
        return false;
      }
      if (statusFilter !== 'all') {
        if (statusFilter === 'completed' || statusFilter === 'paid') {
          if (item.orderStatus !== 'completed' && item.orderStatus !== 'paid') {
            return false;
          }
        } else if (item.orderStatus !== statusFilter) {
          return false;
        }
      }
      return true;
    });
  }, [items, sellerFilter, buyerFilter, productFilter, statusFilter]);

  // Dữ liệu biểu đồ cột đơn giản từ danh sách giao dịch
  const chartBars = useMemo(() => {
    const groups = new Map<string, number>();
    for (const item of filteredItems) {
      const d = new Date(item.createdAt);
      const label =
        chartRange === 'day'
          ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
          : chartRange === 'month'
            ? `T${d.getMonth() + 1}/${d.getFullYear()}`
            : `${d.getFullYear()}`;
      groups.set(label, (groups.get(label) ?? 0) + 1);
    }
    const entries = Array.from(groups.entries()).slice(0, 7);
    const maxVal = Math.max(...entries.map(([, v]) => v), 1);
    return entries.map(([label, count]) => ({
      label,
      count,
      heightPercent: Math.max(15, Math.round((count / maxVal) * 100)),
    }));
  }, [filteredItems, chartRange]);

  const handleExportCsv = () => {
    const headers = [
      'Mã giao dịch',
      'Thời gian',
      'Người đăng',
      'Người mua',
      'Tên SP',
      'Thành tiền',
      'Tình trạng',
    ];
    const rows = filteredItems.map((item) => [
      item.orderCode,
      formatDateTimeVN(item.createdAt),
      item.sellerName,
      item.buyerName,
      item.productTitle,
      String(item.winningPrice),
      STATUS_MAP[item.orderStatus].label,
    ]);
    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'giao-dich-dau-gia.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: ColumnsType<AdminTransactionItem> = [
    {
      title: 'Mã giao dịch',
      dataIndex: 'orderCode',
      key: 'orderCode',
      render: (code: string) => (
        <span className="font-semibold text-[#006591] tabular-nums">{code}</span>
      ),
    },
    {
      title: 'Thời gian',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => (
        <span className="text-xs text-[#3e4850] tabular-nums">
          {formatDateTimeVN(val)}
        </span>
      ),
    },
    {
      title: 'Người đăng',
      dataIndex: 'sellerName',
      key: 'sellerName',
    },
    {
      title: 'Người mua',
      dataIndex: 'buyerName',
      key: 'buyerName',
    },
    {
      title: 'Tên SP',
      dataIndex: 'productTitle',
      key: 'productTitle',
    },
    {
      title: 'Thành tiền',
      dataIndex: 'winningPrice',
      key: 'winningPrice',
      render: (price: number) => (
        <span className="font-semibold text-[#1a1c1c] tabular-nums">
          {formatVND(price)}
        </span>
      ),
    },
    {
      title: 'Phí dịch vụ',
      key: 'fee',
      render: () => (
        <span className="text-xs text-[#6e7881]" title="Chờ chốt công thức (DEC-02)">
          Chờ chốt
        </span>
      ),
    },
    {
      title: 'Tình trạng',
      dataIndex: 'orderStatus',
      key: 'orderStatus',
      render: (status: AdminTransactionItem['orderStatus']) => {
        const info = STATUS_MAP[status];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: 'Cập nhật thanh toán',
      key: 'updatePayment',
      render: (_: unknown, record: AdminTransactionItem) => {
        const isPaid =
          record.orderStatus === 'completed' || record.orderStatus === 'paid';
        const isEditable = isPaid || record.orderStatus === 'pending_payment';

        if (!isEditable) {
          return (
            <span className="text-xs text-[#6e7881]">Không khả dụng</span>
          );
        }

        const nextTarget: AdminOrderPaymentTarget = isPaid
          ? 'pending_payment'
          : 'paid';

        return (
          <Select<AdminOrderPaymentTarget>
            size="small"
            value={isPaid ? 'paid' : 'pending_payment'}
            loading={updatingOrderId === record.id}
            disabled={updatingOrderId === record.id}
            onChange={(val) => {
              if (val !== (isPaid ? 'paid' : 'pending_payment')) {
                void handlePaymentStatusChange(record.id, nextTarget);
              }
            }}
            className="w-40"
            options={[
              { label: 'Chưa thanh toán', value: 'pending_payment' },
              { label: 'Đã thanh toán', value: 'paid' },
            ]}
          />
        );
      },
    },
  ];

  return (
    <div className="min-h-screen bg-[#f9f9f9] text-[#1a1c1c] p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1a1c1c]">
              Quản lý giao dịch & Thống kê
            </h1>
            <p className="text-sm text-[#3e4850] mt-1">
              Theo dõi chi tiết các phiên đấu giá thành công và số liệu thống kê.
            </p>
          </div>
          <Button onClick={handleExportCsv} size="large">
            Xuất Excel (CSV)
          </Button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-[#bec8d2]/70 p-5">
            <p className="text-sm text-[#3e4850]">Tổng giao dịch</p>
            <p className="text-2xl font-bold text-[#1a1c1c] mt-2 tabular-nums">
              {stats.totalTransactions}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#bec8d2]/70 p-5">
            <p className="text-sm text-[#3e4850]">Tổng doanh thu</p>
            <p className="text-2xl font-bold text-[#1a1c1c] mt-2 tabular-nums">
              {formatVND(stats.totalRevenue)}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#bec8d2]/70 p-5">
            <p className="text-sm text-[#3e4850]">Phí dịch vụ thu về</p>
            <p className="text-2xl font-bold text-[#6e7881] mt-2">
              Chờ chốt (DEC-02)
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#bec8d2]/70 p-5">
            <p className="text-sm text-[#3e4850]">Tỷ lệ thành công</p>
            <p className="text-2xl font-bold text-[#006591] mt-2 tabular-nums">
              {stats.successRate}%
            </p>
          </div>
        </div>

        {/* Biểu đồ thống kê */}
        <div className="bg-white rounded-xl border border-[#bec8d2]/70 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-semibold text-[#1a1c1c]">
                Thống kê số lượng sản phẩm đã được đấu giá
              </h2>
              <p className="text-xs text-[#6e7881]">
                Biểu đồ trực quan theo khoảng thời gian
              </p>
            </div>
            <Segmented
              value={chartRange}
              onChange={(val) => setChartRange(val as 'day' | 'month' | 'year')}
              options={[
                { label: 'Ngày', value: 'day' },
                { label: 'Tháng', value: 'month' },
                { label: 'Năm', value: 'year' },
              ]}
            />
          </div>

          {chartBars.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-sm text-[#6e7881]">
              Chưa có dữ liệu giao dịch để hiển thị biểu đồ.
            </div>
          ) : (
            <div className="h-48 flex items-end gap-3 pt-4 border-b border-[#e2e8f0]">
              {chartBars.map((bar) => (
                <div
                  key={bar.label}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                >
                  <div
                    className="w-full max-w-16 bg-[#5bb8fe] rounded-t-md transition-all"
                    style={{ height: `${bar.heightPercent}%` }}
                    title={`${bar.label}: ${bar.count} giao dịch`}
                  />
                  <span className="text-xs text-[#6e7881] pb-2">{bar.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bộ lọc */}
        <div className="bg-white rounded-xl border border-[#bec8d2]/70 p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Input
              placeholder="Tìm người đăng..."
              value={sellerFilter}
              onChange={(e) => setSellerFilter(e.target.value)}
              allowClear
            />
            <Input
              placeholder="Tìm người mua..."
              value={buyerFilter}
              onChange={(e) => setBuyerFilter(e.target.value)}
              allowClear
            />
            <Input
              placeholder="Tìm tên sản phẩm..."
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              allowClear
            />
            <Select
              value={statusFilter}
              onChange={(val) => setStatusFilter(val)}
              options={[
                { label: 'Tất cả tình trạng', value: 'all' },
                { label: 'Đã thanh toán', value: 'completed' },
                { label: 'Chưa thanh toán', value: 'pending_payment' },
                { label: 'Quá hạn', value: 'expired' },
                { label: 'Thất bại', value: 'failed' },
              ]}
            />
            <Button
              onClick={() => {
                setSellerFilter('');
                setBuyerFilter('');
                setProductFilter('');
                setStatusFilter('all');
              }}
            >
              Đặt lại bộ lọc
            </Button>
          </div>
        </div>

        {/* Bảng giao dịch */}
        {feedback && (
          <Alert
            type={feedback.type}
            showIcon
            closable
            onClose={() => setFeedback(null)}
            message={feedback.text}
          />
        )}
        <div className="bg-white rounded-xl border border-[#bec8d2]/70 overflow-hidden">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={filteredItems}
            scroll={{ x: 1080 }}
            pagination={{ pageSize: 10, showSizeChanger: false }}
            locale={{ emptyText: 'Chưa có giao dịch nào.' }}
          />
        </div>
      </div>
    </div>
  );
}
