// bertujuan untuk mendaftarkan aplikasi yang tidak memerlukan id database karena merupakan aplikasi pusat

import type { Application } from "@/types/application";

export const CENTRAL_APPLICATIONS: Application[] = [
  {
    id: "central-sikuansing",
    name: "SIKUANSING",
    description:
      "Pusat Administrasi dan Pengelolaan Aplikasi BPS Kabupaten Kuantan Singingi",
    icon: "/images/logo-sikuansing.webp",
    url: "/sikuansing",
    source: "central",
  },
];
