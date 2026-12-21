import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AdminInbox } from '@/features/chat/components/AdminInbox';

// Admin authorization depends on the request cookie and cannot be prerendered.
export const instant = false;

export default async function AdminSupportPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/admin/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle<{ role: string }>();

  if (profile?.role !== 'admin') redirect('/admin/login');

  return <AdminInbox />;
}
