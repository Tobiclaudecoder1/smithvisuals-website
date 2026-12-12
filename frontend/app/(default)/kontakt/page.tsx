import type { Metadata } from "next";
import { getStudio } from "@/lib/site/studio";
import { getKontaktSection } from "@/lib/site/kontakt-section";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { KontaktSection } from "@/components/sv/home/kontakt";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/kontakt");
  return buildMetadata(seo, {
    route: "/kontakt",
    keywords: ["Videoproduktion anfragen", "Erstgespräch Video", "Videograf Köln Kontakt"],
    fallback: {
      title: "Kontakt: kostenfreies Erstgespräch",
      description: "Erzählen Sie kurz, was Sie vorhaben. Antwort innerhalb von 24 Stunden, per E-Mail, Telefon oder WhatsApp.",
    },
  });
}

export default async function KontaktPage() {
  const [studio, kontakt] = await Promise.all([getStudio(), getKontaktSection()]);
  return (
    <main id="main-content">
      <KontaktSection c={kontakt} studio={studio} as="h1" />
    </main>
  );
}
