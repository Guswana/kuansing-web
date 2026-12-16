import type { Application } from "@/types/application";

export const SIKUANSING_APPLICATION_NAME = "sikuansing";

export const SIKUANSING_LOGIN_URL = "/sikuansing/login";

export const SIKUANSING_DASHBOARD_URL = "/sikuansing/dashboard";

export const CENTRAL_APPLICATIONS: Application[] = [
  {
    id: "central-sikuansing",
    name: "SIKUANSING",
    description:
      "Pusat Administrasi dan Pengelolaan Aplikasi BPS Kabupaten Kuantan Singingi",
    icon: "/images/logo-sikuansing.webp",
    url: SIKUANSING_LOGIN_URL,
    source: "central",
  },
];