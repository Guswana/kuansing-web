import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "SIC A KEP | BPS Kabupaten Kuantan Singingi",
  description: "Sistem Informasi Capaian Kinerja Pegawai",
};

export default function SicakepRootLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
