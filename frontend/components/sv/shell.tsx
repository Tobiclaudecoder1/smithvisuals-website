import "./styles";
import { Suspense } from "react";
import AdminBarGate from "@/components/site/admin-bar-gate";
import DefaultRouteTracker from "@/components/analytics/default-route-tracker";
import CookieBannerLoader from "@/components/cookies/cookie-banner-loader";
import { getStudio } from "@/lib/site/studio";
import { getChrome } from "./chrome";
import { SvNav } from "./nav";
import { SvFooter } from "./footer";
import GlobalBehaviors from "./behaviors/global";

/**
 * Rahmen der öffentlichen Seite im Design des Kunden-Entwurfs.
 *
 * `nav="top"`: Navigation oben (Unterseiten). `nav="page"`: die Seite setzt
 * <SvNav> selbst — auf der Startseite steht sie im Entwurf nach der Hero-Bühne.
 */
export default async function SvShell({ children, nav = "top" }: { children: React.ReactNode; nav?: "top" | "page" }) {
  const [chrome, studio] = await Promise.all([getChrome(), getStudio()]);
  return (
    <>
      <div className="sv">
        <a className="skip-link" href="#main-content">
          Zum Inhalt springen
        </a>
        {nav === "top" ? <SvNav chrome={chrome} instagramHref={studio.instagramHref} /> : null}
        {children}
        <SvFooter chrome={chrome} studio={studio} />
        <GlobalBehaviors />
      </div>
      <Suspense fallback={null}>
        <AdminBarGate />
      </Suspense>
      <Suspense fallback={null}>
        <DefaultRouteTracker />
      </Suspense>
      <Suspense fallback={null}>
        <CookieBannerLoader />
      </Suspense>
    </>
  );
}
