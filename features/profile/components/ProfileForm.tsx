"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as yup from "yup";
import { AUTH_STATE_CHANGED_EVENT } from "@/lib/auth-events";
import {
  signOutAction,
  updateAvatarAction,
  updateProfileAction,
} from "../actions";
import type { SellingHistoryItem } from "../queries";
import {
  profileSchema,
  type ProfileData,
  type ProfileFormValues,
} from "../validation";
import { SellingHistoryClient } from "./SellingHistoryClient";

const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

type ProfileTab = "info" | "sales-history";

export interface ProfileNotice {
  type: "success" | "error";
  text: string;
}

interface ProfileFormProps {
  initialData: ProfileData;
  initialNotice?: ProfileNotice | null;
  sellingHistory: SellingHistoryItem[];
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
      <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17.7 17.7 0 0 1-3.2 4.3" />
      <path d="M6.6 6.6C4 8.3 2 12 2 12s3.5 7 10 7c1.4 0 2.8-.3 4-.9" />
    </svg>
  );
}

export function ProfileForm({
  initialData,
  initialNotice = null,
  sellingHistory,
}: ProfileFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<ProfileTab>("info");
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
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileFormValues, string>>>({});
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });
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
    setActiveTab("info");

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          const fieldErrors: Partial<Record<keyof ProfileFormValues, string>> = {};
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar trái */}
        <aside className="lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 pb-5">
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSubmitting}
                  title="Đổi ảnh đại diện"
                  className="group relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-[#e6f3f8] text-sm font-bold text-[#006591] focus:outline-none focus:ring-2 focus:ring-[#006591] focus:ring-offset-2 disabled:cursor-wait"
                >
                  {displayedAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={displayedAvatarUrl}
                      alt={savedValues.fullName || initialData.username}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (savedValues.fullName || initialData.username).charAt(0).toUpperCase()
                  )}
                  <span
                    className={`absolute inset-0 flex items-center justify-center bg-slate-900/45 text-[10px] font-medium text-white transition-opacity ${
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
                <p className="truncate text-sm font-bold text-slate-900">
                  {savedValues.fullName || initialData.username}
                </p>
                <p className="text-xs text-slate-500">
                  Thành viên từ {initialData.memberSince}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isSubmitting}
                    className="text-xs font-medium text-[#006591] hover:underline disabled:opacity-50"
                  >
                    {pendingAvatarFile ? "Chọn ảnh khác" : "Đổi ảnh đại diện"}
                  </button>
                  {pendingAvatarFile && (
                    <button
                      type="button"
                      onClick={clearPendingAvatar}
                      disabled={isSubmitting}
                      className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                    >
                      Bỏ chọn
                    </button>
                  )}
                </div>
              </div>
            </div>

            <nav className="space-y-1 text-sm">
              <button
                type="button"
                onClick={() => setActiveTab("info")}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                  activeTab === "info"
                    ? "bg-[#eef7fb] font-semibold text-[#006591]"
                    : "font-medium text-slate-700 hover:bg-slate-50"
                }`}
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
                </svg>
                Thông tin cá nhân
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("sales-history")}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                  activeTab === "sales-history"
                    ? "bg-[#eef7fb] font-semibold text-[#006591]"
                    : "font-medium text-slate-700 hover:bg-slate-50"
                }`}
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3 9h18l-1-5H4L3 9Z" />
                  <path d="M5 9v10h14V9" />
                </svg>
                Lịch sử đăng ký bán hàng
              </button>
              <Link
                href="/bid-history"
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="m14 13-7.5 7.5a2 2 0 1 1-3-3L11 10" />
                  <path d="m9 7 8 8" />
                </svg>
                Lịch sử đấu giá
              </Link>
            </nav>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="m16 17 5-5-5-5M21 12H9" />
                  </svg>
                  Đăng xuất
                </button>
              </form>
            </div>
          </div>
        </aside>

        {/* Nội dung chính */}
        <section className="lg:col-span-9">
          {activeTab === "sales-history" ? (
            <SellingHistoryClient
              items={sellingHistory}
              registerProductHref="/sell"
            />
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
            >
              <div className="border-b border-slate-100 pb-5">
                <h1 className="text-lg font-bold text-slate-900">Thông tin cá nhân</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Quản lý thông tin hồ sơ và bảo mật tài khoản của bạn
                </p>
              </div>

              {notice && (
                <div
                  role={notice.type === "error" ? "alert" : "status"}
                  className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
                    notice.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {notice.text}
                </div>
              )}

              {/* Thông tin cơ bản */}
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Tên đăng nhập
                  </label>
                  <input
                    type="text"
                    value={initialData.username}
                    disabled
                    className="h-11 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-sm text-slate-500"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Tên đăng nhập hiển thị trong lịch sử đấu giá nên không thể sửa.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Họ tên
                  </label>
                  <input
                    type="text"
                    value={values.fullName}
                    onChange={(e) => handleChange("fullName", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-[#006591] focus:bg-white focus:outline-none"
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    value={values.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-[#006591] focus:bg-white focus:outline-none"
                  />
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Ngày sinh
                  </label>
                  <input
                    type="date"
                    value={values.dateOfBirth}
                    onChange={(e) => handleChange("dateOfBirth", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-[#006591] focus:bg-white focus:outline-none"
                  />
                  {errors.dateOfBirth && <p className="mt-1 text-xs text-red-600">{errors.dateOfBirth}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    CMND / CCCD
                  </label>
                  <input
                    type="text"
                    value={values.idCard}
                    onChange={(e) => handleChange("idCard", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-[#006591] focus:bg-white focus:outline-none"
                  />
                  {errors.idCard && <p className="mt-1 text-xs text-red-600">{errors.idCard}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    SĐT
                  </label>
                  <input
                    type="tel"
                    value={values.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-[#006591] focus:bg-white focus:outline-none"
                  />
                  {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Địa chỉ
                  </label>
                  <input
                    type="text"
                    value={values.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-[#006591] focus:bg-white focus:outline-none"
                  />
                  {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
                </div>
              </div>

              {/* Đổi mật khẩu */}
              <div className="mt-8 border-t border-slate-100 pt-6">
                <h2 className="text-base font-bold text-slate-900">Đổi mật khẩu</h2>
                <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Mật khẩu hiện tại
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.current ? "text" : "password"}
                        value={values.currentPassword}
                        onChange={(e) => handleChange("currentPassword", e.target.value)}
                        placeholder="••••••••"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-10 text-sm text-slate-900 focus:border-[#006591] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => ({ ...p, current: !p.current }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label="Ẩn/hiện mật khẩu hiện tại"
                      >
                        <EyeIcon open={showPassword.current} />
                      </button>
                    </div>
                    {errors.currentPassword && (
                      <p className="mt-1 text-xs text-red-600">{errors.currentPassword}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Mật khẩu mới
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.new ? "text" : "password"}
                        value={values.newPassword}
                        onChange={(e) => handleChange("newPassword", e.target.value)}
                        placeholder="••••••••"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-10 text-sm text-slate-900 focus:border-[#006591] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => ({ ...p, new: !p.new }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label="Ẩn/hiện mật khẩu mới"
                      >
                        <EyeIcon open={showPassword.new} />
                      </button>
                    </div>
                    {errors.newPassword && (
                      <p className="mt-1 text-xs text-red-600">{errors.newPassword}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Xác nhận mật khẩu
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.confirm ? "text" : "password"}
                        value={values.confirmPassword}
                        onChange={(e) => handleChange("confirmPassword", e.target.value)}
                        placeholder="••••••••"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-10 text-sm text-slate-900 focus:border-[#006591] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => ({ ...p, confirm: !p.confirm }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label="Ẩn/hiện xác nhận mật khẩu"
                      >
                        <EyeIcon open={showPassword.confirm} />
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Nút hành động */}
              <div className="mt-8 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isSubmitting}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 rounded-xl bg-[#006591] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#004f73] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Đang lưu..." : "Cập nhật"}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Modal xác nhận bỏ thay đổi */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Bạn có muốn bỏ các thay đổi?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Các thông tin bạn vừa chỉnh sửa chưa được lưu lại.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Tiếp tục chỉnh sửa
              </button>
              <button
                type="button"
                onClick={handleDiscardChanges}
                className="h-10 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
              >
                Bỏ thay đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}