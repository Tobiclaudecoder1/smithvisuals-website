"use server";

// Authorization: every action here goes through aiGenerate(), which calls
// requireAdminApiAuth() and fails closed. Do not add an export that bypasses it.
import { aiGenerate } from "@/lib/ai/ai-helper";
import { SITE_NAME } from "@/lib/brand-config";

const SITE_CONTEXT = `die Website von ${SITE_NAME}`;

const SEO_SYSTEM = `Du bist ein SEO-Experte für ${SITE_CONTEXT}.
Du schreibst SEO-optimierte deutsche Texte. Antworte NUR mit dem gewünschten Text, ohne Anführungszeichen oder Erklärungen.
Verwende natürliche, suchmaschinenoptimierte Sprache. Baue relevante Keywords ein. Erfinde keine Fakten oder Zitate.`;

const BLOG_SYSTEM = `Du bist ein Content-Writer für ${SITE_CONTEXT}.
Du schreibst hochwertige deutsche Texte für Beiträge. Antworte NUR mit dem gewünschten Text, ohne Anführungszeichen oder Erklärungen.
Schreibe ansprechend, informativ und SEO-freundlich. Erfinde keine Fakten oder Zitate.`;

const PROPS_SYSTEM = `Du bist ein Texter für ${SITE_CONTEXT}.
Du schreibst prägnante, professionelle deutsche Texte für Website-Inhalte. Antworte NUR mit dem gewünschten Text. Erfinde keine Fakten oder Zitate.`;

export async function generateSeoTitle(
  route: string,
  pageLabel: string,
): Promise<{ text: string; error: string | null }> {
  return aiGenerate({
    system: SEO_SYSTEM,
    prompt: `Erstelle einen SEO Meta Title (max 60 Zeichen) für die Seite "${pageLabel}" (Route: ${route}) der Website. Format: "Keyword · ${SITE_NAME}"`,
    maxTokens: 100,
  });
}

export async function generateSeoDescription(
  route: string,
  pageLabel: string,
  existingTitle?: string,
): Promise<{ text: string; error: string | null }> {
  return aiGenerate({
    system: SEO_SYSTEM,
    prompt: `Erstelle eine SEO Meta Description (max 155 Zeichen) für die Seite "${pageLabel}" (Route: ${route}).${existingTitle ? ` Der Title ist: "${existingTitle}".` : ""} Schreibe einen Satz der zum Klicken einlädt.`,
    maxTokens: 200,
  });
}

export async function generateBlogExcerpt(
  title: string,
  content: string,
): Promise<{ text: string; error: string | null }> {
  const contentPreview = content.slice(0, 1000);
  return aiGenerate({
    system: BLOG_SYSTEM,
    prompt: `Erstelle einen kurzen Teaser/Excerpt (max 200 Zeichen) für den Blogbeitrag "${title}". Inhalt-Vorschau:\n${contentPreview}`,
    maxTokens: 150,
  });
}

export async function generateBlogMetaTitle(
  title: string,
): Promise<{ text: string; error: string | null }> {
  return aiGenerate({
    system: SEO_SYSTEM,
    prompt: `Erstelle einen SEO Meta Title (max 60 Zeichen) für den Beitrag "${title}". Format: "Keyword · ${SITE_NAME}"`,
    maxTokens: 100,
  });
}

export async function generateBlogMetaDescription(
  title: string,
  content: string,
): Promise<{ text: string; error: string | null }> {
  const contentPreview = content.slice(0, 500);
  return aiGenerate({
    system: SEO_SYSTEM,
    prompt: `Erstelle eine SEO Meta Description (max 155 Zeichen) für den Blogbeitrag "${title}". Inhalt:\n${contentPreview}`,
    maxTokens: 200,
  });
}

export async function generatePropsText(
  fieldLabel: string,
  context: string,
): Promise<{ text: string; error: string | null }> {
  return aiGenerate({
    system: PROPS_SYSTEM,
    prompt: `Schreibe einen Text für das Feld "${fieldLabel}" im Kontext: ${context}. Schreibe professionell und passend für eine Fitness-Coaching-Website.`,
    maxTokens: 300,
  });
}

export async function generateBlogContent(
  title: string,
  existingContent: string,
): Promise<{ text: string; error: string | null }> {
  return aiGenerate({
    system: BLOG_SYSTEM,
    prompt: existingContent.length > 50
      ? `Setze den folgenden Blogbeitrag "${title}" fort. Bisheriger Inhalt:\n${existingContent.slice(-500)}\n\nSchreibe den nächsten Absatz in Markdown.`
      : `Schreibe einen Einleitungsabsatz für den Blogbeitrag "${title}" in Markdown. Schreibe informativ und ansprechend.`,
    maxTokens: 500,
  });
}
