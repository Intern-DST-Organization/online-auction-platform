'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Button,
  Form,
  Input,
  Modal,
  Pagination,
  Segmented,
  Select,
  Table,
  Tag,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { toast } from 'react-toastify';
import { formatDateTimeVN } from '@/lib/format';
import { upsertTemplateAction } from '../actions';
import type { NotificationTemplateInput } from '../schemas';
import type {
  NotificationTemplateItem,
  TemplateStatus,
  TemplateType,
} from '../types';

interface TemplatesManagementClientProps {
  initialTemplates: NotificationTemplateItem[];
}

const TYPE_LABEL_MAP: Record<TemplateType, string> = {
  email: 'Email',
  invoice_pdf: 'Hóa đơn PDF',
  in_app: 'In-app',
  legal_doc: 'Tài liệu',
};

const STATUS_TAG_MAP: Record<
  TemplateStatus,
  { label: string; color: string }
> = {
  active: { label: 'Đang áp dụng', color: 'green' },
  draft: { label: 'Bản nháp', color: 'gold' },
  inactive: { label: 'Tạm tắt', color: 'default' },
};

export function TemplatesManagementClient({
  initialTemplates,
}: TemplatesManagementClientProps) {
  const [templates] = useState<NotificationTemplateItem[]>(initialTemplates);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TemplateStatus>('all');
  const [typeTab, setTypeTab] = useState<'all' | TemplateType>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(7);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] =
    useState<NotificationTemplateItem | null>(null);
  const [isPending, startTransition] = useTransition();
  const [form] = Form.useForm<NotificationTemplateInput>();

  const stats = useMemo(() => {
    const total = templates.length;
    const activeCount = templates.filter((t) => t.status === 'active').length;
    const draftCount = templates.filter((t) => t.status === 'draft').length;
    const pdfCount = templates.filter(
      (t) => t.templateType === 'invoice_pdf',
    ).length;

    const emailCount = templates.filter((t) => t.templateType === 'email').length;
    const inAppCount = templates.filter((t) => t.templateType === 'in_app').length;
    const legalCount = templates.filter((t) => t.templateType === 'legal_doc').length;

    return {
      total,
      activeCount,
      draftCount,
      pdfCount,
      emailCount,
      inAppCount,
      legalCount,
    };
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !t.name.toLowerCase().includes(q) &&
          !t.code.toLowerCase().includes(q) &&
          !t.triggerEvent.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (typeTab !== 'all' && t.templateType !== typeTab) return false;
      return true;
    });
  }, [templates, search, statusFilter, typeTab]);

  const safePage = Math.min(
    currentPage,
    Math.max(1, Math.ceil(filteredTemplates.length / pageSize)),
  );

  const paginatedTemplates = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTemplates.slice(start, start + pageSize);
  }, [filteredTemplates, safePage, pageSize]);

  const openCreateModal = () => {
    setEditingItem(null);
    form.setFieldsValue({
      code: '',
      name: '',
      templateType: 'email',
      triggerEvent: '',
      variablesCount: 0,
      content: '',
      status: 'draft',
    });
    setModalOpen(true);
  };

  const openEditModal = (item: NotificationTemplateItem) => {
    setEditingItem(item);
    form.setFieldsValue({
      id: item.id,
      code: item.code,
      name: item.name,
      templateType: item.templateType,
      triggerEvent: item.triggerEvent,
      variablesCount: item.variablesCount,
      content: item.content,
      status: item.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (values: NotificationTemplateInput) => {
    const payload: NotificationTemplateInput = {
      ...values,
      id: editingItem?.id,
    };

    startTransition(async () => {
      const res = await upsertTemplateAction(payload);
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        editingItem ? 'Đã cập nhật mẫu thành công.' : 'Đã tạo mẫu mới thành công.',
      );
      setModalOpen(false);
      window.location.reload();
    });
  };

  const columns: ColumnsType<NotificationTemplateItem> = [
    {
      title: 'Tên mẫu & mã',
      key: 'name',
      render: (_, record) => (
        <div>
          <div className="font-semibold text-[#1a1c1c]">{record.name}</div>
          <div className="font-mono text-xs text-[#6e7881]">{record.code}</div>
        </div>
      ),
    },
    {
      title: 'Loại',
      dataIndex: 'templateType',
      key: 'templateType',
      render: (type: TemplateType) => (
        <Tag>{TYPE_LABEL_MAP[type]}</Tag>
      ),
    },
    {
      title: 'Sự kiện kích hoạt',
      dataIndex: 'triggerEvent',
      key: 'triggerEvent',
      render: (val: string) => (
        <span className="text-xs text-[#3e4850]">{val}</span>
      ),
    },
    {
      title: 'Biến động',
      dataIndex: 'variablesCount',
      key: 'variablesCount',
      render: (count: number) => (
        <Tag color="blue" className="tabular-nums">
          {count} biến
        </Tag>
      ),
    },
    {
      title: 'Cập nhật lần cuối',
      key: 'updatedAt',
      render: (_, record) => (
        <span className="text-xs text-[#6e7881] tabular-nums">
          {formatDateTimeVN(record.updatedAt)} · {record.updatedBy}
        </span>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: TemplateStatus) => {
        const info = STATUS_TAG_MAP[status];
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, record) => (
        <Link href={`/ctrl-7x9k2m/templates/${record.id}`}>
          <Button type="link">Chỉnh sửa</Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1c1c] sm:text-3xl">
            Quản lý mẫu thông báo &amp; tài liệu
          </h1>
          <p className="mt-1 text-sm text-[#3e4850]">
            Chỉnh sửa nội dung email, hóa đơn PDF và thông báo tự động gửi tới người dùng.
          </p>
        </div>
        <Button
          type="primary"
          size="large"
          onClick={openCreateModal}
          className="!rounded-xl !bg-[#0ea5e9] !font-semibold hover:!bg-[#006591]"
        >
          + Tạo mẫu mới
        </Button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#bec8d2]/70 bg-white p-5">
          <p className="text-xs font-medium text-[#6e7881]">Tổng số mẫu</p>
          <p className="mt-2 text-2xl font-bold text-[#1a1c1c] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-[#bec8d2]/70 bg-white p-5">
          <p className="text-xs font-medium text-[#6e7881]">Đang áp dụng</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1a1c1c] tabular-nums">
              {stats.activeCount}
            </span>
            <Tag color="green">Hoạt động</Tag>
          </div>
        </div>
        <div className="rounded-xl border border-[#bec8d2]/70 bg-white p-5">
          <p className="text-xs font-medium text-[#6e7881]">Bản nháp</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1a1c1c] tabular-nums">
              {stats.draftCount}
            </span>
            <Tag color="gold">Chưa xuất bản</Tag>
          </div>
        </div>
        <div className="rounded-xl border border-[#bec8d2]/70 bg-white p-5">
          <p className="text-xs font-medium text-[#6e7881]">Mẫu hóa đơn / PDF</p>
          <p className="mt-2 text-2xl font-bold text-[#006591] tabular-nums">
            {stats.pdfCount}
          </p>
        </div>
      </div>

      {/* Thanh tìm kiếm, lọc & chuyển đổi Bảng / Lưới */}
      <div className="space-y-3 rounded-xl border border-[#bec8d2]/70 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            size="large"
            allowClear
            placeholder="Tìm tên mẫu, mã template hoặc sự kiện kích hoạt..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="flex-1"
          />
          <Select
            size="large"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            className="w-full sm:w-48"
            options={[
              { label: 'Tất cả trạng thái', value: 'all' },
              { label: 'Đang áp dụng', value: 'active' },
              { label: 'Bản nháp', value: 'draft' },
              { label: 'Tạm tắt', value: 'inactive' },
            ]}
          />
          <Segmented
            size="large"
            value={viewMode}
            onChange={(val) => setViewMode(val as 'table' | 'grid')}
            options={[
              { label: 'Bảng', value: 'table' },
              { label: 'Lưới', value: 'grid' },
            ]}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: `Tất cả (${stats.total})` },
            { key: 'email', label: `Mẫu Email (${stats.emailCount})` },
            { key: 'invoice_pdf', label: `Hóa đơn & PDF (${stats.pdfCount})` },
            { key: 'in_app', label: `Thông báo In-app (${stats.inAppCount})` },
            { key: 'legal_doc', label: `Biểu mẫu & Pháp lý (${stats.legalCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setTypeTab(tab.key as 'all' | TemplateType);
                setCurrentPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                typeTab === tab.key
                  ? 'bg-[#006591] text-white'
                  : 'bg-[#f3f3f4] text-[#3e4850] hover:bg-[#e8e8e8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bảng hoặc Lưới */}
      {viewMode === 'table' ? (
        <div className="overflow-hidden rounded-xl border border-[#bec8d2]/70 bg-white">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={paginatedTemplates}
            scroll={{ x: 880 }}
            pagination={false}
            locale={{ emptyText: 'Chưa có mẫu thông báo hoặc tài liệu nào.' }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {paginatedTemplates.map((item) => {
            const statusInfo = STATUS_TAG_MAP[item.status];
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[#bec8d2]/70 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#1a1c1c]">
                        {item.name}
                      </h3>
                      <p className="font-mono text-xs text-[#6e7881]">
                        {item.code}
                      </p>
                    </div>
                    <Tag color={statusInfo.color}>{statusInfo.label}</Tag>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Tag>{TYPE_LABEL_MAP[item.templateType]}</Tag>
                    <Tag color="blue">{item.variablesCount} biến</Tag>
                  </div>
                  <p className="mt-3 text-xs text-[#3e4850]">
                    <span className="font-medium">Sự kiện:</span> {item.triggerEvent}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#e2e8f0] pt-3">
                  <span className="text-xs text-[#6e7881] tabular-nums">
                    {formatDateTimeVN(item.updatedAt)}
                  </span>
                  <Link href={`/ctrl-7x9k2m/templates/${item.id}`}>
                    <Button>Chỉnh sửa</Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Phân trang */}
      {filteredTemplates.length > 0 && (
        <div className="flex justify-end">
          <Pagination
            current={safePage}
            pageSize={pageSize}
            total={filteredTemplates.length}
            showSizeChanger
            pageSizeOptions={[7, 10, 20]}
            onChange={(page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            }}
            showTotal={(total, range) =>
              `Hiển thị ${range[0]}-${range[1]} / ${total} mẫu`
            }
          />
        </div>
      )}

      {/* Modal Tạo / Chỉnh sửa mẫu */}
      <Modal
        open={modalOpen}
        title={
          editingItem
            ? `Chỉnh sửa mẫu: ${editingItem.name}`
            : 'Tạo mẫu thông báo / tài liệu mới'
        }
        onCancel={() => setModalOpen(false)}
        footer={null}
        width={640}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
          className="mt-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Form.Item
              label="Mã template (code)"
              name="code"
              rules={[{ required: true, message: 'Vui lòng nhập mã template.' }]}
            >
              <Input
                placeholder="vd: auction_won_payment"
                disabled={Boolean(editingItem)}
              />
            </Form.Item>

            <Form.Item label="Loại mẫu" name="templateType">
              <Select
                options={[
                  { label: 'Email', value: 'email' },
                  { label: 'Hóa đơn PDF', value: 'invoice_pdf' },
                  { label: 'Thông báo In-app', value: 'in_app' },
                  { label: 'Biểu mẫu & Pháp lý', value: 'legal_doc' },
                ]}
              />
            </Form.Item>
          </div>

          <Form.Item
            label="Tên mẫu"
            name="name"
            rules={[{ required: true, message: 'Vui lòng nhập tên mẫu.' }]}
          >
            <Input placeholder="vd: Thông báo thắng đấu giá & nhắc thanh toán" />
          </Form.Item>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Form.Item
              label="Sự kiện kích hoạt"
              name="triggerEvent"
              rules={[{ required: true, message: 'Vui lòng nhập sự kiện.' }]}
            >
              <Input placeholder="vd: Khi phiên kết thúc có người thắng" />
            </Form.Item>

            <Form.Item label="Trạng thái" name="status">
              <Select
                options={[
                  { label: 'Đang áp dụng', value: 'active' },
                  { label: 'Bản nháp', value: 'draft' },
                  { label: 'Tạm tắt', value: 'inactive' },
                ]}
              />
            </Form.Item>
          </div>

          <Form.Item
            label="Nội dung mẫu (dùng {{ten_bien}} cho biến động)"
            name="content"
            rules={[{ required: true, message: 'Vui lòng nhập nội dung mẫu.' }]}
          >
            <Input.TextArea rows={5} placeholder="Xin chào {{buyer_name}}..." />
          </Form.Item>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={isPending}
              className="!bg-[#006591]"
            >
              Lưu mẫu
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
