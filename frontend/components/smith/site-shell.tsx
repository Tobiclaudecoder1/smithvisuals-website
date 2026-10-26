import { Suspense } from "react";
import AdminBarGate from "@/components/site/admin-bar-gate";
import DefaultRouteTracker from "@/components/analytics/default-route-tracker";
import CookieBannerLoader from "@/components/cookies/cookie-banner-loader";
import { getNavItems, type NavItem } from "@/lib/nav/nav-store";
import { getStudio } from "@/lib/site/studio";
import { SMITH_FONT_VARIABLES } from "@/lib/site/fonts";
import SmithHeader, { type SmithNavLink } from "./site-header";
import SmithFooter from "./site-footer";
import SmoothScroll from "./motion/smooth-scroll";
import ChatAssistant from "./chat-assistant";

const toLinks = (items: NavItem[]): SmithNavLink[] =>
  items.filter((i) => i.href).map((i) => ({ href: i.href as string, label: i.label }));

// Rechtliches steht im Footer-Menü des Admins; alles andere dort ist doppelt zur
// Hauptnavigation und wird hier nicht noch einmal gezeigt.
const LEGAL_PATHS = new Set(["/impressum", "/datenschutz", "/agb", "/nutzungsbedingungen"]);

/**
 * Rahmen der öffentlichen Seite — gemeinsam für (landing) und (default).
 * Header-Menü: Navigation „landing", Footer-Recht: Navigation „footer".
 */
export default async function SmithSiteShell({ children }: { children: React.ReactNode }) {
  const [mainItems, footerItems, studio] = await Promise.all([
    getNavItems("landing"),
    getNavItems("footer"),
    getStudio(),
  ]);
  const nav = toLinks(mainItems).filter((l) => l.href !== "/");
  const legal = toLinks(footerItems).filter((l) => LEGAL_PATHS.has(l.href));

  return (
    <div className={`smith sv-grain min-h-screen ${SMITH_FONT_VARIABLES}`}>
      {/* Globales Smooth-Scrolling; pausiert selbst bei Scroll-Sperren (Menü, Lightbox). */}
      <SmoothScroll />
      <SmithHeader
        items={nav}
        whatsappHref={studio.whatsappHref}
        instagramHref={studio.instagramHref}
        email={studio.email}
      />
      <main id="main-content">{children}</main>
      <SmithFooter studio={studio} nav={nav} legal={legal} />
      <Suspense fallback={null}>
        <ChatAssistant />
      </Suspense>
      <Suspense fallback={null}>
        <AdminBarGate />
      </Suspense>
      <Suspense fallback={null}>
        <DefaultRouteTracker />
      </Suspense>
      <Suspense fallback={null}>
        <CookieBannerLoader />
      </Suspense>
    </div>
  );
}
