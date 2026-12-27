'use client';

import { useEffect, useRef, useState } from 'react';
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
  Typography,
} from 'antd';
import { createProductAction } from '../actions';
import {
  PRODUCT_CONDITIONS,
  type ApprovalStatus,
  type CategoryOption,
  type SellerOption,
} from '../types';

const { Text } = Typography;

interface CreateProductModalProps {
  open: boolean;
  categories: CategoryOption[];
  sellers: SellerOption[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

function toDatetimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CreateProductModal({
  open,
  categories,
  sellers,
  onClose,
  onSuccess,
}: CreateProductModalProps) {
  if (!open) return null;

  return (
    <CreateProductForm
      categories={categories}
      sellers={sellers}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function CreateProductForm({
  categories,
  sellers,
  onClose,
  onSuccess,
}: Omit<CreateProductModalProps, 'open'>) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [condition, setCondition] = useState<string>(PRODUCT_CONDITIONS[0]);
  const [startingPrice, setStartingPrice] = useState('50000000');
  const [bidStep, setBidStep] = useState('1000000');
  const [startTime, setStartTime] = useState(() =>
    toDatetimeLocal(new Date(Date.now() + 60 * 60 * 1000)),
  );
  const [endTime, setEndTime] = useState(() =>
    toDatetimeLocal(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
  );
  const [sellerId, setSellerId] = useState(sellers[0]?.id ?? '');
  const [approvalStatus, setApprovalStatus] =
    useState<ApprovalStatus>('pending_review');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        image: 'Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.',
      }));
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        image: 'Kích thước ảnh tối đa là 5MB.',
      }));
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
  };

  const handleSubmit = async () => {
    setError(null);
    setFieldErrors({});

    const formData = new FormData();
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
      const result = await createProductAction(formData);
      if (!result.success) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        if (result.error) setError(result.error);
        return;
      }
      onSuccess(result.message ?? 'Đã thêm sản phẩm mới.');
    } catch (err) {
      console.error('createProductAction error:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Đã xảy ra lỗi không xác định khi tạo sản phẩm.';
      setError(`Đã xảy ra lỗi khi tạo sản phẩm: ${message}`);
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
          <Text strong className="block text-lg text-slate-900">
            Thêm sản phẩm mới
          </Text>
          <Text type="secondary" className="text-sm font-normal">
            Nhập thông tin chi tiết để tạo lô đấu giá mới trên hệ thống.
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
      <Form
        layout="vertical"
        requiredMark
        onFinish={handleSubmit}
        className="space-y-1"
      >
        {error && (
          <Alert
            type="error"
            showIcon
            title={error}
            className="mb-4!"
          />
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
            placeholder="VD: Đồng hồ Omega Seamaster 300M..."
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
                placeholder="Chọn chủng loại"
                options={categories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                }))}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              label="Tình trạng"
              required
              validateStatus={fieldErrors.condition ? 'error' : undefined}
              help={fieldErrors.condition}
            >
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
            <Form.Item
              label="Người đăng"
              required
              validateStatus={fieldErrors.sellerId ? 'error' : undefined}
              help={fieldErrors.sellerId}
            >
              <Select
                size="large"
                showSearch
                optionFilterProp="label"
                value={sellerId || undefined}
                onChange={(value) => setSellerId(value)}
                placeholder="Chọn người đăng"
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
            onChange={handleImageChange}
            className="hidden"
          />

          {previewUrl && imageFile ? (
            <Card
              size="small"
              className="rounded-xl border-slate-200 bg-slate-50/70"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={`Xem trước ${imageFile.name}`}
                    className="h-20 w-20 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                  />
                  <div className="min-w-0">
                    <Text
                      strong
                      className="block truncate text-sm text-slate-800"
                    >
                      {imageFile.name}
                    </Text>
                    <Text type="secondary" className="mt-0.5 block text-xs">
                      {formatFileSize(imageFile.size)}
                    </Text>
                  </div>
                </div>

                <Space size={8} className="shrink-0">
                  <Button
                    disabled={submitting}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Chọn ảnh khác
                  </Button>
                  <Button
                    danger
                    disabled={submitting}
                    onClick={handleRemoveImage}
                  >
                    Xóa
                  </Button>
                </Space>
              </div>
            </Card>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center transition-colors hover:border-[#006591]/50 disabled:opacity-60"
            >
              <Text strong className="text-sm text-slate-800">
                Chọn ảnh từ thiết bị
              </Text>
              <Text type="secondary" className="mt-1 text-xs">
                Hỗ trợ PNG, JPG, WEBP tối đa 5MB
              </Text>
            </button>
          )}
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
            placeholder="Nhập mô tả tình trạng, xuất xứ và phụ kiện đi kèm..."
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
            {submitting ? 'Đang lưu...' : 'Lưu & Tạo sản phẩm'}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}