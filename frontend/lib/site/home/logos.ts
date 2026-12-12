// Startseite: Leiste mit Kundenlogos (Laufband).
import { group, image, repeater, text } from "../schemas/fields";

export type LogoItem = { name: string; logo: string; href: string };
export type LogosContent = { label: string; items: LogoItem[] };

export const LOGOS_DEFAULTS: LogosContent = {
  label: "Diese Unternehmen setzen auf Smith Visuals",
  items: [
    { name: "ESN Elite Sports Nutrition", logo: "/assets/logos/esn.png", href: "/projekte/esn-more-nutrition" },
    { name: "More Nutrition", logo: "/assets/logos/more-nutrition.png", href: "/projekte/esn-more-nutrition" },
    { name: "Carlution", logo: "/assets/logos/carlution.svg", href: "/projekte/carlution-batch" },
    { name: "Carlution x RTL", logo: "/assets/logos/carlution-rtl.svg", href: "/projekte/carlution-rtl" },
    { name: "X-PHYSIO Schule für Physiotherapie", logo: "/assets/logos/x-physio.png", href: "/projekte/xphysio" },
    { name: "MAYA House of Beauty", logo: "/assets/logos/maya.svg", href: "/projekte/maya-akademie" },
    { name: "Advanced Aviation Training", logo: "/assets/logos/aat-logo.svg", href: "/projekte/aat-flugschule" },
    { name: "Berufskolleg Bleibergquelle", logo: "/assets/logos/berufskolleg-bleibergquelle.webp", href: "/projekte/schule" },
    { name: "SG8 Drive Fahrschule", logo: "/assets/logos/sg8-drive.webp", href: "/projekte/fahrschule" },
    { name: "Velten & Tönnies Juweliere", logo: "/assets/logos/velten-toennies.webp", href: "/projekte/juwelier" },
    { name: "Autohaus Brucker", logo: "/assets/logos/autohaus-brucker.webp", href: "/projekte/autohaus-brucker" },
    { name: "Autohaus Bach", logo: "/assets/logos/autohaus-bach.webp", href: "/projekte/autohaus-bach" },
    { name: "EEBUS / eBus Summit", logo: "/assets/logos/ebus-summit.png", href: "/projekte/event" },
    { name: "NOROO", logo: "/assets/logos/noroo.webp", href: "/projekte/noroo" },
    { name: "Okinii Sushi & Grill", logo: "/assets/logos/okinii.webp", href: "https://okinii.de/" },
    { name: "Sion im Carré", logo: "/assets/logos/sion-im-carre.webp", href: "https://www.sion.de/sion-gastro/gastronomie/" },
    { name: "Fronhofer Galeria", logo: "/assets/logos/fronhofer-galeria.webp", href: "https://www.fronhofer-galeria.de/" },
    { name: "Mosec Sicherheitsdienst", logo: "/assets/logos/mosec-dekra.webp", href: "https://mo-sec.de/" },
    { name: "Kölner Kompass", logo: "/assets/logos/koelner-kompass.webp", href: "https://www.koelner-kompass.de/" },
    { name: "NRW BBKV e.V. (DBFV NRW)", logo: "/assets/logos/dbfv-nrw.webp", href: "" },
  ],
};

export const LOGOS_SCHEMA = group(30, "Kundenlogos", {
  label: text(10, "Überschrift"),
  items: repeater(20, "Logos", "name", {
    name: text(10, "Name", { description: "Auch Alternativtext des Logos." }),
    logo: image(20, "Logo", { description: "Dunkel auf transparent, die Leiste ist hell." }),
    href: text(30, "Link", { description: "Projektseite (/projekte/…) oder Website. Leer = kein Link." }),
  }),
});
