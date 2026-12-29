'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Divider,
  Empty,
  Form,
  Input,
  Modal,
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
import {
  permanentlyDeleteProductsAction,
  restoreProductsAction,
} from '../actions';
import {
  APPROVAL_STATUS_META,
  PRICE_RANGE_OPTIONS,
  PRODUCT_CONDITIONS,
  type CategoryOption,
  type PriceRangeFilter,
  type ProductFilterValues,
  type ProductItem,
  type ProductViewTab,
  type SellerOption,
} from '../types';
import { productFilterSchema } from '../validation';
import { CreateProductModal } from './CreateProductModal';
import { DeleteProductModal } from './DeleteProductModal';
import { EditProductModal } from './EditProductModal';
import { ReviewProductModal } from './ReviewProductModal';

const { Title, Text } = Typography;

interface ProductManagementClientProps {
  products: ProductItem[];
  categories: CategoryOption[];
  sellers: SellerOption[];
  total: number;
  page: number;
  pageSize: number;
  activeTab: ProductViewTab;
  activeCount: number;
  trashCount: number;
  initialFilters: ProductFilterValues;
}

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
}

function formatDeletedAt(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getApprovalTagColor(status: ProductItem['approvalStatus']): string {
  if (status === 'approved') return 'green';
  if (status === 'rejected') return 'red';
  return 'gold';
}

export function ProductManagementClient({
  products,
  categories,
  sellers,
  total,
  page,
  pageSize,
  activeTab,
  activeCount,
  trashCount,
  initialFilters,
}: ProductManagementClientProps) {
  const router = useRouter();
  const [filters, setFilters] = useState<ProductFilterValues>(initialFilters);
  const [filterErrors, setFilterErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [permanentDeleteTargets, setPermanentDeleteTargets] = useState<
    ProductItem[]
  >([]);
  const [permanentDeleting, setPermanentDeleting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [reviewProduct, setReviewProduct] = useState<ProductItem | null>(null);
  const [editProduct, setEditProduct] = useState<ProductItem | null>(null);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const isTrashView = activeTab === 'trash';

  const selectedProducts = useMemo(
    () => products.filter((p) => selectedIds.includes(p.id)),
    [products, selectedIds],
  );

  const pushQuery = (
    nextFilters: ProductFilterValues,
    nextPage = 1,
    nextTab: ProductViewTab = activeTab,
  ) => {
    const params = new URLSearchParams();
    if (nextTab === 'trash') params.set('view', 'trash');
    if (nextFilters.title) params.set('title', nextFilters.title);
    if (nextFilters.categoryId && nextFilters.categoryId !== 'all') {
      params.set('categoryId', nextFilters.categoryId);
    }
    if (nextFilters.sellerName) {
      params.set('sellerName', nextFilters.sellerName);
    }
    if (nextFilters.priceRange && nextFilters.priceRange !== 'all') {
      params.set('priceRange', nextFilters.priceRange);
    }
    if (nextFilters.condition && nextFilters.condition !== 'all') {
      params.set('condition', nextFilters.condition);
    }
    if (nextPage > 1) params.set('page', String(nextPage));

    const queryString = params.toString();
    router.push(
      `${ADMIN_BASE_PATH}/products${queryString ? `?${queryString}` : ''}`,
    );
  };

  const handleSwitchTab = (nextTab: ProductViewTab) => {
    if (nextTab === activeTab) return;
    setSelectedIds([]);
    setNotice(null);
    pushQuery(filters, 1, nextTab);
  };

  const applyFilterImmediately = (patch: Partial<ProductFilterValues>) => {
    const nextFilters: ProductFilterValues = { ...filters, ...patch };
    setFilters(nextFilters);
    setFilterErrors({});
    setNotice(null);
    setSelectedIds([]);
    pushQuery(nextFilters, 1, activeTab);
  };

  const handleFilterSubmit = async () => {
    setNotice(null);

    try {
      const validated = await productFilterSchema.validate(filters, {
        abortEarly: false,
      });
      setFilterErrors({});
      setSelectedIds([]);
      pushQuery(
        {
          title: validated.title,
          categoryId: validated.categoryId,
          sellerName: validated.sellerName,
          priceRange: validated.priceRange as PriceRangeFilter,
          condition: validated.condition,
        },
        1,
        activeTab,
      );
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
    const empty: ProductFilterValues = {
      title: '',
      categoryId: 'all',
      sellerName: '',
      priceRange: 'all',
      condition: 'all',
    };
    setFilters(empty);
    setFilterErrors({});
    setSelectedIds([]);
    pushQuery(empty, 1, activeTab);
  };

  const handleRestore = async (ids: string[]) => {
    if (ids.length === 0) return;
    setNotice(null);
    setRestoring(true);
    try {
      const result = await restoreProductsAction({ productIds: ids });
      if (!result.success) {
        setNotice({
          type: 'error',
          text: result.error ?? 'Không thể khôi phục sản phẩm.',
        });
        return;
      }
      setSelectedIds([]);
      setNotice({
        type: 'success',
        text: result.message ?? 'Đã khôi phục sản phẩm.',
      });
      router.refresh();
    } catch {
      setNotice({
        type: 'error',
        text: 'Đã xảy ra lỗi khi khôi phục sản phẩm.',
      });
    } finally {
      setRestoring(false);
    }
  };

  const handleConfirmPermanentDelete = async () => {
    if (permanentDeleteTargets.length === 0) return;

    setNotice(null);
    setPermanentDeleting(true);
    try {
      const result = await permanentlyDeleteProductsAction({
        productIds: permanentDeleteTargets.map((item) => item.id),
      });
      setPermanentDeleteTargets([]);

      if (!result.success) {
        setNotice({
          type: 'error',
          text: result.error ?? 'Không thể xóa vĩnh viễn sản phẩm.',
        });
        return;
      }

      setSelectedIds([]);
      setNotice({
        type: 'success',
        text: result.message ?? 'Đã xóa vĩnh viễn sản phẩm.',
      });
      router.refresh();
    } catch {
      setPermanentDeleteTargets([]);
      setNotice({
        type: 'error',
        text: 'Đã xảy ra lỗi khi xóa vĩnh viễn sản phẩm.',
      });
    } finally {
      setPermanentDeleting(false);
    }
  };

  const handleModalSuccess = (message: string) => {
    setShowCreateModal(false);
    setShowDeleteModal(false);
    setReviewProduct(null);
    setEditProduct(null);
    setSelectedIds([]);
    setNotice({ type: 'success', text: message });
    router.refresh();
  };

  const columns: TableColumnsType<ProductItem> = [
    {
      title: 'ID',
      dataIndex: 'shortCode',
      key: 'shortCode',
      width: 90,
      render: (shortCode: string) => (
        <Text strong className="text-slate-700">
          #{shortCode}
        </Text>
      ),
    },
    {
      title: 'Ảnh',
      dataIndex: 'imageUrl',
      key: 'imageUrl',
      width: 80,
      render: (imageUrl: string | null, record) =>
        imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={record.title}
            className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[10px] text-slate-400">
            No img
          </div>
        ),
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, product) =>
        isTrashView ? (
          <Text className="block max-w-55 font-medium text-slate-700">
            {title}
          </Text>
        ) : (
          <Button
            type="link"
            className="h-auto! max-w-55! whitespace-normal! p-0! text-left! font-medium! text-[#006591]!"
            onClick={() => {
              setNotice(null);
              setReviewProduct(product);
            }}
          >
            {title}
          </Button>
        ),
    },
    {
      title: 'Chủng loại',
      dataIndex: 'categoryName',
      key: 'categoryName',
      render: (categoryName: string) => (
        <Text className="text-slate-600">{categoryName}</Text>
      ),
    },
    {
      title: 'Người đăng',
      dataIndex: 'sellerName',
      key: 'sellerName',
      render: (sellerName: string) => (
        <Text className="text-slate-600">{sellerName}</Text>
      ),
    },
    {
      title: 'Giá ban đầu',
      dataIndex: 'startingPrice',
      key: 'startingPrice',
      render: (price: number) => (
        <Text strong className="whitespace-nowrap text-slate-900 tabular-nums">
          {formatVnd(price)}
        </Text>
      ),
    },
    ...(isTrashView
      ? ([
          {
            title: 'Lý do xóa',
            dataIndex: 'deleteReason',
            key: 'deleteReason',
            render: (reason: string | null) => (
              <Text type="secondary" className="block max-w-56 text-xs">
                {reason || 'Không ghi lý do'}
              </Text>
            ),
          },
          {
            title: 'Ngày xóa',
            dataIndex: 'deletedAt',
            key: 'deletedAt',
            render: (deletedAt: string | null) => (
              <Text type="secondary" className="whitespace-nowrap text-xs">
                {formatDeletedAt(deletedAt)}
              </Text>
            ),
          },
          {
            title: 'Thao tác',
            key: 'trashActions',
            align: 'center',
            render: (_value: unknown, product: ProductItem) => (
              <Space size={8}>
                <Button
                  size="small"
                  disabled={restoring || permanentDeleting}
                  onClick={() => handleRestore([product.id])}
                  className="border-emerald-200! bg-emerald-50! font-semibold! text-emerald-700! hover:bg-emerald-100!"
                >
                  Khôi phục
                </Button>
                <Button
                  size="small"
                  danger
                  disabled={restoring || permanentDeleting}
                  onClick={() => {
                    setNotice(null);
                    setPermanentDeleteTargets([product]);
                  }}
                >
                  Xóa vĩnh viễn
                </Button>
              </Space>
            ),
          },
        ] satisfies TableColumnsType<ProductItem>)
      : ([
          {
            title: 'Trạng thái duyệt',
            dataIndex: 'approvalStatus',
            key: 'approvalStatus',
            render: (status: ProductItem['approvalStatus']) => {
              const statusMeta = APPROVAL_STATUS_META[status];
              return (
                <Tag color={getApprovalTagColor(status)}>
                  {statusMeta.label}
                </Tag>
              );
            },
          },
          {
            title: 'Tình trạng',
            dataIndex: 'condition',
            key: 'condition',
            render: (condition: string) => (
              <Text className="text-slate-600">{condition}</Text>
            ),
          },
          {
            title: 'Duyệt',
            key: 'review',
            align: 'center',
            width: 72,
            render: (_value: unknown, product: ProductItem) => (
              <Button
                type="text"
                aria-label={`Duyệt ${product.title}`}
                title="Kiểm duyệt sản phẩm"
                className="text-[#006591]! hover:bg-sky-50!"
                onClick={() => {
                  setNotice(null);
                  setReviewProduct(product);
                }}
                icon={
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                }
              />
            ),
          },
          {
            title: 'Sửa',
            key: 'edit',
            align: 'center',
            width: 72,
            render: (_value: unknown, product: ProductItem) => (
              <Button
                type="text"
                aria-label={`Sửa ${product.title}`}
                title="Sửa sản phẩm"
                className="text-slate-600! hover:bg-slate-100! hover:text-[#006591]!"
                onClick={() => {
                  setNotice(null);
                  setEditProduct(product);
                }}
                icon={
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                }
              />
            ),
          },
        ] satisfies TableColumnsType<ProductItem>)),
  ];

  const tabItems = [
    {
      key: 'active',
      label: (
        <Space size={8}>
          <span>Danh sách sản phẩm</span>
          <Badge
            count={activeCount}
            showZero
            color="#e2e8f0"
            styles={{ indicator: { color: '#475569', fontWeight: 600 } }}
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
            count={trashCount}
            showZero
            color={trashCount > 0 ? '#fee2e2' : '#e2e8f0'}
            styles={{
              indicator: {
                color: trashCount > 0 ? '#b91c1c' : '#475569',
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
            Quản lý sản phẩm
          </Title>
          <Text type="secondary" className="text-sm">
            Kiểm duyệt, theo dõi và quản lý toàn bộ các lô đấu giá trên hệ
            thống.
          </Text>
        </div>

        <Space wrap size={8}>
          {isTrashView ? (
            <>
              <Button
                size="large"
                danger
                disabled={
                  selectedIds.length === 0 || restoring || permanentDeleting
                }
                onClick={() => {
                  setNotice(null);
                  setPermanentDeleteTargets(selectedProducts);
                }}
              >
                Xóa vĩnh viễn đã chọn
              </Button>
              <Button
                size="large"
                type="primary"
                loading={restoring}
                disabled={selectedIds.length === 0 || permanentDeleting}
                onClick={() => handleRestore(selectedIds)}
                className="bg-emerald-600! hover:bg-emerald-700!"
              >
                Khôi phục đã chọn
              </Button>
            </>
          ) : (
            <>
              <Button
                size="large"
                danger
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
                type="primary"
                onClick={() => {
                  setNotice(null);
                  setShowCreateModal(true);
                }}
                className="bg-[#006591]! hover:bg-[#004f73]!"
              >
                + Thêm sản phẩm
              </Button>
            </>
          )}
        </Space>
      </div>

      {/* Tabs: Danh sách chính / Thùng rác */}
      <Tabs
        activeKey={activeTab}
        items={tabItems}
        onChange={(key) => handleSwitchTab(key as ProductViewTab)}
        className="mb-0"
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
          <Row gutter={[16, 0]}>
            <Col xs={24} sm={12} lg={5}>
              <Form.Item
                label="Tên sản phẩm"
                validateStatus={filterErrors.title ? 'error' : undefined}
                help={filterErrors.title}
                className="mb-0!"
              >
                <Input
                  size="large"
                  allowClear
                  value={filters.title}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="Nhập tên..."
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} lg={5}>
              <Form.Item label="Loại sản phẩm" className="mb-0!">
                <Select
                  size="large"
                  value={filters.categoryId}
                  onChange={(value) =>
                    applyFilterImmediately({ categoryId: value })
                  }
                  options={[
                    { value: 'all', label: 'Tất cả chủng loại' },
                    ...categories.map((cat) => ({
                      value: cat.id,
                      label: cat.name,
                    })),
                  ]}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} lg={5}>
              <Form.Item
                label="Người đăng"
                validateStatus={filterErrors.sellerName ? 'error' : undefined}
                help={filterErrors.sellerName}
                className="mb-0!"
              >
                <Input
                  size="large"
                  allowClear
                  value={filters.sellerName}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, sellerName: e.target.value }))
                  }
                  placeholder="Tên người đăng..."
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} lg={5}>
              <Form.Item label="Mức giá" className="mb-0!">
                <Select
                  size="large"
                  value={filters.priceRange}
                  onChange={(value) =>
                    applyFilterImmediately({
                      priceRange: value as PriceRangeFilter,
                    })
                  }
                  options={PRICE_RANGE_OPTIONS.map((opt) => ({
                    value: opt.value,
                    label: opt.label,
                  }))}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} lg={4}>
              <Form.Item label="Tình trạng" className="mb-0!">
                <Select
                  size="large"
                  value={filters.condition}
                  onChange={(value) =>
                    applyFilterImmediately({ condition: value })
                  }
                  options={[
                    { value: 'all', label: 'Tất cả tình trạng' },
                    ...PRODUCT_CONDITIONS.map((cond) => ({
                      value: cond,
                      label: cond,
                    })),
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

      {/* Bảng danh sách */}
      <Card
        className="overflow-hidden rounded-2xl border-slate-200 shadow-sm"
        styles={{ body: { padding: 0 } }}
      >
        <Table<ProductItem>
          rowKey="id"
          columns={columns}
          dataSource={products}
          scroll={{ x: 'max-content' }}
          rowSelection={{
            selectedRowKeys: selectedIds,
            onChange: (keys) => setSelectedIds(keys.map(String)),
          }}
          locale={{
            emptyText: (
              <Empty
                description={
                  isTrashView
                    ? 'Thùng rác đang trống.'
                    : 'Không tìm thấy sản phẩm nào phù hợp.'
                }
              />
            ),
          }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: false,
            onChange: (nextPage) => pushQuery(filters, nextPage, activeTab),
            showTotal: (totalCount, range) =>
              `Hiển thị ${range[0]}-${range[1]} trong tổng số ${totalCount.toLocaleString('vi-VN')} sản phẩm`,
            className: 'px-5 py-2',
          }}
        />
      </Card>

      {/* Modal xác nhận xóa vĩnh viễn */}
      <Modal
        open={permanentDeleteTargets.length > 0}
        onCancel={() => {
          if (!permanentDeleting) setPermanentDeleteTargets([]);
        }}
        centered
        width={480}
        closable={!permanentDeleting}
        mask={{ closable: !permanentDeleting }}
        title="Xác nhận xóa vĩnh viễn sản phẩm"
        footer={[
          <Button
            key="cancel"
            disabled={permanentDeleting}
            onClick={() => setPermanentDeleteTargets([])}
          >
            Hủy
          </Button>,
          <Button
            key="delete"
            type="primary"
            danger
            loading={permanentDeleting}
            onClick={handleConfirmPermanentDelete}
          >
            Xóa vĩnh viễn
          </Button>,
        ]}
      >
        <div className="space-y-3 pt-2">
          <p className="text-sm text-slate-700">
            Bạn có chắc chắn muốn xóa vĩnh viễn{' '}
            <span className="font-semibold">
              {permanentDeleteTargets.length} sản phẩm
            </span>{' '}
            đang chọn khỏi cơ sở dữ liệu?
          </p>

          <ul className="max-h-36 list-disc space-y-1 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 py-2 pl-7 pr-3 text-xs text-slate-700">
            {permanentDeleteTargets.map((item) => (
              <li key={item.id}>
                #{item.shortCode} — {item.title}
              </li>
            ))}
          </ul>

          <Alert
            type="warning"
            showIcon
            title="Hành động này không thể hoàn tác. Các sản phẩm đã từng có lượt đấu giá hoặc đơn hàng sẽ bị hệ thống từ chối xóa."
          />
        </div>
      </Modal>

      <CreateProductModal
        open={showCreateModal}
        categories={categories}
        sellers={sellers}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleModalSuccess}
      />

      <ReviewProductModal
        open={reviewProduct !== null}
        product={reviewProduct}
        onClose={() => setReviewProduct(null)}
        onSuccess={handleModalSuccess}
      />

      <EditProductModal
        open={editProduct !== null}
        product={editProduct}
        categories={categories}
        sellers={sellers}
        onClose={() => setEditProduct(null)}
        onSuccess={handleModalSuccess}
      />

      <DeleteProductModal
        open={showDeleteModal}
        selectedProducts={selectedProducts}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleModalSuccess}
      />
    </div>
  );
}