"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Avatar,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  Menu,
  Modal,
  Row,
  Space,
  Typography,
  type MenuProps,
} from "antd";
import * as yup from "yup";
import { AUTH_STATE_CHANGED_EVENT } from "@/lib/auth-events";
import {
  signOutAction,
  updateAvatarAction,
  updateProfileAction,
} from "../actions";
import type { ProfileOrderItem, SellingHistoryItem } from "../queries";
import {
  profileSchema,
  type ProfileData,
  type ProfileFormValues,
} from "../validation";
import { OrderHistoryClient } from "./OrderHistoryClient";
import { SellingHistoryClient } from "./SellingHistoryClient";

const { Title, Text } = Typography;

const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

export type ProfileTab = "info" | "orders" | "sales-history";

export interface ProfileNotice {
  type: "success" | "error";
  text: string;
}

interface ProfileFormProps {
  initialData: ProfileData;
  initialNotice?: ProfileNotice | null;
  orderHistory: ProfileOrderItem[];
  sellingHistory: SellingHistoryItem[];
  initialTab?: ProfileTab;
}

export function ProfileForm({
  initialData,
  initialNotice = null,
  orderHistory,
  sellingHistory,
}: ProfileFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tabParam = searchParams.get("tab");
  const activeTab: ProfileTab =
    tabParam === "orders"
      ? "orders"
      : tabParam === "sales-history"
        ? "sales-history"
        : "info";

  const handleTabChange = (tab: ProfileTab) => {
    const nextUrl =
      tab === "info" ? "/profile" : `/profile?tab=${tab}`;
    router.replace(nextUrl, { scroll: false });
  };

  const [savedValues, setSavedValues] = useState<ProfileFormValues>({
    fullName: initialData.fullName,
    email: initialData.email,
    dateOfBirth: initialData.dateOfBirth,
    idCard: initialData.idCard,
    phone: initialData.phone,
    address: initialData.address,
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [values, setValues] = useState<ProfileFormValues>(savedValues);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ProfileFormValues, string>>
  >({});
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialData.avatarUrl ?? null
  );
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<ProfileNotice | null>(initialNotice);

  // Giải phóng URL tạm khi đổi ảnh khác, bỏ chọn hoặc unmount
  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  const hasFormChanges = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(savedValues),
    [values, savedValues]
  );

  const isDirty = hasFormChanges || pendingAvatarFile !== null;
  const displayedAvatarUrl = avatarPreviewUrl ?? avatarUrl;

  const handleChange = (field: keyof ProfileFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (notice) setNotice(null);
  };

  const clearPendingAvatar = () => {
    setPendingAvatarFile(null);
    setAvatarPreviewUrl(null);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setNotice(null);
    handleTabChange("info");

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setNotice({
        type: "error",
        text: "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP.",
      });
      return;
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      setNotice({
        type: "error",
        text: "Kích thước ảnh tối đa là 2MB.",
      });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPendingAvatarFile(file);
    setAvatarPreviewUrl(previewUrl);
  };

  const handleCancel = () => {
    if (isDirty) {
      setShowCancelModal(true);
    } else {
      router.back();
    }
  };

  const handleDiscardChanges = () => {
    setShowCancelModal(false);
    setValues(savedValues);
    clearPendingAvatar();
    setErrors({});
    router.back();
  };

  const handleSubmit = async () => {
    setNotice(null);

    if (!isDirty) {
      setNotice({
        type: "success",
        text: "Không có thay đổi nào cần lưu.",
      });
      return;
    }

    // Validate form nếu có thay đổi thông tin chữ
    if (hasFormChanges) {
      try {
        await profileSchema.validate(values, { abortEarly: false });
        setErrors({});
      } catch (err) {
        if (err instanceof yup.ValidationError) {
          const fieldErrors: Partial<Record<keyof ProfileFormValues, string>> =
            {};
          err.inner.forEach((item) => {
            const path = item.path as keyof ProfileFormValues | undefined;
            if (path && !fieldErrors[path]) {
              fieldErrors[path] = item.message;
            }
          });
          setErrors(fieldErrors);
        }
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const successMessages: string[] = [];

      // 1. Lưu thông tin cá nhân nếu có thay đổi
      if (hasFormChanges) {
        const result = await updateProfileAction(values);

        if (!result.success) {
          if (result.fieldErrors) {
            setErrors(result.fieldErrors);
          }
          if (result.error) {
            setNotice({ type: "error", text: result.error });
          }
          return;
        }

        const nextSaved: ProfileFormValues = {
          ...values,
          fullName: values.fullName.trim(),
          email: savedValues.email,
          idCard: values.idCard.trim(),
          phone: values.phone.trim(),
          address: values.address.trim(),
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        };

        setSavedValues(nextSaved);
        setValues(nextSaved);
        successMessages.push(result.notice ?? "Đã lưu thông tin cá nhân.");
      }

      // 2. Upload ảnh đại diện lên Cloudinary khi bấm Cập nhật
      if (pendingAvatarFile) {
        const formData = new FormData();
        formData.append("avatar", pendingAvatarFile);

        const avatarResult = await updateAvatarAction(formData);
        if (!avatarResult.success || !avatarResult.avatarUrl) {
          setNotice({
            type: "error",
            text:
              avatarResult.error ??
              "Không thể cập nhật ảnh đại diện. Vui lòng thử lại.",
          });
          return;
        }

        setAvatarUrl(avatarResult.avatarUrl);
        clearPendingAvatar();
        window.dispatchEvent(
          new CustomEvent(AUTH_STATE_CHANGED_EVENT, {
            detail: { avatarUrl: avatarResult.avatarUrl },
          })
        );
        successMessages.push("Đã cập nhật ảnh đại diện thành công.");
        router.refresh();
      }

      setNotice({
        type: "success",
        text: successMessages.join(" "),
      });
    } catch {
      setNotice({
        type: "error",
        text: "Có lỗi xảy ra khi kết nối máy chủ. Vui lòng thử lại.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const menuItems: MenuProps["items"] = [
    {
      key: "info",
      label: "Thông tin cá nhân",
      icon: (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
        </svg>
      ),
    },
    {
      key: "orders",
      label: "Đơn hàng của tôi",
      icon: (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      ),
    },
    {
      key: "sales-history",
      label: "Lịch sử đăng ký bán hàng",
      icon: (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M3 9h18l-1-5H4L3 9Z" />
          <path d="M5 9v10h14V9" />
        </svg>
      ),
    },
    {
      key: "bid-history",
      label: <Link href="/bid-history">Lịch sử đấu giá</Link>,
      icon: (
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="m14 13-7.5 7.5a2 2 0 1 1-3-3L11 10" />
          <path d="m9 7 8 8" />
        </svg>
      ),
    },
  ];

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "info" || key === "orders" || key === "sales-history") {
      handleTabChange(key);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Row gutter={[24, 24]}>
        {/* Sidebar trái */}
        <Col xs={24} lg={6}>
          <Card
            className="rounded-2xl border-slate-200 shadow-sm"
            styles={{ body: { padding: 20 } }}
          >
            <div className="flex items-center gap-3 pb-4">
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSubmitting}
                  title="Đổi ảnh đại diện"
                  className="group relative rounded-full focus:outline-none focus:ring-2 focus:ring-[#006591] focus:ring-offset-2 disabled:cursor-wait"
                >
                  <Avatar
                    size={48}
                    src={displayedAvatarUrl ?? undefined}
                    className="bg-[#e6f3f8] font-bold text-[#006591]"
                  >
                    {(savedValues.fullName || initialData.username)
                      .charAt(0)
                      .toUpperCase()}
                  </Avatar>
                  <span
                    className={`absolute inset-0 flex items-center justify-center rounded-full bg-slate-900/45 text-[10px] font-medium text-white transition-opacity ${
                      isSubmitting
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    {isSubmitting && pendingAvatarFile ? "..." : "Đổi"}
                  </span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>

              <div className="min-w-0">
                <Text strong className="block truncate text-sm text-slate-900">
                  {savedValues.fullName || initialData.username}
                </Text>
                <Text type="secondary" className="block text-xs">
                  Thành viên từ {initialData.memberSince}
                </Text>
                <Space size={8} wrap className="mt-0.5">
                  <Button
                    type="link"
                    size="small"
                    disabled={isSubmitting}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-auto p-0 text-xs font-medium text-[#006591]"
                  >
                    {pendingAvatarFile ? "Chọn ảnh khác" : "Đổi ảnh đại diện"}
                  </Button>
                  {pendingAvatarFile && (
                    <Button
                      type="link"
                      size="small"
                      danger
                      disabled={isSubmitting}
                      onClick={clearPendingAvatar}
                      className="h-auto p-0 text-xs font-medium"
                    >
                      Bỏ chọn
                    </Button>
                  )}
                </Space>
              </div>
            </div>

            <Menu
              mode="inline"
              selectedKeys={[activeTab]}
              items={menuItems}
              onClick={handleMenuClick}
              className="border-e-0"
            />

            <Divider className="my-4" />

            <form action={signOutAction}>
              <Button
                htmlType="submit"
                type="text"
                danger
                block
                className="flex items-center justify-start gap-2.5 px-3.5 font-semibold"
                icon={
                  <svg
                    className="h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="m16 17 5-5-5-5M21 12H9" />
                  </svg>
                }
              >
                Đăng xuất
              </Button>
            </form>
          </Card>
        </Col>

        {/* Nội dung chính */}
        <Col xs={24} lg={18}>
          {activeTab === "orders" ? (
            <OrderHistoryClient items={orderHistory} />
          ) : activeTab === "sales-history" ? (
            <SellingHistoryClient
              items={sellingHistory}
              registerProductHref="/sell"
            />
          ) : (
            <Card
              className="rounded-2xl border-slate-200 shadow-sm"
              styles={{ body: { padding: "24px 32px" } }}
            >
              <div className="pb-1">
                <Title level={4} className="mb-1 text-lg text-slate-900">
                  Thông tin cá nhân
                </Title>
                <Text type="secondary" className="text-sm">
                  Quản lý thông tin hồ sơ và bảo mật tài khoản của bạn
                </Text>
              </div>

              <Divider className="my-5" />

              {notice && (
                <Alert
                  className="mb-5"
                  type={notice.type}
                  showIcon
                  title={notice.text}
                />
              )}

              <Form
                layout="vertical"
                requiredMark={false}
                onFinish={handleSubmit}
              >
                {/* Thông tin cơ bản */}
                <Row gutter={[20, 0]}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Tên đăng nhập"
                      extra="Tên đăng nhập hiển thị trong lịch sử đấu giá nên không thể sửa."
                    >
                      <Input
                        size="large"
                        value={initialData.username}
                        disabled
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Họ tên"
                      validateStatus={errors.fullName ? "error" : undefined}
                      help={errors.fullName}
                    >
                      <Input
                        size="large"
                        value={values.fullName}
                        onChange={(e) =>
                          handleChange("fullName", e.target.value)
                        }
                        placeholder="Nhập họ tên"
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Email"
                      validateStatus={errors.email ? "error" : undefined}
                      help={errors.email}
                    >
                      <Input
                        size="large"
                        type="email"
                        value={values.email}
                        onChange={(e) => handleChange("email", e.target.value)}
                        placeholder="name@domain.com"
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Ngày sinh"
                      validateStatus={errors.dateOfBirth ? "error" : undefined}
                      help={errors.dateOfBirth}
                    >
                      <Input
                        size="large"
                        type="date"
                        value={values.dateOfBirth}
                        onChange={(e) =>
                          handleChange("dateOfBirth", e.target.value)
                        }
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="CMND / CCCD"
                      validateStatus={errors.idCard ? "error" : undefined}
                      help={errors.idCard}
                    >
                      <Input
                        size="large"
                        value={values.idCard}
                        onChange={(e) => handleChange("idCard", e.target.value)}
                        placeholder="Nhập số CMND / CCCD"
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="SĐT"
                      validateStatus={errors.phone ? "error" : undefined}
                      help={errors.phone}
                    >
                      <Input
                        size="large"
                        type="tel"
                        value={values.phone}
                        onChange={(e) => handleChange("phone", e.target.value)}
                        placeholder="Nhập số điện thoại"
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24}>
                    <Form.Item
                      label="Địa chỉ"
                      validateStatus={errors.address ? "error" : undefined}
                      help={errors.address}
                    >
                      <Input
                        size="large"
                        value={values.address}
                        onChange={(e) =>
                          handleChange("address", e.target.value)
                        }
                        placeholder="Nhập địa chỉ"
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Divider className="my-4" />

                {/* Đổi mật khẩu */}
                <Title level={5} className="mb-4 text-base text-slate-900">
                  Đổi mật khẩu
                </Title>

                <Row gutter={[20, 0]}>
                  <Col xs={24} sm={8}>
                    <Form.Item
                      label="Mật khẩu hiện tại"
                      validateStatus={
                        errors.currentPassword ? "error" : undefined
                      }
                      help={errors.currentPassword}
                    >
                      <Input.Password
                        size="large"
                        value={values.currentPassword}
                        onChange={(e) =>
                          handleChange("currentPassword", e.target.value)
                        }
                        placeholder="••••••••"
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} sm={8}>
                    <Form.Item
                      label="Mật khẩu mới"
                      validateStatus={errors.newPassword ? "error" : undefined}
                      help={errors.newPassword}
                    >
                      <Input.Password
                        size="large"
                        value={values.newPassword}
                        onChange={(e) =>
                          handleChange("newPassword", e.target.value)
                        }
                        placeholder="••••••••"
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} sm={8}>
                    <Form.Item
                      label="Xác nhận mật khẩu"
                      validateStatus={
                        errors.confirmPassword ? "error" : undefined
                      }
                      help={errors.confirmPassword}
                    >
                      <Input.Password
                        size="large"
                        value={values.confirmPassword}
                        onChange={(e) =>
                          handleChange("confirmPassword", e.target.value)
                        }
                        placeholder="••••••••"
                      />
                    </Form.Item>
                  </Col>
                </Row>

                {/* Nút hành động */}
                <div className="mt-4 flex items-center justify-end gap-3">
                  <Button
                    size="large"
                    onClick={handleCancel}
                    disabled={isSubmitting}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="primary"
                    htmlType="submit"
                    size="large"
                    loading={isSubmitting}
                    className="bg-[#006591] hover:bg-[#004f73]"
                  >
                    {isSubmitting ? "Đang lưu..." : "Cập nhật"}
                  </Button>
                </div>
              </Form>
            </Card>
          )}
        </Col>
      </Row>

      {/* Modal xác nhận bỏ thay đổi */}
      <Modal
        open={showCancelModal}
        title="Bạn có muốn bỏ các thay đổi?"
        onCancel={() => setShowCancelModal(false)}
        onOk={handleDiscardChanges}
        okText="Bỏ thay đổi"
        cancelText="Tiếp tục chỉnh sửa"
        okButtonProps={{ danger: true }}
        centered
      >
        <Text type="secondary">
          Các thông tin bạn vừa chỉnh sửa chưa được lưu lại.
        </Text>
      </Modal>
    </div>
  );
}