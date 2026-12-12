import { getChatKnowledge, isChatAiEnabled } from "@/lib/site/chat-knowledge";
import ChatWidget from "./chat/chat-widget";

/**
 * Chat-Assistent der öffentlichen Seite (Server-Komponente).
 *
 * Lädt die Schnellantworten aus den Seiteninhalten und entscheidet serverseitig,
 * ob die KI-Ebene aktiv ist (ANTHROPIC_API_KEY gesetzt) — so gibt es kein
 * Aufblitzen eines Freitextfelds, das dann wieder verschwindet.
 *
 * Einbinden in site-shell.tsx:
 *   <Suspense fallback={null}><ChatAssistant /></Suspense>
 */
export default async function ChatAssistant() {
  const knowledge = await getChatKnowledge();
  return <ChatWidget topics={knowledge.topics} contact={knowledge.contact} aiEnabled={isChatAiEnabled()} />;
}
