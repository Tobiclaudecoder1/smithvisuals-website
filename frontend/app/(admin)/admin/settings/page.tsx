import { redirect } from "next/navigation";

// Redirect-only page; the title still covers the transient document Next serves.
export const metadata = { title: "Einstellungen | Admin" };

export default function AdminSettingsPage() {
  redirect("/admin/settings/modules");
}
