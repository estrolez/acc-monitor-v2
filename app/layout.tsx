import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Acc Arbitrage Pro",
  description: "Мониторинг арбитражных связок по аккаунтам Instagram, TikTok и Email",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
