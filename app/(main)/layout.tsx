import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/footer/SiteFooter";
import { SiteFooterGate } from "@/components/layout/footer/SiteFooterGate";
import { SiteHeader } from "@/components/layout/header/SiteHeader";
import { SiteHeaderGate } from "@/components/layout/header/SiteHeaderGate";
import { SupportChatWidget } from "@/features/chat/components/SupportChatWidget";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={<div className="h-25 bg-white" />}>
        <SiteHeaderGate>
          <SiteHeader />
        </SiteHeaderGate>
      </Suspense>
      {children}
      <SupportChatWidget />
      <Suspense fallback={null}>
        <SiteFooterGate>
          <SiteFooter />
        </SiteFooterGate>
      </Suspense>
    </>
  );
}