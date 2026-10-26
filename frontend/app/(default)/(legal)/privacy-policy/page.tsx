import LegalPageView from "@/components/legal/legal-page-view";
import { getLegalPage } from "@/lib/legal/repository";

export default async function PrivacyPolicyPage() {
  const page = await getLegalPage("datenschutz");
  return <LegalPageView page={page} lang="en" />;
}
