import { Suspense } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface-low" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}