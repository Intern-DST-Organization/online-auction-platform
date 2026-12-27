'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Segmented,
  Select,
  Switch,
  Table,
  Tag,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { toast } from 'react-toastify';
import {
  togglePaymentGatewayAction,
  upsertPaymentGatewayAction,
} from '../actions';
import type { PaymentGatewayInput } from '../schemas';
import type {
  PaymentConnectionStatus,
  PaymentEnvironment,
  PaymentGatewayItem,
  PaymentGatewayStatus,
  PaymentGatewayType,
} from '../types';

interface PaymentGatewaysClientProps {
  initialGateways: PaymentGatewayItem[];
}

const GATEWAY_TYPE_LABELS: Record<PaymentGatewayType, string> = {
  online_qr: 'Online QR / Ngân hàng',
  ewallet: 'Ví điện tử',
  card_gateway: 'Cổng thẻ / QR',
  offline: 'Thanh toán tại quầy',
};

const ENV_TAG_MAP: Record<PaymentEnvironment, { label: string; color: string }> = {
  production: { label: 'Production', color: 'green' },
  sandbox: { label: 'Sandbox', color: 'gold' },
  offline: { label: 'Offline', color: 'default' },
};

const STATUS_TAG_MAP: Record<
  PaymentGatewayStatus,
  { label: string; color: string }
> = {
  active: { label: 'Đang hoạt động', color: 'cyan' },
  inactive: { label: 'Tạm tắt', color: 'default' },
  unconfigured: { label: 'Chưa cấu hình', color: 'warning' },
};

const CONNECTION_LABELS: Record<PaymentConnectionStatus, string> = {
  connected: 'Đã kết nối',
  untested: 'Chưa kiểm tra',
  no_api: 'Không yêu cầu API',
};

export function PaymentGatewaysClient({
  initialGateways,
}: PaymentGatewaysClientProps) {
  const [gateways, setGateways] = useState<PaymentGatewayItem[]>(initialGateways);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | PaymentGatewayType>('all');
  const [statusTab, setStatusTab] = useState<
    'all' | 'active' | 'inactive' | 'sandbox' | 'unconfigured'
  >('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PaymentGatewayItem | null>(null);
  const [isPending, startTransition] = useTransition();
  const [form] = Form.useForm<PaymentGatewayInput>();

  const stats = useMemo(() => {
    const total = gateways.length;
    const activeList = gateways.filter((g) => g.status === 'active');
    const prodCount = activeList.filter((g) => g.environment === 'production').length;
    const sandboxCount = activeList.filter((g) => g.environment === 'sandbox').length;
    const inactiveCount = total - activeList.length;
    const checkoutCount = gateways.filter(
      (g) => g.isEnabled && g.status === 'active',
    ).length;

    return {
      total,
      activeCount: activeList.length,
      prodCount,
      sandboxCount,
      inactiveCount,
      checkoutCount,
    };
  }, [gateways]);

  const filteredGateways = useMemo(() => {
    return gateways.filter((g) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !g.name.toLowerCase().includes(q) &&
          !g.code.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (typeFilter !== 'all' && g.gatewayType !== typeFilter) return false;
      if (statusTab === 'active' && g.status !== 'active') return false;
      if (statusTab === 'inactive' && g.status !== 'inactive') return false;
      if (statusTab === 'sandbox' && g.environment !== 'sandbox') return false;
      if (statusTab === 'unconfigured' && g.status !== 'unconfigured') return false;
      return true;
    });
  }, [gateways, search, typeFilter, statusTab]);

  const activeBuyerGateways = useMemo(
    () =>
      gateways.filter(
        (g) =>
          g.isEnabled && g.status === 'active' && g.environment !== 'sandbox',
      ),
    [gateways],
  );

  const safePage = Math.min(
    currentPage,
    Math.max(1, Math.ceil(filteredGateways.length / pageSize)),
  );

  const paginatedGateways = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredGateways.slice(start, start + pageSize);
  }, [filteredGateways, safePage, pageSize]);

  const handleToggle = (item: PaymentGatewayItem, checked: boolean) => {
    setGateways((prev) =>
      prev.map((g) =>
        g.id === item.id
          ? { ...g, isEnabled: checked, status: checked ? 'active' : 'inactive' }
          : g,
      ),
    );

    startTransition(async () => {
      const res = await togglePaymentGatewayAction(item.id, checked);
      if (!res.success) {
        setGateways((prev) =>
          prev.map((g) => (g.id === item.id ? item : g)),
        );
        toast.error(res.error);
      } else {
        toast.success(
          checked
            ? `Đã bật cổng "${item.name}".`
            : `Đã tạm tắt cổng "${item.name}".`,
        );
      }
    });
  };

  const openCreateModal = () => {
    setEditingItem(null);
    form.setFieldsValue({
      code: '',
      name: '',
      subtitle: '',
      gatewayType: 'online_qr',
      environment: 'sandbox',
      connectionStatus: 'untested',
      status: 'inactive',
      isEnabled: false,
      displayOrder: gateways.length + 1,
      description: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (item: PaymentGatewayItem) => {
    setEditingItem(item);
    form.setFieldsValue({
      id: item.id,
      code: item.code,
      name: item.name,
      subtitle: item.subtitle,
      gatewayType: item.gatewayType,
      environment: item.environment,
      connectionStatus: item.connectionStatus,
      status: item.status,
      isEnabled: item.isEnabled,
      displayOrder: item.displayOrder,
      description: item.description,
    });
    setModalOpen(true);
  };

  const handleSaveModal = async (values: PaymentGatewayInput) => {
    const payload: PaymentGatewayInput = {
      ...values,
      id: editingItem?.id,
    };

    startTransition(async () => {
      const res = await upsertPaymentGatewayAction(payload);
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        editingItem
          ? 'Đã cập nhật cấu hình cổng thanh toán.'
          : 'Đã thêm cổng thanh toán mới.',
      );
      setModalOpen(false);
      window.location.reload();
    });
  };

  const columns: ColumnsType<PaymentGatewayItem> = [
    {
      title: 'Thứ tự',
      dataIndex: 'displayOrder',
      key: 'displayOrder',
      width: 90,
      render: (order: number) => (
        <span className="font-semibold text-[#3e4850] tabular-nums">#{order}</span>
      ),
    },
    {
      title: 'Cổng thanh toán',
      key: 'name',
      render: (_, record) => (
        <div>
          <div className="font-semibold text-[#1a1c1c]">{record.name}</div>
          <div className="text-xs text-[#6e7881]">
            {record.subtitle || record.code}
          </div>
        </div>
      ),
    },
    {
      title: 'Môi trường',
      dataIndex: 'environment',
      key: 'environment',
      render: (env: PaymentEnvironment) => {
        const info = ENV_TAG_MAP[env];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: 'Kết nối',
      dataIndex: 'connectionStatus',
      key: 'connectionStatus',
      render: (conn: PaymentConnectionStatus) => (
        <span className="text-xs text-[#3e4850]">{CONNECTION_LABELS[conn]}</span>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: PaymentGatewayStatus) => {
        const info = STATUS_TAG_MAP[status];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: 'Hiển thị',
      key: 'isEnabled',
      render: (_, record) => (
        <Switch
          checked={record.isEnabled}
          disabled={isPending}
          onChange={(checked) => handleToggle(record, checked)}
        />
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, record) => (
        <Button type="link" onClick={() => openEditModal(record)}>
          {record.status === 'unconfigured' ? 'Thiết lập ngay' : 'Cấu hình'}
        </Button>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1c1c] sm:text-3xl">
            Quản lý cổng thanh toán
          </h1>
          <p className="mt-1 text-sm text-[#3e4850]">
            Bật/tắt và cấu hình các phương thức thanh toán hiển thị cho người thắng đấu giá.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a href="#buyer-preview">
            <Button size="large">Xem trước phía người mua</Button>
          </a>
          <Button
            type="primary"
            size="large"
            onClick={openCreateModal}
            className="!rounded-xl !bg-[#0ea5e9] !font-semibold hover:!bg-[#006591]"
          >
            + Thêm cổng thanh toán
          </Button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#bec8d2]/70 bg-white p-5">
          <p className="text-xs font-medium text-[#6e7881]">Tổng cổng thanh toán</p>
          <p className="mt-2 text-2xl font-bold text-[#1a1c1c] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-[#bec8d2]/70 bg-white p-5">
          <p className="text-xs font-medium text-[#6e7881]">Đang hoạt động</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1a1c1c] tabular-nums">
              {stats.activeCount}
            </span>
            <Tag color="green">
              {stats.prodCount} Production · {stats.sandboxCount} Sandbox
            </Tag>
          </div>
        </div>
        <div className="rounded-xl border border-[#bec8d2]/70 bg-white p-5">
          <p className="text-xs font-medium text-[#6e7881]">Tạm tắt / Chưa cấu hình</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1a1c1c] tabular-nums">
              {stats.inactiveCount}
            </span>
            <Tag>Chờ kích hoạt</Tag>
          </div>
        </div>
        <div className="rounded-xl border border-[#bec8d2]/70 bg-white p-5">
          <p className="text-xs font-medium text-[#6e7881]">
            Phương thức hiển thị ở Checkout
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#006591] tabular-nums">
              {stats.checkoutCount}
            </span>
            <Tag color="blue">Khả dụng</Tag>
          </div>
        </div>
      </div>

      {/* Bộ lọc & chuyển đổi Lưới / Bảng */}
      <div className="space-y-3 rounded-xl border border-[#bec8d2]/70 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            size="large"
            allowClear
            placeholder="Tìm tên cổng hoặc mã phương thức..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="flex-1"
          />
          <Select
            size="large"
            value={typeFilter}
            onChange={(val) => {
              setTypeFilter(val);
              setCurrentPage(1);
            }}
            className="w-full sm:w-52"
            options={[
              { label: 'Tất cả loại hình', value: 'all' },
              { label: 'Online QR / Ngân hàng', value: 'online_qr' },
              { label: 'Ví điện tử', value: 'ewallet' },
              { label: 'Cổng thẻ / QR', value: 'card_gateway' },
              { label: 'Thanh toán tại quầy', value: 'offline' },
            ]}
          />
          <Segmented
            size="large"
            value={viewMode}
            onChange={(val) => setViewMode(val as 'grid' | 'table')}
            options={[
              { label: 'Lưới', value: 'grid' },
              { label: 'Bảng', value: 'table' },
            ]}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: 'Tất cả' },
            { key: 'active', label: 'Đang hoạt động' },
            { key: 'inactive', label: 'Tạm tắt' },
            { key: 'sandbox', label: 'Thử nghiệm (Sandbox)' },
            { key: 'unconfigured', label: 'Chưa cấu hình' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusTab(
                  tab.key as
                    | 'all'
                    | 'active'
                    | 'inactive'
                    | 'sandbox'
                    | 'unconfigured',
                );
                setCurrentPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                statusTab === tab.key
                  ? 'bg-[#006591] text-white'
                  : 'bg-[#f3f3f4] text-[#3e4850] hover:bg-[#e8e8e8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chế độ Lưới hoặc Bảng */}
      {viewMode === 'table' ? (
        <div className="overflow-hidden rounded-xl border border-[#bec8d2]/70 bg-white">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={paginatedGateways}
            scroll={{ x: 820 }}
            pagination={false}
            locale={{ emptyText: 'Không tìm thấy cổng thanh toán phù hợp.' }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {paginatedGateways.map((item) => {
            const statusInfo = STATUS_TAG_MAP[item.status];
            const envInfo = ENV_TAG_MAP[item.environment];
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[#bec8d2]/70 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#1a1c1c]">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#6e7881]">
                        {item.subtitle || GATEWAY_TYPE_LABELS[item.gatewayType]}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Tag color={statusInfo.color}>{statusInfo.label}</Tag>
                      <Tag color={envInfo.color}>{envInfo.label}</Tag>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-xl bg-[#f9f9f9] px-3.5 py-2.5">
                    <span className="text-xs font-medium text-[#3e4850]">
                      • {CONNECTION_LABELS[item.connectionStatus]}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#6e7881]">
                        Hiển thị khi thanh toán
                      </span>
                      <Switch
                        checked={item.isEnabled}
                        disabled={isPending}
                        onChange={(checked) => handleToggle(item, checked)}
                      />
                    </div>
                  </div>

                  {item.environment === 'sandbox' && item.isEnabled && (
                    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      Đang ở chế độ thử nghiệm — không dùng để thu tiền thật.
                    </div>
                  )}

                  <div className="mt-4 space-y-1.5 text-xs text-[#3e4850]">
                    <p className="text-[#6e7881]">Mô tả hiển thị:</p>
                    <p className="leading-relaxed">{item.description || '—'}</p>
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-[#6e7881]">Thứ tự hiển thị:</span>
                      <span className="font-semibold tabular-nums">
                        #{item.displayOrder}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#6e7881]">Phí giao dịch:</span>
                      <span className="font-medium">Theo cấu hình hệ thống</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[#e2e8f0] pt-3">
                  <Button onClick={() => openEditModal(item)}>Cấu hình</Button>
                  {item.status === 'unconfigured' && (
                    <Button
                      type="default"
                      onClick={() => openEditModal(item)}
                      className="!border-[#0ea5e9] !text-[#006591]"
                    >
                      Thiết lập ngay
                    </Button>
                  )}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={openCreateModal}
            className="flex min-h-56 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#bec8d2] bg-white/60 p-6 text-sm font-medium text-[#6e7881] hover:border-[#006591] hover:text-[#006591] transition-colors"
          >
            <span className="mb-2 text-2xl">+</span>
            <span>Thêm cổng thanh toán</span>
          </button>
        </div>
      )}

      {/* Phân trang dùng chung cho cả Lưới và Bảng */}
      {filteredGateways.length > 0 && (
        <div className="flex justify-end">
          <Pagination
            current={safePage}
            pageSize={pageSize}
            total={filteredGateways.length}
            showSizeChanger
            pageSizeOptions={[6, 10, 20]}
            onChange={(page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            }}
            showTotal={(total, range) =>
              `Hiển thị ${range[0]}-${range[1]} / ${total} cổng thanh toán`
            }
          />
        </div>
      )}

      {/* Xem trước phía người mua */}
      <section
        id="buyer-preview"
        className="rounded-2xl border border-[#bec8d2]/70 bg-white p-5 sm:p-6"
      >
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <h2 className="text-sm font-bold text-[#1a1c1c]">
            Xem trước hiển thị phương thức thanh toán (Phía người mua)
          </h2>
          <span className="text-xs text-[#6e7881]">
            Cập nhật theo công tắc bật/tắt
          </span>
        </div>

        {activeBuyerGateways.length === 0 ? (
          <p className="text-sm text-[#6e7881]">
            Hiện chưa có cổng thanh toán nào được bật cho trang Checkout.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {activeBuyerGateways.map((g, idx) => (
              <div
                key={g.id}
                className={`rounded-xl border p-4 ${
                  idx === 0
                    ? 'border-[#0ea5e9] bg-[#f0f9ff]'
                    : 'border-[#bec8d2]/70 bg-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-[#1a1c1c]">
                    {g.name}
                  </span>
                  {g.environment === 'sandbox' && (
                    <Tag color="gold">Sandbox</Tag>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#6e7881]">{g.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal Thêm / Cấu hình cổng thanh toán */}
      <Modal
        open={modalOpen}
        title={
          editingItem ? `Cấu hình: ${editingItem.name}` : 'Thêm cổng thanh toán mới'
        }
        onCancel={() => setModalOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSaveModal}
          className="mt-4"
        >
          <Form.Item
            label="Mã cổng (code)"
            name="code"
            rules={[{ required: true, message: 'Vui lòng nhập mã cổng.' }]}
          >
            <Input
              placeholder="vd: vietqr, momo, vnpay"
              disabled={Boolean(editingItem)}
            />
          </Form.Item>

          <Form.Item
            label="Tên hiển thị"
            name="name"
            rules={[{ required: true, message: 'Vui lòng nhập tên cổng.' }]}
          >
            <Input placeholder="vd: Chuyển khoản VietQR" />
          </Form.Item>

          <Form.Item label="Phụ đề ngắn" name="subtitle">
            <Input placeholder="vd: Online QR / NAPAS 24/7" />
          </Form.Item>

          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Loại hình" name="gatewayType">
              <Select
                options={[
                  { label: 'Online QR', value: 'online_qr' },
                  { label: 'Ví điện tử', value: 'ewallet' },
                  { label: 'Cổng thẻ', value: 'card_gateway' },
                  { label: 'Tại quầy', value: 'offline' },
                ]}
              />
            </Form.Item>

            <Form.Item label="Môi trường" name="environment">
              <Select
                options={[
                  { label: 'Production', value: 'production' },
                  { label: 'Sandbox', value: 'sandbox' },
                  { label: 'Offline', value: 'offline' },
                ]}
              />
            </Form.Item>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Trạng thái" name="status">
              <Select
                options={[
                  { label: 'Đang hoạt động', value: 'active' },
                  { label: 'Tạm tắt', value: 'inactive' },
                  { label: 'Chưa cấu hình', value: 'unconfigured' },
                ]}
              />
            </Form.Item>

            <Form.Item label="Thứ tự hiển thị" name="displayOrder">
              <InputNumber min={1} className="w-full" />
            </Form.Item>
          </div>

          <Form.Item label="Mô tả hiển thị cho người mua" name="description">
            <Input.TextArea rows={3} />
          </Form.Item>

          <Form.Item label="Hiển thị ở Checkout" name="isEnabled" valuePropName="checked">
            <Switch />
          </Form.Item>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={isPending}
              className="!bg-[#006591]"
            >
              Lưu cấu hình
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
