import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Portal Aplikasi BPS Kabupaten Kuantan Singingi — SIKUANSING",
  description:
    "Pusat Integrasi dan Akses Aplikasi Internal BPS Kabupaten Kuantan Singingi (SIKUANSING & SIJALUR).",
  icons: {
    icon: "/images/logo-sikuansing.jpg",
    apple: "/images/logo-sikuansing.jpg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}