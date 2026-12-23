import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AuctionDetailClient } from "@/features/auctions/components/AuctionDetailClient";
import { getAuctionProductById } from "@/features/auctions/queries";
import { createClient } from "@/lib/supabase/server";

interface AuctionDetailPageProps {
  params: Promise<{ id: string }>;
}

function checkIsAccountLocked(
  isLockedFlag: boolean | null,
  lockedUntil: string | null
): boolean {
  if (!isLockedFlag) return false;
  if (!lockedUntil) return true;
  return new Date(lockedUntil).getTime() > Date.now();
}

async function AuctionDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, supabase] = await Promise.all([
    getAuctionProductById(id),
    createClient(),
  ]);

  if (!product) {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let currentUserId: string | null = null;
  let isLocked = false;
  let dateOfBirth: string | null = null;

  if (user) {
    currentUserId = user.id;

    const { data: profile } = await supabase
      .from("profiles")
      .select("is_locked, locked_until, date_of_birth")
      .eq("id", user.id)
      .maybeSingle();

    if (profile) {
      const lockedUntilMs = profile.locked_until
        ? new Date(profile.locked_until).getTime()
        : null;
      isLocked = checkIsAccountLocked(profile.is_locked, profile.locked_until);
  dateOfBirth = profile.date_of_birth ?? null;
    }
  }

  return (
    <AuctionDetailClient
      product={product}
      currentUserId={currentUserId}
      isLocked={isLocked}
      dateOfBirth={dateOfBirth}
    />
  );
}

export default function AuctionDetailPage({ params }: AuctionDetailPageProps) {
  return (
    <main className="flex-1 bg-[#f9f9f9]">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl px-4 py-12 text-center text-sm text-slate-500 sm:px-6 lg:px-8">
            Đang tải chi tiết sản phẩm...
          </div>
        }
      >
        <AuctionDetailContent params={params} />
      </Suspense>
    </main>
  );
}