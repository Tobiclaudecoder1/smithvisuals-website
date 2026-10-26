import LegalPageView from "@/components/legal/legal-page-view";
import { getLegalPage } from "@/lib/legal/repository";

export default async function TermsAndConditionsPage() {
  const page = await getLegalPage("agb");
  return <LegalPageView page={page} lang="en" />;
}
