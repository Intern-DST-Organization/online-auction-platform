"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as yup from "yup";
import { createClient } from "@/lib/supabase/server";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { sendPasswordChangedNoticeEmail } from "@/features/auth/email";
import { profileSchema, type ProfileFormValues } from "./validation";

const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

export interface UpdateProfileResult {
  success: boolean;
  error?: string;
  fieldErrors?: Partial<Record<keyof ProfileFormValues, string>>;
  notice?: string;
}

export interface UpdateAvatarResult {
  success: boolean;
  avatarUrl?: string;
  error?: string;
}

export interface CancelSellingRegistrationResult {
  success: boolean;
  message?: string;
  error?: string;
}

export async function updateProfileAction(
  values: ProfileFormValues
): Promise<UpdateProfileResult> {
  // 1. Validate lại phía server bằng Yup schema sẵn có
  try {
    await profileSchema.validate(values, { abortEarly: false });
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Partial<Record<keyof ProfileFormValues, string>> = {};
      err.inner.forEach((item) => {
        const path = item.path as keyof ProfileFormValues | undefined;
        if (path && !fieldErrors[path]) {
          fieldErrors[path] = item.message;
        }
      });
      return { success: false, fieldErrors };
    }
    return { success: false, error: "Dữ liệu không hợp lệ." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user || !user.email) {
    return {
      success: false,
      error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
    };
  }

  const wantsPasswordChange = Boolean(
    values.newPassword && values.newPassword.length > 0
  );

  // 2. Nếu đổi mật khẩu -> xác minh mật khẩu hiện tại trước khi ghi DB
  if (wantsPasswordChange) {
    if (!values.currentPassword) {
      return {
        success: false,
        fieldErrors: {
          currentPassword: "Vui lòng nhập mật khẩu hiện tại.",
        },
      };
    }

    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: values.currentPassword,
    });

    if (verifyError) {
      return {
        success: false,
        fieldErrors: {
          currentPassword: "Mật khẩu hiện tại không đúng.",
        },
      };
    }
  }

  // 3. Cập nhật thông tin cá nhân (tuyệt đối không cập nhật username)
  const { data: updatedRows, error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: values.fullName.trim(),
      date_of_birth: values.dateOfBirth || null,
      national_id: values.idCard.trim() || null,
      phone: values.phone.trim() || null,
      address: values.address.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id)
    .select("id");

  if (profileError) {
    console.error("Lỗi cập nhật profiles:", profileError.message);
    return {
      success: false,
      error: "Không thể lưu thông tin cá nhân. Vui lòng thử lại.",
    };
  }

  if (!updatedRows || updatedRows.length === 0) {
    console.error(
      "Không có dòng profiles nào được cập nhật cho user:",
      user.id
    );
    return {
      success: false,
      error:
        "Không thể lưu thông tin cá nhân. Vui lòng thử lại hoặc liên hệ hỗ trợ.",
    };
  }

  revalidatePath("/profile");

  // 4. Đổi email qua Supabase Auth (chạy trước khi đổi mật khẩu để tránh lệch trạng thái nếu lỗi)
  const newEmail = values.email.trim().toLowerCase();
  const currentEmail = user.email.trim().toLowerCase();
  const emailChanged = newEmail !== currentEmail;
  let emailUpdateRequested = false;

  if (emailChanged) {
    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
    ).replace(/\/+$/, "");

    const { error: updateEmailError } = await supabase.auth.updateUser(
      { email: newEmail },
      { emailRedirectTo: `${siteUrl}/auth/callback?next=/profile` }
    );

    if (updateEmailError) {
      console.error("Lỗi yêu cầu đổi email:", updateEmailError.message);
      const msg = updateEmailError.message.toLowerCase();

      let emailError = "Không thể gửi email xác nhận. Vui lòng thử lại sau.";
      if (msg.includes("already")) {
        emailError = "Email này đã được sử dụng bởi tài khoản khác.";
      } else if (
        msg.includes("rate limit") ||
        msg.includes("security purposes")
      ) {
        emailError =
          "Bạn thao tác quá nhanh hoặc hệ thống đang tạm giới hạn gửi email. Vui lòng thử lại sau.";
      } else if (msg.includes("invalid")) {
        emailError = "Địa chỉ email không hợp lệ.";
      }

      return {
        success: false,
        error: wantsPasswordChange
          ? "Chưa gửi được email xác nhận và chưa cập nhật mật khẩu. Vui lòng kiểm tra lỗi ở ô Email."
          : undefined,
        fieldErrors: {
          email: emailError,
        },
      };
    }

    emailUpdateRequested = true;
  }

  // 5. Cập nhật mật khẩu mới
  let passwordChanged = false;
  if (wantsPasswordChange) {
    const { error: updatePasswordError } = await supabase.auth.updateUser({
      password: values.newPassword,
    });

    if (updatePasswordError) {
      console.error("Lỗi đổi mật khẩu:", updatePasswordError.message);
      return {
        success: false,
        error: emailUpdateRequested
          ? `Đã gửi email xác nhận tới ${newEmail}, nhưng chưa thể cập nhật mật khẩu mới. Vui lòng thử lại.`
          : "Không thể cập nhật mật khẩu mới. Vui lòng thử lại.",
      };
    }

    passwordChanged = true;
    await sendPasswordChangedNoticeEmail({
      email: user.email,
      fullName: values.fullName,
    }).catch((mailErr) => {
      console.error("[profile] sendPasswordChangedNoticeEmail error:", mailErr);
    });
  }

  const messages: string[] = ["Đã lưu thông tin cá nhân."];
  if (passwordChanged) {
    messages.push("Mật khẩu đã được cập nhật.");
  }
  if (emailUpdateRequested) {
    messages.push(
      `Đã gửi email xác nhận tới ${newEmail}. Vui lòng kiểm tra hộp thư để hoàn tất đổi email (email hiện tại vẫn giữ nguyên cho đến khi xác nhận).`
    );
  }

  return {
    success: true,
    notice: messages.join(" "),
  };
}

export async function updateAvatarAction(
  formData: FormData
): Promise<UpdateAvatarResult> {
  const file = formData.get("avatar");

  if (!(file instanceof File) || file.size === 0) {
    return {
      success: false,
      error: "Vui lòng chọn một tệp ảnh.",
    };
  }

  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return {
      success: false,
      error: "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP.",
    };
  }

  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    return {
      success: false,
      error: "Kích thước ảnh tối đa là 2MB.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      success: false,
      error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
    };
  }

  try {
    const { secure_url } = await uploadImageToCloudinary(
      file,
      "online-auction/avatars",
      user.id
    );

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        avatar_url: secure_url,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (updateError) {
      console.error("Lỗi cập nhật avatar_url:", updateError.message);
      return {
        success: false,
        error: "Không thể lưu ảnh đại diện vào hồ sơ. Vui lòng thử lại.",
      };
    }

    revalidatePath("/profile");
    revalidatePath("/", "layout");
    return {
      success: true,
      avatarUrl: secure_url,
    };
  } catch (err) {
    console.error("Lỗi tải ảnh lên Cloudinary:", err);
    return {
      success: false,
      error: "Tải ảnh lên Cloudinary thất bại. Vui lòng thử lại.",
    };
  }
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function cancelSellingRegistrationAction(
  productId: string,
  reason?: string
): Promise<CancelSellingRegistrationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Phiên đăng nhập đã hết hạn." };
  }

  const trimmedReason = reason?.trim();
  const nowIso = new Date().toISOString();

  const { data: updatedRows, error } = await supabase
    .from("products")
    .update({
      deleted_at: nowIso,
      delete_reason: trimmedReason
        ? `Người bán tự hủy đăng ký: ${trimmedReason}`
        : "Người bán tự hủy đăng ký",
      updated_at: nowIso,
    })
    .eq("id", productId)
    .eq("seller_id", user.id)
    .in("approval_status", ["pending", "pending_review"])
    .is("deleted_at", null)
    .select("id");

  if (error) {
    return {
      success: false,
      error: `Không thể hủy đăng ký: ${error.message}`,
    };
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      success: false,
      error:
        "Không thể hủy sản phẩm (có thể sản phẩm đã được duyệt, đã bị hủy trước đó hoặc không thuộc quyền sở hữu của bạn).",
    };
  }

  revalidatePath("/profile");
  return { success: true, message: "Đã hủy đăng ký bán sản phẩm." };
}