import { extractUserRole, getCurrentUser } from "@/lib/admin/require-admin";
import AdminBar from "@/components/site/admin-bar";

/**
 * Rendert die Admin-Bar auf öffentlichen Seiten — NUR für eingeloggte Admins.
 * Für alle anderen: null (Client-Bundle der Bar wird dann gar nicht geladen).
 */
export default async function AdminBarGate() {
  let isAdmin = false;
  try {
    const user = await getCurrentUser();
    isAdmin = user !== null && extractUserRole(user) === "admin";
  } catch (error) {
    isAdmin = false; // session lookup failed → fail closed, no bar
    console.error("[admin-bar] session lookup failed", error);
  }

  return isAdmin ? <AdminBar /> : null;
}
