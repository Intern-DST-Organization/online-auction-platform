'use client';

import Link from 'next/link';
import { Button, Card, Empty, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { formatDateTimeVN, formatVND } from '@/lib/format';
import type { OrderPaymentStatus, ProfileOrderItem } from '../queries';

const { Title, Text } = Typography;

interface OrderHistoryClientProps {
  items: ProfileOrderItem[];
}

const ORDER_STATUS_META: Record<
  OrderPaymentStatus,
  { label: string; color: string }
> = {
  paid: { label: 'Đã thanh toán', color: 'green' },
  completed: { label: 'Đã thanh toán', color: 'green' },
  pending_payment: { label: 'Chưa thanh toán', color: 'orange' },
  expired: { label: 'Quá hạn', color: 'red' },
  failed: { label: 'Thất bại', color: 'red' },
};

export function OrderHistoryClient({ items }: OrderHistoryClientProps) {
  const columns: ColumnsType<ProfileOrderItem> = [
    {
      title: 'Mã đơn',
      dataIndex: 'orderCode',
      key: 'orderCode',
      render: (code: string) => (
        <span className="font-semibold text-[#006591] tabular-nums">{code}</span>
      ),
    },
    {
      title: 'Sản phẩm',
      dataIndex: 'productTitle',
      key: 'productTitle',
      render: (_: string, record: ProfileOrderItem) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {record.imageUrl ? (
              <img
                src={record.imageUrl}
                alt={record.productTitle}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>
          <span className="font-medium text-slate-900 line-clamp-2">
            {record.productTitle}
          </span>
        </div>
      ),
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      align: 'right',
      render: (amount: number) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatVND(amount)}
        </span>
      ),
    },
    {
      title: 'Tình trạng',
      dataIndex: 'orderStatus',
      key: 'orderStatus',
      render: (status: OrderPaymentStatus) => {
        const meta = ORDER_STATUS_META[status];
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) => (
        <span className="text-xs text-slate-500 tabular-nums">
          {formatDateTimeVN(value)}
        </span>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      align: 'right',
      render: (_: unknown, record: ProfileOrderItem) => (
        <div className="flex items-center justify-end gap-2">
          <Link href={`/orders/${record.id}`}>
            <Button size="small">Chi tiết</Button>
          </Link>
          {record.orderStatus === 'pending_payment' && (
            <Link href="/orders">
              <Button size="small" type="primary">
                Thanh toán
              </Button>
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <Card
      className="rounded-2xl border-slate-200 shadow-sm"
      styles={{ body: { padding: '24px' } }}
    >
      <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Title level={4} className="mb-1 text-lg text-slate-900">
            Đơn hàng của tôi
          </Title>
          <Text type="secondary" className="text-sm">
            Theo dõi tình trạng thanh toán các đơn hàng bạn đã thắng đấu giá
          </Text>
        </div>
        <Link href="/orders">
          <Button type="default">Tới trang thanh toán</Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <Empty
          description="Bạn chưa có đơn hàng nào."
          className="py-10"
        >
          <Link href="/auctions">
            <Button type="primary">Khám phá đấu giá</Button>
          </Link>
        </Empty>
      ) : (
        <Table
          rowKey="id"
          columns={columns}
          dataSource={items}
          scroll={{ x: 760 }}
          pagination={{ pageSize: 8, showSizeChanger: false }}
        />
      )}
    </Card>
  );
}
