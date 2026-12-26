import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";

const inter = Inter({ subsets: ["latin", "vietnamese"] });

export const metadata: Metadata = {
  title: "Smollan MOFT - Hệ Thống Vận Hành Merchandising & Theo Dõi KPI Bán Lẻ",
  description: "Nền tảng quản lý vận hành thị trường, tối ưu hóa ToVisit, đánh giá KPI Planogram & Fair Share cho nhãn hàng Heineken Vietnam.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={inter.className}>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
