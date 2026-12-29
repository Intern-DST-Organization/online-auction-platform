'use client';

import { useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd';
import { updateProductAction } from '../actions';
import {
  PRODUCT_CONDITIONS,
  type ApprovalStatus,
  type CategoryOption,
  type ProductItem,
  type SellerOption,
} from '../types';

const { Text } = Typography;

interface EditProductModalProps {
  open: boolean;
  product: ProductItem | null;
  categories: CategoryOption[];
  sellers: SellerOption[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EditProductModal({
  open,
  product,
  categories,
  sellers,
  onClose,
  onSuccess,
}: EditProductModalProps) {
  if (!open || !product) return null;

  return (
    <EditProductForm
      key={product.id}
      product={product}
      categories={categories}
      sellers={sellers}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function EditProductForm({
  product,
  categories,
  sellers,
  onClose,
  onSuccess,
}: {
  product: ProductItem;
  categories: CategoryOption[];
  sellers: SellerOption[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState(product.title);
  const [categoryId, setCategoryId] = useState(
    product.categoryId || categories[0]?.id || '',
  );
  const [condition, setCondition] = useState(
    product.condition || PRODUCT_CONDITIONS[0],
  );
  const [startingPrice, setStartingPrice] = useState(
    String(product.startingPrice),
  );
  const [bidStep, setBidStep] = useState(String(product.bidStep));
  const [startTime, setStartTime] = useState(
    toDatetimeLocal(product.startTime),
  );
  const [endTime, setEndTime] = useState(toDatetimeLocal(product.endTime));
  const [sellerId, setSellerId] = useState(product.sellerId);
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus>(
    product.approvalStatus,
  );
  const [description, setDescription] = useState(product.description);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async () => {
    setError(null);
    setFieldErrors({});

    const formData = new FormData();
    formData.set('id', product.id);
    formData.set('title', title);
    formData.set('categoryId', categoryId);
    formData.set('condition', condition);
    formData.set('startingPrice', startingPrice);
    formData.set('bidStep', bidStep);
    formData.set('startTime', startTime);
    formData.set('endTime', endTime);
    formData.set('sellerId', sellerId);
    formData.set('approvalStatus', approvalStatus);
    formData.set('description', description);
    if (imageFile) {
      formData.set('image', imageFile);
    }

    setSubmitting(true);
    try {
      const result = await updateProductAction(formData);
      if (!result.success) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        if (result.error) setError(result.error);
        return;
      }
      onSuccess(result.message ?? 'Đã cập nhật sản phẩm.');
    } catch {
      setError('Đã xảy ra lỗi khi cập nhật sản phẩm.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onCancel={() => {
        if (!submitting) onClose();
      }}
      centered
      width={680}
      closable={!submitting}
      mask={{ closable: !submitting }}
      footer={null}
      title={
        <div>
          <Space size={8} align="center">
            <Text strong className="text-lg text-slate-900">
              Cập nhật sản phẩm
            </Text>
            <Tag color="blue" className="m-0! font-semibold!">
              #{product.shortCode}
            </Tag>
          </Space>
          <Text type="secondary" className="mt-0.5 block text-sm font-normal">
            Chỉnh sửa thông tin chi tiết và trạng thái lô đấu giá.
          </Text>
        </div>
      }
      styles={{
        body: {
          maxHeight: '78vh',
          overflowY: 'auto',
          paddingTop: 12,
        },
      }}
    >
      <Form layout="vertical" requiredMark onFinish={handleSubmit}>
        {error && (
          <Alert type="error" showIcon title={error} className="mb-4!" />
        )}

        <Form.Item
          label="Tên sản phẩm"
          required
          validateStatus={fieldErrors.title ? 'error' : undefined}
          help={fieldErrors.title}
        >
          <Input
            size="large"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Form.Item>

        <Row gutter={[16, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Chủng loại"
              required
              validateStatus={fieldErrors.categoryId ? 'error' : undefined}
              help={fieldErrors.categoryId}
            >
              <Select
                size="large"
                value={categoryId || undefined}
                onChange={(value) => setCategoryId(value)}
                options={categories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                }))}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item label="Tình trạng" required>
              <Select
                size="large"
                value={condition}
                onChange={(value) => setCondition(value)}
                options={PRODUCT_CONDITIONS.map((cond) => ({
                  value: cond,
                  label: cond,
                }))}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={[16, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Giá khởi điểm (VNĐ)"
              required
              validateStatus={fieldErrors.startingPrice ? 'error' : undefined}
              help={fieldErrors.startingPrice}
            >
              <Input
                size="large"
                type="number"
                min={0}
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              label="Bước giá tối thiểu (VNĐ)"
              validateStatus={fieldErrors.bidStep ? 'error' : undefined}
              help={fieldErrors.bidStep}
            >
              <Input
                size="large"
                type="number"
                min={0}
                value={bidStep}
                onChange={(e) => setBidStep(e.target.value)}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={[16, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item
              label="Thời gian bắt đầu"
              required
              validateStatus={fieldErrors.startTime ? 'error' : undefined}
              help={fieldErrors.startTime}
            >
              <Input
                size="large"
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              label="Thời gian kết thúc"
              required
              validateStatus={fieldErrors.endTime ? 'error' : undefined}
              help={fieldErrors.endTime}
            >
              <Input
                size="large"
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={[16, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item label="Người đăng" required>
              <Select
                size="large"
                showSearch
                optionFilterProp="label"
                value={sellerId || undefined}
                onChange={(value) => setSellerId(value)}
                options={sellers.map((s) => ({
                  value: s.id,
                  label: s.email ? `${s.fullName} (${s.email})` : s.fullName,
                }))}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item label="Trạng thái duyệt">
              <Select
                size="large"
                value={approvalStatus}
                onChange={(value) => setApprovalStatus(value as ApprovalStatus)}
                options={[
                  { value: 'pending_review', label: 'Chưa duyệt' },
                  { value: 'approved', label: 'Được đăng' },
                  { value: 'rejected', label: 'Không được đăng' },
                  { value: 'cancelled', label: 'Đã hủy' },
                ]}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label="Hình ảnh sản phẩm"
          validateStatus={fieldErrors.image ? 'error' : undefined}
          help={fieldErrors.image}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />

          <Card
            size="small"
            className="rounded-xl border-slate-200 bg-slate-50/70"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {product.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.imageUrl}
                    alt={product.title}
                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[10px] text-slate-400">
                    No img
                  </div>
                )}
                <div className="min-w-0">
                  <Text
                    strong
                    className="block truncate text-sm text-slate-800"
                  >
                    {imageFile
                      ? imageFile.name
                      : product.imageUrl
                        ? 'Ảnh hiện tại'
                        : 'Chưa có ảnh'}
                  </Text>
                  <Text type="secondary" className="block text-xs">
                    PNG, JPG, WEBP tối đa 5MB
                  </Text>
                </div>
              </div>

              <Button
                disabled={submitting}
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0"
              >
                Thay ảnh
              </Button>
            </div>
          </Card>
        </Form.Item>

        <Form.Item
          label="Mô tả chi tiết"
          validateStatus={fieldErrors.description ? 'error' : undefined}
          help={fieldErrors.description}
        >
          <Input.TextArea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Form.Item>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <Button size="large" onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            loading={submitting}
            className="bg-[#006591]! hover:bg-[#004f73]!"
          >
            {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}