import { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAdminTemplates } from '@/features/templates/queries';
import { TemplatesManagementClient } from '@/features/templates/components/TemplatesManagementClient';

export const metadata: Metadata = {
  title: 'Quản lý mẫu thông báo & tài liệu | AuctionHub Admin',
  description: 'Quản lý nội dung email, hóa đơn PDF và thông báo tự động.',
};

async function TemplatesContent() {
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

  const templates = await getAdminTemplates();

  return <TemplatesManagementClient initialTemplates={templates} />;
}

export default function AdminTemplatesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[#6e7881]">
          Đang tải danh sách mẫu...
        </div>
      }
    >
      <TemplatesContent />
    </Suspense>
  );
}
