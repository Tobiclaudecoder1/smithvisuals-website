import { getCookieBannerConfig } from "@/lib/cookies/cookie-store";
import CookieBanner from "./cookie-banner";
import { connection } from "next/server";

export default async function CookieBannerLoader() {
  await connection();
  const config = await getCookieBannerConfig();
  if (!config.enabled) return null;
  return <CookieBanner config={config} />;
}
