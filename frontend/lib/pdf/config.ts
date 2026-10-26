import { getSetting, setSetting } from "@/lib/settings/settings-store";
import { SITE_NAME } from "@/lib/brand-config";

export type PdfBrandConfig = {
  logoUrl: string;
  brandName: string;
  brandSubtitle: string;
  accentColor: string;
};

const DEFAULT_CONFIG: PdfBrandConfig = {
  logoUrl: "",
  brandName: SITE_NAME,
  brandSubtitle: "",
  accentColor: "#2563eb",
};

export async function getPdfBrandConfig(): Promise<PdfBrandConfig> {
  try {
    const value = await getSetting<Partial<PdfBrandConfig>>("pdf_brand");
    if (value) return { ...DEFAULT_CONFIG, ...value };
  } catch {
    // fallback
  }
  return DEFAULT_CONFIG;
}

export async function savePdfBrandConfig(
  config: PdfBrandConfig,
): Promise<{ error: string | null }> {
  return setSetting("pdf_brand", config);
}
