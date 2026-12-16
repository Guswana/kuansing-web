// Kode ini mengasumsikan Laravel menyediakan endpoint /api/auth/me dengan respons yang berisi data.role.
// Kita sesuaikan dengan sistem autentikasi yang sudah kita rancang.

export { requireAdminHub } from "./session";
export {
  getAdminHubSession,
  createAdminHubSession,
  destroyAdminHubSession,
} from "./session";