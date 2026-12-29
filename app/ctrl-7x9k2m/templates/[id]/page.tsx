import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAdminTemplateById } from '@/features/templates/queries';
import { TemplateEditorClient } from '@/features/templates/components/TemplateEditorClient';

export const metadata: Metadata = {
  title: 'Chỉnh sửa mẫu thông báo & tài liệu | AuctionHub Admin',
  description: 'Cấu hình nội dung và xem trước trực quan mẫu Email / Hóa đơn PDF.',
};

interface TemplateDetailPageProps {
  params: Promise<{ id: string }>;
}

async function TemplateDetailContent({ params }: TemplateDetailPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single<{ role: string }>();

  if (profile?.role !== 'admin') {
    redirect('/login');
  }

  const template = await getAdminTemplateById(id);

  if (!template) {
    return (
      <div className="mx-auto my-12 max-w-lg rounded-2xl border border-[#bec8d2]/70 bg-white p-8 text-center">
        <h1 className="text-lg font-bold text-[#1a1c1c]">
          Không tìm thấy mẫu thông báo
        </h1>
        <p className="mt-2 text-sm text-[#3e4850]">
          Mẫu bạn đang tìm không tồn tại hoặc đã bị xóa.
        </p>
        <Link
          href="/ctrl-7x9k2m/templates"
          className="mt-5 inline-block rounded-xl bg-[#006591] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004c6e]"
        >
          ← Quay lại danh sách mẫu
        </Link>
      </div>
    );
  }

  return <TemplateEditorClient template={template} />;
}

export default function AdminTemplateDetailPage(props: TemplateDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[#6e7881]">
          Đang tải trình chỉnh sửa mẫu...
        </div>
      }
    >
      <TemplateDetailContent params={props.params} />
    </Suspense>
  );
}
