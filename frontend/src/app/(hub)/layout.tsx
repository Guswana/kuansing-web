
import { Suspense } from "react";
import { requireAdminHub } from "@/lib/auth/server";

async function HubGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminHub();

  return <>{children}</>;
}

export default function HubLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

// export default function HubLayout({
//   children,
// }: {
//   children: React.ReactNode;
// }) {
//   return (
//     <Suspense
//       fallback={
//         <div className="flex min-h-screen items-center justify-center bg-gray-100">
//           <p className="text-sm text-gray-500">
//             Memeriksa akses pengguna...
//           </p>
//         </div>
//       }
//     >
//       <HubGuard>{children}</HubGuard>
//     </Suspense>
//   );
// }
