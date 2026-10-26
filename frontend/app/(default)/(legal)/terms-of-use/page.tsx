import LegalPageView from "@/components/legal/legal-page-view";
import { getLegalPage } from "@/lib/legal/repository";

export default async function TermsOfUsePage() {
  const page = await getLegalPage("nutzungsbedingungen");
  return <LegalPageView page={page} lang="en" />;
}
