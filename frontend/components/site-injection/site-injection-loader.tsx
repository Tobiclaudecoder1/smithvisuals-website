import { getSiteInjectionConfig } from "@/lib/site-injection/injection-store";
import type { ScriptEntry } from "@/lib/site-injection/types";
import { connection } from "next/server";
import Script from "next/script";
import GatedScripts from "./gated-scripts";

/**
 * A script is only consent-free when it declares no category (or the required
 * one). Everything else must wait for the cookie banner — this is what makes
 * `requiredCookieCategory` actually binding.
 */
function needsConsent(script: ScriptEntry) {
  const category = script.requiredCookieCategory?.trim();
  return Boolean(category) && category !== "essential";
}

function mapPositionToStrategy(
  position: ScriptEntry["position"],
): "beforeInteractive" | "afterInteractive" | "lazyOnload" {
  switch (position) {
    case "head":
      return "beforeInteractive";
    case "body-start":
      return "afterInteractive";
    case "body-end":
      return "lazyOnload";
  }
}

function renderScript(script: ScriptEntry) {
  if (script.strategy === "inline") {
    return (
      <script
        key={script.id}
        dangerouslySetInnerHTML={{ __html: script.src }}
      />
    );
  }

  return (
    <Script
      key={script.id}
      src={script.src}
      strategy={mapPositionToStrategy(script.position)}
      {...(script.strategy === "async" && { async: true })}
      {...(script.strategy === "defer" && { defer: true })}
    />
  );
}

export async function SiteInjectionHead() {
  if (process.env.NODE_ENV === "development") return null;

  await connection();
  const config = await getSiteInjectionConfig();

  const headScripts = config.scripts.filter(
    (s) => s.enabled && s.position === "head",
  );

  return (
    <>
      {config.customCss && (
        <style dangerouslySetInnerHTML={{ __html: config.customCss }} />
      )}
      {headScripts.filter((s) => !needsConsent(s)).map(renderScript)}
      <GatedScripts scripts={headScripts.filter(needsConsent)} />
    </>
  );
}

export async function SiteInjectionBody() {
  if (process.env.NODE_ENV === "development") return null;

  await connection();
  const config = await getSiteInjectionConfig();

  const bodyScripts = config.scripts.filter(
    (s) => s.enabled && (s.position === "body-start" || s.position === "body-end"),
  );

  return (
    <>
      {bodyScripts.filter((s) => !needsConsent(s)).map(renderScript)}
      <GatedScripts scripts={bodyScripts.filter(needsConsent)} />
    </>
  );
}
