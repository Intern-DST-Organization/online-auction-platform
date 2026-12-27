import { Suspense } from 'react';
import type { Metadata } from 'next';
import { GuideContentClient } from '@/features/guide/components/GuideContentClient';

export const metadata: Metadata = {
  title: 'Hướng dẫn & Quy định Đấu giá | AuctionHub',
  description:
    'Quy định chung, quy trình 4 bước tham gia đấu giá và câu hỏi thường gặp trên AuctionHub.',
};

export default function GuidePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f9f9f9]" />}>
      <GuideContentClient />
    </Suspense>
  );
}
