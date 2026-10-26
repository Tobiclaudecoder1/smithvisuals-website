import { redirect } from "next/navigation";

/** The page list lives at /admin/seiten; there is no second editorial entry. */
export default function PageBuilderIndexRedirect() {
  redirect("/admin/seiten");
}
