"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, BookOpen, ClipboardList, FileText, FolderKanban, LogOut, Settings2 } from "lucide-react";
import { logoutSicakep } from "@/lib/sicakep/api/auth/logout/route";

type MenuItem = { label: string; href: string };
const icons = [BookOpen, FolderKanban, ClipboardList, FileText, Settings2];

export function SicakepSidebar({
  mode,
  items,
  userLabel,
}: {
  mode: "pegawai" | "admin";
  items: readonly MenuItem[];
  userLabel: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  
  async function logout() {
    try {
      const result = await logoutSicakep();

      if (result.success === false) {
        throw new Error(result.error);
      }

      router.replace(result.redirectTo);
      router.refresh();
    } catch (error) {
      console.error("Logout gagal:", error);
    }
  }


  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col bg-[#173F7A] text-white">
      <div className="border-b border-white/15 px-5 py-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><BarChart3 size={22} /></div>
          <div><p className="font-extrabold tracking-wide">SICAKEP</p><p className="text-[10px] text-blue-100">BPS KUANTAN SINGINGI</p></div>
        </div>
      </div>
      <div className="px-5 py-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200">{mode === "admin" ? "Administrasi" : "Menu Pegawai"}</p>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {items.map((item, index) => {
          const Icon = icons[index % icons.length];
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return <Link key={item.href} href={item.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${active ? "bg-white text-[#173F7A] shadow-sm" : "text-blue-50 hover:bg-white/10"}`}>
            <Icon size={18} /> {item.label}
          </Link>;
        })}
      </nav>
      <div className="border-t border-white/15 p-4">
        <p className="truncate px-2 pb-3 text-xs text-blue-100">{userLabel}</p>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-blue-50 hover:bg-white/10">
          <LogOut size={18} /> Keluar
        </button>
      </div>
    </aside>
  );
}
