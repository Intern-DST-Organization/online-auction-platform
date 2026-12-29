'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, DatePicker, Form, Input, InputNumber, Select } from 'antd';
import { toast } from 'react-toastify';
import { createSellRequestAction } from '../actions';
import { sellRequestSchema } from '../schemas';

interface CategoryOption {
  id: string;
  name: string;
}

interface SellRequestFormProps {
  categories: CategoryOption[];
}

interface SellFormValues {
  title: string;
  categoryId: string;
  startingPrice: number;
  bidStep: number;
  description: string;
  startTime?: { toISOString: () => string };
  endTime?: { toISOString: () => string };
}

const BID_STEP_OPTIONS = [
  { label: '50.000 ₫', value: 50000 },
  { label: '100.000 ₫', value: 100000 },
  { label: '200.000 ₫', value: 200000 },
  { label: '500.000 ₫', value: 500000 },
  { label: '1.000.000 ₫', value: 1000000 },
];

export function SellRequestForm({ categories }: SellRequestFormProps) {
  const router = useRouter();
  const [form] = Form.useForm<SellFormValues>();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 5);
    setSelectedFiles(files);
  };

  const handleReset = () => {
    form.resetFields();
    setSelectedFiles([]);
  };

  const handleFinish = async (values: SellFormValues) => {
    const startTimeStr = values.startTime?.toISOString() ?? '';
    const endTimeStr = values.endTime?.toISOString() ?? '';

    try {
      await sellRequestSchema.validate(
        {
          title: values.title ?? '',
          categoryId: values.categoryId ?? '',
          startingPrice: values.startingPrice ?? 0,
          bidStep: values.bidStep ?? 0,
          description: values.description ?? '',
          startTime: startTimeStr,
          endTime: endTimeStr,
        },
        { abortEarly: false },
      );
    } catch (err) {
      if (err && typeof err === 'object' && 'inner' in err) {
        const inner = (err as { inner: Array<{ path?: string; message: string }> }).inner;
        form.setFields(
          inner
            .filter((item) => Boolean(item.path))
            .map((item) => ({
              name: item.path as keyof SellFormValues,
              errors: [item.message],
            })),
        );
      }
      toast.error('Vui lòng kiểm tra lại thông tin sản phẩm.');
      return;
    }

    const formData = new FormData();
    formData.set('title', values.title);
    formData.set('categoryId', values.categoryId);
    formData.set('startingPrice', String(values.startingPrice));
    formData.set('bidStep', String(values.bidStep));
    formData.set('description', values.description);
    formData.set('startTime', startTimeStr);
    formData.set('endTime', endTimeStr);
    for (const file of selectedFiles) {
      formData.append('images', file);
    }

    setIsSubmitting(true);
    try {
      const res = await createSellRequestAction(formData);
      if (res.success) {
        toast.success(
          'Đã gửi yêu cầu đấu giá thành công! Sản phẩm đang chờ quản trị viên kiểm duyệt.',
        );
        handleReset();
        router.refresh();
      } else {
        if (res.fieldErrors) {
          form.setFields(
            Object.entries(res.fieldErrors).map(([name, errors]) => ({
              name: name as keyof SellFormValues,
              errors,
            })),
          );
        }
        toast.error(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <p className="text-xs text-[#6e7881]">
        <Link href="/" className="hover:text-[#006591]">
          Trang chủ
        </Link>
        {' › '}
        <span>Đăng ký bán hàng</span>
        {' › '}
        <span className="font-medium text-[#1a1c1c]">Yêu cầu đấu giá</span>
      </p>

      <div className="rounded-2xl border border-[#bec8d2]/70 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 border-b border-[#e2e8f0] pb-4">
          <h1 className="text-2xl font-bold text-[#1a1c1c]">
            Yêu cầu đấu giá sản phẩm
          </h1>
          <p className="mt-1 text-sm text-[#3e4850]">
            Gửi thông tin sản phẩm vật phẩm của bạn để ban kiểm định AuctionHub xét duyệt.
          </p>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          onFinishFailed={() =>
            toast.error('Vui lòng kiểm tra lại thông tin sản phẩm.')
          }
          requiredMark="optional"
        >
          <Form.Item
            label="Tên sản phẩm *"
            name="title"
            rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm.' }]}
          >
            <Input size="large" placeholder="Nhập tên đầy đủ của sản phẩm..." />
          </Form.Item>

          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Form.Item
              label="Chủng loại *"
              name="categoryId"
              rules={[{ required: true, message: 'Vui lòng chọn chủng loại.' }]}
            >
              <Select
                size="large"
                placeholder="Chọn chủng loại sản phẩm"
                options={categories.map((c) => ({ label: c.name, value: c.id }))}
              />
            </Form.Item>

            <Form.Item
              label="Giá ban đầu (VND) *"
              name="startingPrice"
              rules={[{ required: true, message: 'Vui lòng nhập giá ban đầu.' }]}
            >
              <InputNumber
                size="large"
                min={1000}
                step={50000}
                placeholder="0"
                className="w-full"
                suffix="₫"
              />
            </Form.Item>
          </div>

          <Form.Item
            label="Bước giá (Bid increment) *"
            name="bidStep"
            rules={[{ required: true, message: 'Vui lòng chọn bước giá.' }]}
          >
            <Select
              size="large"
              placeholder="Chọn bước giá tối thiểu cho mỗi lần trả"
              options={BID_STEP_OPTIONS}
            />
          </Form.Item>

          <div className="mb-4">
            <label className="mb-1.5 block text-sm font-medium text-[#1a1c1c]">
              Hình ảnh sản phẩm (tối đa 5 ảnh)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#bec8d2] bg-[#f9f9f9] p-6 text-center hover:border-[#006591]">
              <span className="text-sm font-medium text-[#1a1c1c]">
                Nhấn để chọn tối đa 5 hình ảnh
              </span>
              <span className="mt-1 text-xs text-[#6e7881]">
                Hỗ trợ định dạng JPG, PNG (Tối đa 10MB/ảnh)
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {selectedFiles.length > 0 && (
              <p className="mt-2 text-xs font-medium text-[#006591]">
                Đã chọn {selectedFiles.length} ảnh:{' '}
                {selectedFiles.map((f) => f.name).join(', ')}
              </p>
            )}
          </div>

          <Form.Item
            label="Thông tin chi tiết / Mô tả tình trạng *"
            name="description"
            extra="Vui lòng cung cấp thông tin trung thực về tình trạng, phụ kiện đi kèm và thời gian bảo hành (nếu có)."
            rules={[{ required: true, message: 'Vui lòng nhập mô tả sản phẩm.' }]}
          >
            <Input.TextArea
              rows={4}
              placeholder="Mô tả chi tiết tình trạng hiện tại của sản phẩm, phụ kiện đi kèm, thời gian bảo hành và các lưu ý khác..."
            />
          </Form.Item>

          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Form.Item
              label="Thời gian bắt đầu dự kiến *"
              name="startTime"
              rules={[
                { required: true, message: 'Vui lòng chọn thời gian bắt đầu.' },
              ]}
            >
              <DatePicker
                showTime
                size="large"
                format="DD/MM/YYYY HH:mm"
                className="w-full"
                placeholder="Chọn ngày giờ bắt đầu"
              />
            </Form.Item>

            <Form.Item
              label="Thời gian kết thúc dự kiến *"
              name="endTime"
              rules={[
                { required: true, message: 'Vui lòng chọn thời gian kết thúc.' },
              ]}
            >
              <DatePicker
                showTime
                size="large"
                format="DD/MM/YYYY HH:mm"
                className="w-full"
                placeholder="Chọn ngày giờ kết thúc"
              />
            </Form.Item>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#e2e8f0] pt-4">
            <Button size="large" onClick={handleReset} disabled={isSubmitting}>
              Nhập lại
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              loading={isSubmitting}
              className="!rounded-xl !bg-[#0ea5e9] !font-semibold hover:!bg-[#006591]"
            >
              {isSubmitting ? 'Đang gửi...' : 'Đăng ký sản phẩm'}
            </Button>
          </div>
        </Form>
      </div>
    </div>
  );
}
