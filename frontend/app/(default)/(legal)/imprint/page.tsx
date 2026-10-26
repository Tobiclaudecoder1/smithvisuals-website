import LegalPageView from "@/components/legal/legal-page-view";
import { getLegalPage } from "@/lib/legal/repository";

export default async function ImprintPage() {
  const page = await getLegalPage("impressum");
  return <LegalPageView page={page} lang="en" />;
}
