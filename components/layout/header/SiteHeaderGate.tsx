'use client';

import { usePathname } from 'next/navigation';

interface SiteHeaderGateProps {
  children: React.ReactNode;
}

export function SiteHeaderGate({ children }: SiteHeaderGateProps) {
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  return children;
}
