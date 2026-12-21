'use client';

import { usePathname } from 'next/navigation';

interface SiteFooterGateProps {
  children: React.ReactNode;
}

export function SiteFooterGate({ children }: SiteFooterGateProps) {
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  return children;
}
