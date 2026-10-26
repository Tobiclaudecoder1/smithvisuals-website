import { redirect } from "next/navigation";

/** Global live content defaults were removed with the Page Document cutover. */
export default function RemovedPropsManagerRedirect() {
  redirect("/admin/seiten");
}
