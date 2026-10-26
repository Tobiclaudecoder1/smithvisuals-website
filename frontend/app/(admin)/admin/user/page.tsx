import { redirect } from "next/navigation";

// Redirect-only page; the title still covers the transient document Next serves.
export const metadata = { title: "Benutzer | Admin" };

export default function AdminUserAliasPage() {
  redirect("/admin/users");
}
