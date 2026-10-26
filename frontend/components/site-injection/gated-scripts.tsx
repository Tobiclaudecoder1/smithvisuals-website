"use client";

import Script from "next/script";
import type { ScriptEntry } from "@/lib/site-injection/types";
import { useCategoryConsent } from "@/lib/cookies/consent";

/**
 * Renders one injected script only after its `requiredCookieCategory` was
 * accepted in the cookie banner. Loaded post-consent, so the strategy is always
 * `afterInteractive` — `beforeInteractive` is impossible once the page is live.
 * One component per script keeps the consent hook call static.
 */
function GatedScript({ script }: { script: ScriptEntry }) {
  const consented = useCategoryConsent(script.requiredCookieCategory);
  if (!consented) return null;

  if (script.strategy === "inline") {
    return <script dangerouslySetInnerHTML={{ __html: script.src }} />;
  }

  return <Script src={script.src} strategy="afterInteractive" />;
}

export default function GatedScripts({ scripts }: { scripts: ScriptEntry[] }) {
  return (
    <>
      {scripts.map((s) => (
        <GatedScript key={s.id} script={s} />
      ))}
    </>
  );
}
