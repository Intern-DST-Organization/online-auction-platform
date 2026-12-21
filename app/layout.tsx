import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import { AppProviders } from "@/components/layout/AppProviders";
import { SiteFooter } from "@/components/layout/footer/SiteFooter";
import { SiteFooterGate } from "@/components/layout/footer/SiteFooterGate";
import { SiteHeader } from "@/components/layout/header/SiteHeader";
import { SiteHeaderGate } from "@/components/layout/header/SiteHeaderGate";
import { SupportChatWidget } from "@/features/chat/components/SupportChatWidget";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "AuctionHub — Nền tảng đấu giá trực tuyến",
  description:
    "Nền tảng đấu giá trực tuyến C2C minh bạch, bảo vệ người mua 100%.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <AppProviders>
          <Suspense fallback={<div className="h-[100px] bg-white" />}>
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
        </AppProviders>
      </body>
    </html>
  );
}
