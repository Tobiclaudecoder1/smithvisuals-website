import { revalidatePath } from "next/cache";

export function revalidateContactRoutes(requestId?: string) {
  revalidatePath("/kontakt");
  revalidatePath("/admin/contact");
  revalidatePath("/admin/contact/forms");
  revalidatePath("/admin/contact/requests/[id]", "page");

  if (requestId) {
    revalidatePath(`/kontakt?id=${requestId}`);
    revalidatePath(`/admin/contact/requests/${requestId}`);
  }
}
