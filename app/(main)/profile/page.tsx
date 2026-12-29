import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ProfileForm,
  type ProfileNotice,
} from "@/features/profile/components/ProfileForm";
import { getMyOrders, getMySellingHistory } from "@/features/profile/queries";
import type { ProfileData } from "@/features/profile/validation";

type SearchParams = Promise<{
  [key: string]: string | string[] | undefined;
}>;

function getFirstParam(
  value: string | string[] | undefined
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function buildInitialNotice(
  errorParam?: string,
  noticeParam?: string
): ProfileNotice | null {
  if (errorParam === "email_confirm_failed") {
    return {
      type: "error",
      text: "Liên kết xác nhận email không hợp lệ hoặc đã hết hạn. Vui lòng thử đổi email lại.",
    };
  }

  if (errorParam) {
    return {
      type: "error",
      text: "Không thể hoàn tất xác nhận email. Vui lòng thử lại.",
    };
  }

  if (noticeParam) {
    const lower = noticeParam.toLowerCase();
    if (lower.includes("other email") || lower.includes("confirm")) {
      return {
        type: "success",
        text: "Đã xác nhận bước 1. Vui lòng kiểm tra hộp thư của địa chỉ email còn lại và bấm link xác nhận để hoàn tất.",
      };
    }

    return {
      type: "success",
      text: "Đã ghi nhận yêu cầu xác nhận email. Vui lòng kiểm tra hộp thư để hoàn tất.",
    };
  }

  return null;
}

async function ProfileContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();

  const resolvedParams = await searchParams;
  const initialNotice = buildInitialNotice(
    getFirstParam(resolvedParams.error),
    getFirstParam(resolvedParams.notice)
  );
  const tabParam = getFirstParam(resolvedParams.tab);
  const initialTab =
    tabParam === "orders"
      ? "orders"
      : tabParam === "sales-history"
        ? "sales-history"
        : "info";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, orderHistory, sellingHistory] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "username, full_name, date_of_birth, national_id, phone, address, avatar_url, created_at"
      )
      .eq("id", user.id)
      .maybeSingle(),
    getMyOrders(),
    getMySellingHistory(),
  ]);

  const createdYear = profile?.created_at ?? user.created_at;
  const memberSince = createdYear
    ? String(new Date(createdYear).getFullYear())
    : String(new Date().getFullYear());

  const initialData: ProfileData = {
    username: profile?.username ?? user.email?.split("@")[0] ?? "user",
    fullName: profile?.full_name ?? "",
    email: user.email ?? "",
    dateOfBirth: profile?.date_of_birth ?? "",
    idCard: profile?.national_id ?? "",
    phone: profile?.phone ?? "",
    address: profile?.address ?? "",
    avatarUrl: profile?.avatar_url ?? undefined,
    memberSince,
  };

  return (
    <ProfileForm
      key={initialTab}
      initialData={initialData}
      initialNotice={initialNotice}
      orderHistory={orderHistory}
      sellingHistory={sellingHistory}
      initialTab={initialTab}
    />
  );
}

export default function ProfilePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="flex-1 bg-[#f9f9f9]">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl px-4 py-12 text-center text-sm text-slate-500 sm:px-6 lg:px-8">
            Đang tải thông tin cá nhân...
          </div>
        }
      >
        <ProfileContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}