import type { NextConfig } from "next";

// ---------------------------------------------------------------------------
// Baseline security headers.
//
// Zur CSP: `script-src` bleibt offen, und zwar aus einem Grund, der sich nicht
// wegkonfigurieren laesst — die Site-Injection unter /admin/settings laesst
// Admins beliebige Skripte einsetzen, inline und per src. Eine CSP mit
// script-src braeuchte dafuer eine Nonce, die bis in jedes eingesetzte Script
// durchgereicht wird.
//
// Was daran nicht haengt, gilt trotzdem, und genau das steht unten in
// CONTENT_SECURITY_POLICY: die vier Direktiven, die mit Inline-Skripten nichts
// zu tun haben. Sie kosten nichts und schliessen je einen eigenen Angriffsweg:
//
//   base-uri 'none'      Ein eingeschleustes <base> biegt jede relative URL der
//                        Seite auf einen fremden Host um — Formularziele
//                        eingeschlossen. Der HTML-Sanitizer wirft <base> zwar
//                        raus; das hier gilt auch fuer Wege, die nicht durch
//                        ihn laufen.
//   object-src 'none'    <object>/<embed> sind ein Skriptweg an script-src
//                        vorbei.
//   form-action 'self'   Ein eingeschleustes Formular kann seine Eingaben nicht
//                        nach draussen schicken. Geprueft: kein Formular der
//                        Anwendung postet cross-origin, die Stripe-Weiterleitung
//                        laeuft ueber eine URL, nicht ueber ein Formularziel.
//   frame-ancestors      Clickjacking-Schutz. X-Frame-Options sagt dasselbe,
//                        aber CSP ist das, was moderne Browser lesen.
// ---------------------------------------------------------------------------
const CONTENT_SECURITY_POLICY = [
  "base-uri 'none'",
  "object-src 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const SECURITY_HEADERS = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()",
  },
];

// Projekt-Slugs der vorigen Fassung → Projektseiten des Entwurfs.
const PORTFOLIO_REDIRECTS: Array<[string, string]> = [
  ["noroo", "noroo"],
  ["produkte", "produkte"],
  ["events", "event"],
  ["velten-toennies", "juwelier"],
  ["sg8-drive", "fahrschule"],
  ["berufskolleg", "schule"],
  ["sport-treff", "athletik"],
  ["aat-flugschule", "aat-flugschule"],
];

const nextConfig: NextConfig = {
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Two `next dev` processes in the same checkout corrupt each
  // other's .next/dev manifests. Same env-driven pattern as `output` above —
  // default is unchanged, a second server just sets NEXT_DIST_DIR=.next-alt.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Allow large file uploads (videos up to 50 MB) through API routes
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
    proxyClientMaxBodySize: "50mb",
  },
  images: {
    // Next 16 refuses to optimize any upstream that resolves to a private IP
    // (loopback included) unless this is set — and the default local object
    // store is http://localhost:9000, so without it every DB-driven image 400s
    // with "resolved to private ip". Development only: a production build has
    // NODE_ENV=production and keeps Next's default (false), so an SSRF-style
    // "point the optimizer at 169.254.169.254" is still blocked where it counts.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    remotePatterns: [
      // Object storage (MinIO / S3) public object URLs — DB-driven images.
      // Host aus der Env, damit ein Domain-Wechsel nicht stillschweigend alle
      // Storage-Bilder bricht.
      ...(() => {
        try {
          const url = new URL(process.env.NEXT_PUBLIC_S3_PUBLIC_ENDPOINT ?? "");
          return [
            {
              protocol: url.protocol.replace(":", "") as "http" | "https",
              hostname: url.hostname,
              ...(url.port ? { port: url.port } : {}),
            },
          ];
        } catch {
          return [];
        }
      })(),
      { protocol: "https", hostname: "i.ytimg.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
      // Medien aus dem Object Store unter der eigenen Origin (app/api/media):
      // hochgeladene Dateien, auch SVG, duerfen hier nie als Dokument mit
      // Skripten laufen. Spaetere Regel gewinnt bei gleichem Header-Namen.
      {
        source: "/api/media/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // The Termine admin section is five sibling routes with no index page.
      // Without this, the section URL every sidebar entry hangs off of 404s.
      {
        source: "/admin/termine",
        destination: "/admin/termine/services",
        permanent: false,
      },
      // Alte und englische Adressen auf die heutigen Unterseiten.
      { source: "/about-me", destination: "/ueber-mich", permanent: true },
      { source: "/contact", destination: "/kontakt", permanent: true },
      { source: "/portfolio", destination: "/projekte", permanent: true },
      ...PORTFOLIO_REDIRECTS.map(([from, to]) => ({ source: `/portfolio/${from}`, destination: `/projekte/${to}`, permanent: true })),
      // Adressen der statischen smithvisuals.de.
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/impressum.html", destination: "/impressum", permanent: true },
      { source: "/datenschutz.html", destination: "/datenschutz", permanent: true },
      { source: "/agb.html", destination: "/agb", permanent: true },
      { source: "/events/index.html", destination: "/events", permanent: true },
      { source: "/projekt-:slug.html", destination: "/projekte/:slug", permanent: true },
    ];
  },
};

export default nextConfig;
