/**
 * Generator für Impressum und AGB.
 *
 * Erzeugt aus einem Betreiber-Profil das HTML, das in
 * `legal_pages.content_de` / `content_en` landet. Der HTML-Editor unter
 * /admin/legal bleibt daneben bestehen — der Generator schreibt einen
 * Startstand, danach wird von Hand weitergepflegt.
 *
 * ⚠️ Das erzeugte HTML geht über `dangerouslySetInnerHTML` an jeden Besucher
 * (components/legal/legal-page-view.tsx:63). Jeder Profilwert MUSS escaped
 * werden. Deshalb wird hier ausschliesslich über das Tagged Template `h`
 * interpoliert, das automatisch escaped — direkte String-Verkettung mit
 * Profildaten ist in dieser Datei verboten.
 *
 * ⚠️ Rechtlicher Hinweis: Das Impressum folgt § 5 DDG / § 18 Abs. 2 MStV und
 * ist weitgehend mechanisch. Die AGB sind eine **Vorlage**, keine
 * Rechtsberatung — sie decken den Standardfall eines Online-Angebots ab und
 * gehören vor dem Livegang anwaltlich geprüft. Der Editor weist darauf hin.
 */

export type LegalCustomerType = "consumer" | "business" | "both";
export type LegalDisputeStance = "none" | "willing" | "obliged";
export type LegalLang = "de" | "en";

export type LegalProfile = {
  // Betreiber
  operatorName: string;
  legalForm: string;
  street: string;
  postalCode: string;
  city: string;
  country: string;
  // Vertretung und Register
  representative: string;
  registerCourt: string;
  registerNumber: string;
  vatId: string;
  // Kontakt
  email: string;
  phone: string;
  website: string;
  // Aufsicht und Berufsrecht
  supervisoryAuthority: string;
  professionalInfo: string;
  /** § 18 Abs. 2 MStV — leer heisst: Vertretung bzw. Betreiber. */
  contentResponsible: string;
  disputeResolution: LegalDisputeStance;
  // AGB
  customerType: LegalCustomerType;
  /** Was angeboten wird, z. B. „digitale Coaching-Angebote". */
  contractSubject: string;
  paymentMethods: string;
  deliveryTime: string;
  /** Gerichtsstand-Ort; nur bei Unternehmerverträgen wirksam vereinbar. */
  jurisdiction: string;
  // Datenschutz — Verantwortliche und Auftragsverarbeiter
  dataProtectionOfficer: string;
  hostingProvider: string;
  mailProvider: string;
  paymentProvider: string;
  // Datenschutz — welche Verarbeitungen tatsächlich stattfinden.
  // Jede aktive Verarbeitung erzeugt einen eigenen Abschnitt; was aus ist,
  // taucht gar nicht auf. Eine Erklärung, die Dienste nennt, die es nicht
  // gibt, ist genauso falsch wie eine, die welche verschweigt.
  usesAccounts: boolean;
  usesContactForm: boolean;
  usesBookings: boolean;
  usesNewsletter: boolean;
  usesShop: boolean;
  usesAnalytics: boolean;
};

export const EMPTY_LEGAL_PROFILE: LegalProfile = {
  operatorName: "",
  legalForm: "",
  street: "",
  postalCode: "",
  city: "",
  country: "Deutschland",
  representative: "",
  registerCourt: "",
  registerNumber: "",
  vatId: "",
  email: "",
  phone: "",
  website: "",
  supervisoryAuthority: "",
  professionalInfo: "",
  contentResponsible: "",
  disputeResolution: "none",
  customerType: "consumer",
  contractSubject: "",
  paymentMethods: "",
  deliveryTime: "",
  jurisdiction: "",
  dataProtectionOfficer: "",
  hostingProvider: "",
  mailProvider: "",
  paymentProvider: "",
  usesAccounts: true,
  usesContactForm: true,
  usesBookings: false,
  usesNewsletter: false,
  usesShop: false,
  usesAnalytics: false,
};

const CUSTOMER_TYPES: readonly LegalCustomerType[] = ["consumer", "business", "both"];
const DISPUTE_STANCES: readonly LegalDisputeStance[] = ["none", "willing", "obliged"];

/** Pflichtfelder für ein brauchbares Impressum nach § 5 DDG. */
export const REQUIRED_PROFILE_FIELDS = [
  "operatorName",
  "street",
  "postalCode",
  "city",
  "email",
] as const satisfies readonly (keyof LegalProfile)[];

/**
 * Grenzkontrolle für alles, was aus der Datenbank oder von einer Server Action
 * kommt: unbekannte Keys weg, alles auf String getrimmt, Enums geprüft.
 * `system_settings.value` ist jsonb und sagt über den Inhalt nichts aus.
 */
export function sanitizeLegalProfile(input: unknown): LegalProfile {
  const raw = (input ?? {}) as Record<string, unknown>;
  const text = (key: keyof LegalProfile, max = 300) =>
    typeof raw[key] === "string" ? (raw[key] as string).trim().slice(0, max) : "";
  // Fehlender Schalter erbt den Default — sonst würde ein altes Profil ohne
  // diese Felder alle Verarbeitungen stillschweigend abschalten.
  const flag = (key: keyof LegalProfile) =>
    typeof raw[key] === "boolean" ? (raw[key] as boolean) : (EMPTY_LEGAL_PROFILE[key] as boolean);

  return {
    ...EMPTY_LEGAL_PROFILE,
    operatorName: text("operatorName"),
    legalForm: text("legalForm", 100),
    street: text("street"),
    postalCode: text("postalCode", 20),
    city: text("city", 100),
    country: text("country", 100) || EMPTY_LEGAL_PROFILE.country,
    representative: text("representative"),
    registerCourt: text("registerCourt"),
    registerNumber: text("registerNumber", 100),
    vatId: text("vatId", 50),
    email: text("email", 200),
    phone: text("phone", 60),
    website: text("website", 200),
    supervisoryAuthority: text("supervisoryAuthority", 500),
    professionalInfo: text("professionalInfo", 2000),
    contentResponsible: text("contentResponsible"),
    disputeResolution: DISPUTE_STANCES.includes(raw.disputeResolution as LegalDisputeStance)
      ? (raw.disputeResolution as LegalDisputeStance)
      : "none",
    customerType: CUSTOMER_TYPES.includes(raw.customerType as LegalCustomerType)
      ? (raw.customerType as LegalCustomerType)
      : "consumer",
    contractSubject: text("contractSubject", 500),
    paymentMethods: text("paymentMethods", 500),
    deliveryTime: text("deliveryTime", 200),
    jurisdiction: text("jurisdiction", 100),
    dataProtectionOfficer: text("dataProtectionOfficer", 500),
    hostingProvider: text("hostingProvider", 300),
    mailProvider: text("mailProvider", 300),
    paymentProvider: text("paymentProvider", 300),
    usesAccounts: flag("usesAccounts"),
    usesContactForm: flag("usesContactForm"),
    usesBookings: flag("usesBookings"),
    usesNewsletter: flag("usesNewsletter"),
    usesShop: flag("usesShop"),
    usesAnalytics: flag("usesAnalytics"),
  };
}

/** Welche Pflichtfelder fehlen? Treibt den Hinweis im Editor. */
export function missingProfileFields(profile: LegalProfile) {
  return REQUIRED_PROFILE_FIELDS.filter((key) => !profile[key].trim());
}

// ── HTML-Bausteine ──────────────────────────────────────────────────────────

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

/**
 * Tagged Template: jeder interpolierte Wert wird escaped, der feste Text nicht.
 * Das ist der einzige erlaubte Weg, Profildaten ins HTML zu bringen.
 */
function h(strings: TemplateStringsArray, ...values: unknown[]): string {
  return strings.reduce(
    (acc, part, index) => acc + part + (index < values.length ? esc(values[index]) : ""),
    "",
  );
}

const HEADING_CLASS =
  "text-xs font-bold uppercase tracking-widest text-foreground border-b border-border pb-2 mb-5";
const TEXT_CLASS = "text-muted-foreground leading-relaxed mb-3";

/** Absatz. Erwartet bereits fertiges HTML — Profildaten kommen über `h`. */
function p(html: string): string {
  return html.trim() ? `<p class="${TEXT_CLASS}">${html.trim()}</p>` : "";
}

/** Section mit Überschrift. Leere Absätze fallen raus, leere Sections ganz weg. */
function section(title: string, blocks: string[]): string {
  const body = blocks.filter((block) => block.trim()).join("\n      ");
  if (!body) return "";
  return `    <section class="mb-12">\n      <h2 class="${HEADING_CLASS}">${esc(title)}</h2>\n      ${body}\n    </section>`;
}

function document(sections: string[]): string {
  return sections.filter((entry) => entry.trim()).join("\n\n");
}

function addressLines(profile: LegalProfile): string[] {
  const name = [profile.operatorName, profile.legalForm].filter(Boolean).join(" ");
  return [
    p(h`${name}`),
    p(h`${profile.street}`),
    p(h`${profile.postalCode} ${profile.city}`.trim()),
    p(h`${profile.country}`),
  ];
}

function mailLink(email: string): string {
  return email ? h`<a class="underline" href="mailto:${email}">${email}</a>` : "";
}

function siteLink(website: string): string {
  if (!website) return "";
  const href = /^https?:\/\//i.test(website) ? website : `https://${website}`;
  return h`<a class="underline" href="${href}">${website}</a>`;
}

/** Anzeigename der Website ohne Schema — taucht im AGB-Fliesstext auf. */
function siteName(profile: LegalProfile): string {
  return profile.website.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

function responsiblePerson(profile: LegalProfile): string {
  return profile.contentResponsible || profile.representative || profile.operatorName;
}

// ── Impressum ───────────────────────────────────────────────────────────────

function impressumDe(profile: LegalProfile): string {
  return document([
    section("Betreiber", addressLines(profile)),

    section("Vertreten durch", [p(h`${profile.representative}`)]),

    section("Kontakt", [
      profile.phone ? p(h`Telefon: ${profile.phone}`) : "",
      profile.email ? p(`E-Mail: ${mailLink(profile.email)}`) : "",
      profile.website ? p(`Web: ${siteLink(profile.website)}`) : "",
    ]),

    section("Registereintrag", [
      profile.registerCourt ? p(h`Registergericht: ${profile.registerCourt}`) : "",
      profile.registerNumber ? p(h`Registernummer: ${profile.registerNumber}`) : "",
    ]),

    section("Umsatzsteuer-Identifikationsnummer", [
      profile.vatId
        ? p(
            h`Umsatzsteuer-Identifikationsnummer gemäß § 27a Umsatzsteuergesetz: ${profile.vatId}`,
          )
        : "",
    ]),

    section("Aufsichtsbehörde", [p(h`${profile.supervisoryAuthority}`)]),

    section("Berufsrechtliche Angaben", [p(h`${profile.professionalInfo}`)]),

    section("Verantwortlich für den Inhalt", [
      p(h`Verantwortlich nach § 18 Abs. 2 MStV: ${responsiblePerson(profile)}`),
      p(
        h`${[profile.street, [profile.postalCode, profile.city].filter(Boolean).join(" ")]
          .filter(Boolean)
          .join(", ")}`,
      ),
    ]),

    section("Streitbeilegung", [
      p(
        'Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung bereit: <a class="underline" href="https://ec.europa.eu/consumers/odr/">https://ec.europa.eu/consumers/odr/</a>',
      ),
      profile.disputeResolution === "obliged"
        ? p(
            "Wir sind gesetzlich verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.",
          )
        : profile.disputeResolution === "willing"
          ? p(
              "Wir sind bereit, an einem Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.",
            )
          : p(
              "Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.",
            ),
    ]),
  ]);
}

function impressumEn(profile: LegalProfile): string {
  return document([
    section("Operator", addressLines(profile)),

    section("Represented by", [p(h`${profile.representative}`)]),

    section("Contact", [
      profile.phone ? p(h`Phone: ${profile.phone}`) : "",
      profile.email ? p(`Email: ${mailLink(profile.email)}`) : "",
      profile.website ? p(`Web: ${siteLink(profile.website)}`) : "",
    ]),

    section("Register entry", [
      profile.registerCourt ? p(h`Register court: ${profile.registerCourt}`) : "",
      profile.registerNumber ? p(h`Register number: ${profile.registerNumber}`) : "",
    ]),

    section("VAT identification number", [
      profile.vatId
        ? p(h`VAT ID pursuant to section 27a of the German VAT Act: ${profile.vatId}`)
        : "",
    ]),

    section("Supervisory authority", [p(h`${profile.supervisoryAuthority}`)]),

    section("Professional regulations", [p(h`${profile.professionalInfo}`)]),

    section("Responsible for the content", [
      p(
        h`Responsible pursuant to section 18 (2) of the German State Media Treaty: ${responsiblePerson(profile)}`,
      ),
    ]),

    section("Dispute resolution", [
      p(
        'The European Commission provides a platform for online dispute resolution: <a class="underline" href="https://ec.europa.eu/consumers/odr/">https://ec.europa.eu/consumers/odr/</a>',
      ),
      profile.disputeResolution === "obliged"
        ? p(
            "We are legally obliged to participate in dispute resolution proceedings before a consumer arbitration board.",
          )
        : profile.disputeResolution === "willing"
          ? p(
              "We are willing to participate in dispute resolution proceedings before a consumer arbitration board.",
            )
          : p(
              "We are neither willing nor obliged to participate in dispute resolution proceedings before a consumer arbitration board.",
            ),
    ]),
  ]);
}

// ── AGB ─────────────────────────────────────────────────────────────────────

function agbDe(profile: LegalProfile): string {
  const operator = [profile.operatorName, profile.legalForm].filter(Boolean).join(" ");
  const site = siteName(profile);
  const forConsumers = profile.customerType !== "business";
  const forBusinesses = profile.customerType !== "consumer";

  return document([
    section("§ 1 Geltungsbereich und Vertragspartner", [
      p(
        h`(1) Diese Allgemeinen Geschäftsbedingungen (nachfolgend „AGB") gelten für alle Verträge, die über ${site || "diese Website"} zwischen ${operator || "uns"} und dem Kunden geschlossen werden.`,
      ),
      forConsumers
        ? p(
            "(2) Verbraucher im Sinne dieser AGB ist jede natürliche Person, die ein Rechtsgeschäft zu Zwecken abschließt, die überwiegend weder ihrer gewerblichen noch ihrer selbständigen beruflichen Tätigkeit zugerechnet werden können (§ 13 BGB).",
          )
        : "",
      forBusinesses
        ? p(
            "(3) Unternehmer im Sinne dieser AGB ist eine natürliche oder juristische Person oder eine rechtsfähige Personengesellschaft, die bei Abschluss des Vertrags in Ausübung ihrer gewerblichen oder selbständigen beruflichen Tätigkeit handelt (§ 14 BGB).",
          )
        : "",
      p(
        "(4) Es gelten ausschließlich diese AGB. Abweichende oder ergänzende Bedingungen des Kunden werden nicht Vertragsbestandteil, es sei denn, wir stimmen ihrer Geltung ausdrücklich in Textform zu.",
      ),
    ]),

    section("§ 2 Vertragsgegenstand", [
      profile.contractSubject
        ? p(h`(1) Gegenstand des Vertrags sind ${profile.contractSubject}.`)
        : "",
      p(
        "(2) Die Darstellung der Angebote auf der Website stellt kein rechtlich bindendes Angebot dar, sondern eine Aufforderung zur Abgabe eines Angebots.",
      ),
    ]),

    section("§ 3 Vertragsschluss", [
      p(
        "(1) Der Kunde gibt ein verbindliches Angebot ab, indem er den Bestellvorgang auf der Website abschließt.",
      ),
      p(
        "(2) Der Vertrag kommt zustande, wenn wir das Angebot durch eine Auftragsbestätigung in Textform annehmen oder mit der Ausführung der Leistung beginnen. Eine automatische Eingangsbestätigung stellt noch keine Annahme dar.",
      ),
      p("(3) Der Vertragstext wird von uns gespeichert und dem Kunden in Textform übersandt."),
    ]),

    section("§ 4 Preise und Zahlung", [
      p(
        "(1) Es gelten die zum Zeitpunkt der Bestellung auf der Website angegebenen Preise. Alle Preise verstehen sich einschließlich der gesetzlichen Umsatzsteuer, soweit nicht ausdrücklich anders angegeben.",
      ),
      profile.paymentMethods
        ? p(h`(2) Zur Verfügung stehen folgende Zahlungsarten: ${profile.paymentMethods}.`)
        : "",
      p(
        "(3) Die Vergütung ist mit Vertragsschluss fällig, sofern nichts anderes vereinbart ist. Bei Zahlungsverzug gelten die gesetzlichen Regelungen.",
      ),
    ]),

    section("§ 5 Leistungserbringung", [
      profile.deliveryTime
        ? p(h`(1) Die Leistung wird erbracht innerhalb von ${profile.deliveryTime}.`)
        : "",
      p(
        "(2) Angegebene Fristen sind unverbindlich, sofern sie nicht ausdrücklich als verbindlich vereinbart wurden.",
      ),
      p(
        "(3) Wird die Leistung aus Gründen, die wir nicht zu vertreten haben, unmöglich, entfällt die Leistungspflicht. Bereits gezahlte Beträge werden erstattet.",
      ),
    ]),

    forConsumers
      ? section("§ 6 Widerrufsrecht für Verbraucher", [
          p(
            "(1) Verbrauchern steht ein gesetzliches Widerrufsrecht zu. Die Einzelheiten ergeben sich aus der Widerrufsbelehrung, die dem Kunden vor Vertragsschluss in Textform zur Verfügung gestellt wird.",
          ),
          p(
            h`(2) Der Widerruf ist zu richten an: ${operator}, ${profile.street}, ${profile.postalCode} ${profile.city}${profile.email ? ", " : ""}`.trim() +
              (profile.email ? mailLink(profile.email) : ""),
          ),
          p(
            "(3) Das Widerrufsrecht erlischt bei Verträgen über digitale Inhalte vorzeitig, wenn der Verbraucher ausdrücklich zugestimmt hat, dass wir vor Ablauf der Widerrufsfrist mit der Ausführung beginnen, und er seine Kenntnis vom Erlöschen bestätigt hat.",
          ),
        ])
      : "",

    section("§ 7 Gewährleistung", [
      p("(1) Es gelten die gesetzlichen Gewährleistungsrechte."),
      forBusinesses
        ? p(
            "(2) Gegenüber Unternehmern beträgt die Verjährungsfrist für Mängelansprüche ein Jahr ab Ablieferung, soweit nicht zwingende gesetzliche Regelungen entgegenstehen.",
          )
        : "",
    ]),

    section("§ 8 Haftung", [
      p(
        "(1) Wir haften unbeschränkt für Vorsatz und grobe Fahrlässigkeit sowie für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit.",
      ),
      p(
        "(2) Bei einfacher Fahrlässigkeit haften wir nur bei Verletzung einer wesentlichen Vertragspflicht, deren Erfüllung die ordnungsgemäße Durchführung des Vertrags überhaupt erst ermöglicht und auf deren Einhaltung der Kunde regelmäßig vertrauen darf. In diesem Fall ist die Haftung auf den vertragstypischen, vorhersehbaren Schaden begrenzt.",
      ),
      p("(3) Die Haftung nach dem Produkthaftungsgesetz bleibt unberührt."),
    ]),

    section("§ 9 Streitbeilegung", [
      p(
        'Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung bereit: <a class="underline" href="https://ec.europa.eu/consumers/odr/">https://ec.europa.eu/consumers/odr/</a>',
      ),
      profile.disputeResolution === "obliged"
        ? p(
            "Wir sind gesetzlich verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.",
          )
        : profile.disputeResolution === "willing"
          ? p(
              "Wir sind bereit, an einem Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.",
            )
          : p(
              "Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.",
            ),
    ]),

    section("§ 10 Schlussbestimmungen", [
      p(
        "(1) Es gilt das Recht der Bundesrepublik Deutschland unter Ausschluss des UN-Kaufrechts. Bei Verbrauchern gilt diese Rechtswahl nur, soweit dadurch der Schutz zwingender Vorschriften des Staates des gewöhnlichen Aufenthalts nicht entzogen wird.",
      ),
      // Gerichtsstand ist gegenüber Verbrauchern nicht frei vereinbar (§ 38 ZPO).
      profile.jurisdiction && forBusinesses
        ? p(
            h`(2) Gegenüber Kaufleuten, juristischen Personen des öffentlichen Rechts und öffentlich-rechtlichen Sondervermögen ist ${profile.jurisdiction} ausschließlicher Gerichtsstand für alle Streitigkeiten aus dem Vertragsverhältnis.`,
          )
        : "",
      p(
        "(3) Sollten einzelne Bestimmungen dieser AGB unwirksam sein, bleibt die Wirksamkeit der übrigen Bestimmungen unberührt.",
      ),
    ]),
  ]);
}

function agbEn(profile: LegalProfile): string {
  const operator = [profile.operatorName, profile.legalForm].filter(Boolean).join(" ");
  const site = siteName(profile);
  const forConsumers = profile.customerType !== "business";
  const forBusinesses = profile.customerType !== "consumer";

  return document([
    section("1. Scope and contracting parties", [
      p(
        h`(1) These terms and conditions apply to all contracts concluded via ${site || "this website"} between ${operator || "us"} and the customer.`,
      ),
      forConsumers
        ? p(
            "(2) A consumer is any natural person who enters into a legal transaction for purposes that are predominantly outside their trade, business or profession (section 13 of the German Civil Code).",
          )
        : "",
      forBusinesses
        ? p(
            "(3) An entrepreneur is a natural or legal person or a partnership with legal capacity acting in the exercise of their trade, business or profession when concluding the contract (section 14 of the German Civil Code).",
          )
        : "",
      p(
        "(4) Only these terms apply. Deviating or supplementary terms of the customer do not become part of the contract unless we expressly agree to them in text form.",
      ),
    ]),

    section("2. Subject matter", [
      profile.contractSubject
        ? p(h`(1) The subject matter of the contract is ${profile.contractSubject}.`)
        : "",
      p(
        "(2) The presentation of offers on the website does not constitute a legally binding offer but an invitation to submit an offer.",
      ),
    ]),

    section("3. Conclusion of contract", [
      p(
        "(1) The customer submits a binding offer by completing the ordering process on the website.",
      ),
      p(
        "(2) The contract is concluded when we accept the offer in text form or begin performing the service. An automated confirmation of receipt does not constitute acceptance.",
      ),
    ]),

    section("4. Prices and payment", [
      p(
        "(1) The prices stated on the website at the time of the order apply. All prices include statutory VAT unless expressly stated otherwise.",
      ),
      profile.paymentMethods
        ? p(h`(2) The following payment methods are available: ${profile.paymentMethods}.`)
        : "",
      p(
        "(3) Payment is due upon conclusion of the contract unless agreed otherwise. Statutory provisions apply in the event of default.",
      ),
    ]),

    section("5. Performance", [
      profile.deliveryTime ? p(h`(1) The service is performed within ${profile.deliveryTime}.`) : "",
      p("(2) Stated periods are non-binding unless expressly agreed as binding."),
    ]),

    forConsumers
      ? section("6. Right of withdrawal for consumers", [
          p(
            "(1) Consumers have a statutory right of withdrawal. Details are set out in the withdrawal policy provided to the customer in text form before the contract is concluded.",
          ),
          p(
            h`(2) Withdrawals should be addressed to: ${operator}, ${profile.street}, ${profile.postalCode} ${profile.city}${profile.email ? ", " : ""}`.trim() +
              (profile.email ? mailLink(profile.email) : ""),
          ),
        ])
      : "",

    section("7. Warranty", [
      p("(1) Statutory warranty rights apply."),
      forBusinesses
        ? p(
            "(2) Towards entrepreneurs, the limitation period for defect claims is one year from delivery unless mandatory statutory provisions require otherwise.",
          )
        : "",
    ]),

    section("8. Liability", [
      p(
        "(1) We are liable without limitation for intent and gross negligence as well as for damage arising from injury to life, body or health.",
      ),
      p(
        "(2) In cases of simple negligence we are liable only for the breach of a material contractual obligation, and such liability is limited to the foreseeable damage typical for this type of contract.",
      ),
      p("(3) Liability under the German Product Liability Act remains unaffected."),
    ]),

    section("9. Dispute resolution", [
      p(
        'The European Commission provides a platform for online dispute resolution: <a class="underline" href="https://ec.europa.eu/consumers/odr/">https://ec.europa.eu/consumers/odr/</a>',
      ),
    ]),

    section("10. Final provisions", [
      p(
        "(1) The law of the Federal Republic of Germany applies, excluding the UN Convention on Contracts for the International Sale of Goods. For consumers, this choice of law applies only insofar as it does not deprive them of the protection of mandatory provisions of their country of habitual residence.",
      ),
      profile.jurisdiction && forBusinesses
        ? p(
            h`(2) Towards merchants, legal entities under public law and special funds under public law, ${profile.jurisdiction} is the exclusive place of jurisdiction for all disputes arising from the contractual relationship.`,
          )
        : "",
      p(
        "(3) Should individual provisions of these terms be invalid, the validity of the remaining provisions remains unaffected.",
      ),
    ]),
  ]);
}

// ── Datenschutzerklärung ────────────────────────────────────────────────────

/** Anschrift des Verantwortlichen als ein Fliesstext-Fragment. */
function inlineAddress(profile: LegalProfile): string {
  const operator = [profile.operatorName, profile.legalForm].filter(Boolean).join(" ");
  return [operator, profile.street, `${profile.postalCode} ${profile.city}`.trim()]
    .filter(Boolean)
    .join(", ");
}

function datenschutzDe(profile: LegalProfile): string {
  return document([
    section("Verantwortlicher", [
      p("Verantwortlich für die Datenverarbeitung auf dieser Website ist:"),
      p(h`${inlineAddress(profile)}`),
      profile.email ? p(`E-Mail: ${mailLink(profile.email)}`) : "",
      profile.phone ? p(h`Telefon: ${profile.phone}`) : "",
      profile.dataProtectionOfficer
        ? p(h`Datenschutzbeauftragte(r): ${profile.dataProtectionOfficer}`)
        : "",
    ]),

    section("Ihre Rechte", [
      p(
        "Sie haben jederzeit das Recht auf Auskunft über die zu Ihrer Person gespeicherten Daten (Art. 15 DSGVO), auf Berichtigung (Art. 16 DSGVO), auf Löschung (Art. 17 DSGVO), auf Einschränkung der Verarbeitung (Art. 18 DSGVO) und auf Datenübertragbarkeit (Art. 20 DSGVO).",
      ),
      p(
        "Soweit die Verarbeitung auf einer Einwilligung beruht (Art. 6 Abs. 1 lit. a DSGVO), können Sie diese jederzeit mit Wirkung für die Zukunft widerrufen. Die Rechtmäßigkeit der bis dahin erfolgten Verarbeitung bleibt unberührt.",
      ),
      p(
        "Soweit die Verarbeitung auf einem berechtigten Interesse beruht (Art. 6 Abs. 1 lit. f DSGVO), haben Sie das Recht, aus Gründen, die sich aus Ihrer besonderen Situation ergeben, jederzeit Widerspruch einzulegen (Art. 21 DSGVO).",
      ),
      p(
        "Ihnen steht außerdem ein Beschwerderecht bei einer Datenschutz-Aufsichtsbehörde zu (Art. 77 DSGVO).",
      ),
    ]),

    section("Server-Logdaten", [
      p(
        "Beim Aufruf dieser Website werden technisch notwendige Daten verarbeitet, die Ihr Browser automatisch übermittelt: aufgerufene Adresse, Zeitpunkt, übertragene Datenmenge, Browsertyp und Betriebssystem.",
      ),
      p(
        "Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse liegt im sicheren und störungsfreien Betrieb der Website. Diese Daten werden nicht mit anderen Datenquellen zusammengeführt.",
      ),
      profile.hostingProvider
        ? p(
            h`Die Website wird betrieben bei ${profile.hostingProvider}. Mit diesem Anbieter besteht ein Vertrag zur Auftragsverarbeitung nach Art. 28 DSGVO.`,
          )
        : "",
    ]),

    section("Schriftarten und externe Inhalte", [
      p(
        "Die auf dieser Website verwendeten Schriftarten werden von unserem eigenen Server ausgeliefert. Beim Seitenaufruf wird dafür keine Verbindung zu Servern Dritter aufgebaut und es wird keine IP-Adresse an Dritte übertragen.",
      ),
    ]),

    profile.usesContactForm
      ? section("Kontaktaufnahme", [
          p(
            "Wenn Sie uns über ein Kontaktformular oder per E-Mail kontaktieren, verarbeiten wir die von Ihnen angegebenen Daten, um Ihre Anfrage zu bearbeiten.",
          ),
          p(
            "Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, sofern Ihre Anfrage auf den Abschluss oder die Durchführung eines Vertrags gerichtet ist, ansonsten Art. 6 Abs. 1 lit. f DSGVO aufgrund unseres berechtigten Interesses an der Beantwortung von Anfragen.",
          ),
          p(
            "Die Daten werden gelöscht, sobald die Anfrage abschließend bearbeitet ist und keine gesetzlichen Aufbewahrungsfristen entgegenstehen.",
          ),
        ])
      : "",

    profile.usesAccounts
      ? section("Nutzerkonto", [
          p(
            "Für die Einrichtung eines Nutzerkontos verarbeiten wir Ihre E-Mail-Adresse, Ihr Passwort in gehashter Form sowie die von Ihnen freiwillig angegebenen Profildaten.",
          ),
          p(
            "Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO. Zur Aufrechterhaltung Ihrer Anmeldung wird ein technisch notwendiges Sitzungs-Cookie gesetzt.",
          ),
          p("Sie können Ihr Konto jederzeit löschen lassen."),
        ])
      : "",

    profile.usesBookings
      ? section("Terminbuchung", [
          p(
            "Bei der Buchung eines Termins verarbeiten wir Ihren Namen, Ihre Kontaktdaten und die zum gebuchten Termin gehörenden Angaben, um die Buchung durchzuführen und zu bestätigen.",
          ),
          p(
            "Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO. Nach Abwicklung werden die Daten gelöscht, soweit keine handels- oder steuerrechtlichen Aufbewahrungsfristen bestehen.",
          ),
        ])
      : "",

    profile.usesNewsletter
      ? section("Newsletter", [
          p(
            "Für den Versand unseres Newsletters verarbeiten wir Ihre E-Mail-Adresse. Die Anmeldung erfolgt im Double-Opt-in-Verfahren: Sie erhalten zunächst eine Bestätigungs-E-Mail und werden erst nach Bestätigung in den Verteiler aufgenommen.",
          ),
          p(
            "Rechtsgrundlage ist Ihre Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO. Sie können den Newsletter jederzeit über den Abmeldelink in jeder E-Mail abbestellen; damit widerrufen Sie zugleich Ihre Einwilligung.",
          ),
        ])
      : "",

    profile.usesShop
      ? section("Bestellungen und Zahlungsabwicklung", [
          p(
            "Zur Abwicklung von Bestellungen verarbeiten wir Ihre Bestands-, Vertrags- und Zahlungsdaten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.",
          ),
          profile.paymentProvider
            ? p(
                h`Die Zahlungsabwicklung erfolgt über ${profile.paymentProvider}. Die für die Zahlung erforderlichen Daten werden an diesen Dienstleister übermittelt, der sie als eigenständig Verantwortlicher verarbeitet.`,
              )
            : "",
          p(
            "Rechnungsdaten bewahren wir aufgrund handels- und steuerrechtlicher Pflichten für die gesetzlichen Fristen auf (Art. 6 Abs. 1 lit. c DSGVO).",
          ),
        ])
      : "",

    profile.usesAnalytics
      ? section("Reichweitenmessung", [
          p(
            "Wir betreiben eine eigene, auf unseren Servern gehostete Reichweitenmessung. Es werden keine Daten an Dritte übermittelt.",
          ),
          p(
            "Erfasst werden die aufgerufene Seite, der Zeitpunkt, die verweisende Adresse, Kampagnenparameter, der Gerätetyp sowie eine pseudonyme Sitzungs- und Besucherkennung. <strong>Eine IP-Adresse wird nicht gespeichert.</strong>",
          ),
          p(
            "Rechtsgrundlage ist Ihre Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO in Verbindung mit § 25 Abs. 1 TDDDG, die Sie über unseren Cookie-Hinweis erteilen und jederzeit für die Zukunft widerrufen können.",
          ),
        ])
      : "",

    section("Cookies und ähnliche Technologien", [
      p(
        "Wir setzen technisch notwendige Cookies ein, ohne die die Website nicht funktioniert — etwa zur Speicherung Ihrer Spracheinstellung und Ihrer Anmeldung. Rechtsgrundlage ist § 25 Abs. 2 Nr. 2 TDDDG in Verbindung mit Art. 6 Abs. 1 lit. f DSGVO.",
      ),
      p(
        "Alle nicht notwendigen Technologien setzen wir erst nach Ihrer Einwilligung ein. Ihre Auswahl können Sie jederzeit über die Datenschutz-Einstellungen ändern.",
      ),
    ]),

    section("Empfänger und Auftragsverarbeiter", [
      profile.hostingProvider ? p(h`Hosting: ${profile.hostingProvider}`) : "",
      profile.mailProvider ? p(h`E-Mail-Versand: ${profile.mailProvider}`) : "",
      profile.usesShop && profile.paymentProvider
        ? p(h`Zahlungsabwicklung: ${profile.paymentProvider}`)
        : "",
      p(
        "Eine Übermittlung Ihrer Daten an andere Empfänger findet nur statt, soweit dies zur Vertragserfüllung erforderlich ist, Sie eingewilligt haben oder wir gesetzlich dazu verpflichtet sind.",
      ),
    ]),

    section("Speicherdauer", [
      p(
        "Wir verarbeiten personenbezogene Daten nur so lange, wie es für den jeweiligen Zweck erforderlich ist. Anschließend werden sie gelöscht, sofern keine gesetzlichen Aufbewahrungsfristen — insbesondere aus Handels- und Steuerrecht — entgegenstehen.",
      ),
    ]),

    section("Stand dieser Erklärung", [
      p(
        "Wir passen diese Datenschutzerklärung an, sobald sich die Datenverarbeitung auf dieser Website ändert. Es gilt jeweils die hier abrufbare Fassung.",
      ),
    ]),
  ]);
}

function datenschutzEn(profile: LegalProfile): string {
  return document([
    section("Controller", [
      p("The controller for data processing on this website is:"),
      p(h`${inlineAddress(profile)}`),
      profile.email ? p(`Email: ${mailLink(profile.email)}`) : "",
      profile.dataProtectionOfficer
        ? p(h`Data protection officer: ${profile.dataProtectionOfficer}`)
        : "",
    ]),

    section("Your rights", [
      p(
        "You have the right to obtain information about the personal data we hold about you (Art. 15 GDPR), to rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18) and data portability (Art. 20).",
      ),
      p(
        "Where processing is based on consent (Art. 6(1)(a) GDPR), you may withdraw that consent at any time with effect for the future. The lawfulness of processing carried out before withdrawal remains unaffected.",
      ),
      p(
        "Where processing is based on a legitimate interest (Art. 6(1)(f) GDPR), you have the right to object at any time on grounds relating to your particular situation (Art. 21 GDPR).",
      ),
      p("You also have the right to lodge a complaint with a supervisory authority (Art. 77 GDPR)."),
    ]),

    section("Server log data", [
      p(
        "When you access this website, technically necessary data transmitted by your browser is processed: the address requested, the time, the amount of data transferred, browser type and operating system.",
      ),
      p(
        "The legal basis is Art. 6(1)(f) GDPR; our legitimate interest lies in the secure and reliable operation of the website. This data is not merged with other data sources.",
      ),
      profile.hostingProvider
        ? p(
            h`The website is hosted by ${profile.hostingProvider}, with whom a data processing agreement pursuant to Art. 28 GDPR is in place.`,
          )
        : "",
    ]),

    section("Fonts and external content", [
      p(
        "The fonts used on this website are served from our own server. No connection to third-party servers is established and no IP address is transmitted to third parties when the page loads.",
      ),
    ]),

    profile.usesContactForm
      ? section("Contacting us", [
          p(
            "If you contact us via a contact form or by email, we process the data you provide in order to handle your enquiry.",
          ),
          p(
            "The legal basis is Art. 6(1)(b) GDPR where your enquiry relates to the conclusion or performance of a contract, otherwise Art. 6(1)(f) GDPR based on our legitimate interest in responding to enquiries.",
          ),
        ])
      : "",

    profile.usesAccounts
      ? section("User account", [
          p(
            "To create a user account we process your email address, your password in hashed form and any profile data you choose to provide.",
          ),
          p(
            "The legal basis is Art. 6(1)(b) GDPR. A technically necessary session cookie is set to keep you signed in.",
          ),
        ])
      : "",

    profile.usesBookings
      ? section("Appointment booking", [
          p(
            "When you book an appointment we process your name, contact details and the details of the appointment in order to process and confirm the booking. The legal basis is Art. 6(1)(b) GDPR.",
          ),
        ])
      : "",

    profile.usesNewsletter
      ? section("Newsletter", [
          p(
            "To send our newsletter we process your email address. Sign-up uses the double opt-in procedure: you first receive a confirmation email and are only added to the list once you confirm.",
          ),
          p(
            "The legal basis is your consent pursuant to Art. 6(1)(a) GDPR. You can unsubscribe at any time via the link in every email, which also withdraws your consent.",
          ),
        ])
      : "",

    profile.usesShop
      ? section("Orders and payment", [
          p(
            "To process orders we handle your master, contract and payment data. The legal basis is Art. 6(1)(b) GDPR.",
          ),
          profile.paymentProvider
            ? p(
                h`Payments are processed via ${profile.paymentProvider}. The data required for payment is transmitted to this provider, which processes it as a controller in its own right.`,
              )
            : "",
        ])
      : "",

    profile.usesAnalytics
      ? section("Audience measurement", [
          p(
            "We operate our own audience measurement hosted on our servers. No data is transmitted to third parties.",
          ),
          p(
            "We record the page requested, the time, the referring address, campaign parameters, the device type and a pseudonymous session and visitor identifier. <strong>No IP address is stored.</strong>",
          ),
          p(
            "The legal basis is your consent pursuant to Art. 6(1)(a) GDPR in conjunction with section 25(1) TDDDG, which you can withdraw at any time with effect for the future.",
          ),
        ])
      : "",

    section("Cookies", [
      p(
        "We use technically necessary cookies without which the website does not work, for example to store your language preference and your sign-in. The legal basis is section 25(2) no. 2 TDDDG in conjunction with Art. 6(1)(f) GDPR.",
      ),
      p(
        "All non-essential technologies are only used after you have given consent. You can change your choice at any time in the privacy settings.",
      ),
    ]),

    section("Recipients and processors", [
      profile.hostingProvider ? p(h`Hosting: ${profile.hostingProvider}`) : "",
      profile.mailProvider ? p(h`Email delivery: ${profile.mailProvider}`) : "",
      profile.usesShop && profile.paymentProvider
        ? p(h`Payment processing: ${profile.paymentProvider}`)
        : "",
      p(
        "Your data is only passed on to other recipients where this is necessary to perform a contract, where you have consented, or where we are legally obliged to do so.",
      ),
    ]),

    section("Retention", [
      p(
        "We process personal data only for as long as necessary for the respective purpose. It is then deleted unless statutory retention periods — in particular under commercial and tax law — require otherwise.",
      ),
    ]),
  ]);
}

// ── Nutzungsbedingungen ─────────────────────────────────────────────────────

function nutzungsbedingungenDe(profile: LegalProfile): string {
  const operator = [profile.operatorName, profile.legalForm].filter(Boolean).join(" ");
  const site = siteName(profile);

  return document([
    section("1. Geltungsbereich", [
      p(
        h`(1) Diese Nutzungsbedingungen regeln die Nutzung des Onlineangebots unter ${site || "dieser Website"}, betrieben von ${operator || "uns"}.`,
      ),
      p(
        "(2) Mit dem Aufruf und der Nutzung des Angebots erkennen Sie diese Bedingungen an. Für kostenpflichtige Leistungen gelten ergänzend unsere Allgemeinen Geschäftsbedingungen.",
      ),
    ]),

    section("2. Leistungsbeschreibung", [
      profile.contractSubject
        ? p(h`(1) Das Angebot umfasst ${profile.contractSubject}.`)
        : p("(1) Das Angebot umfasst die auf der Website bereitgestellten Inhalte und Funktionen."),
      p(
        "(2) Wir entwickeln das Angebot laufend weiter und können einzelne Funktionen ändern, ergänzen oder einstellen, soweit dies für Sie zumutbar ist.",
      ),
    ]),

    profile.usesAccounts
      ? section("3. Nutzerkonto", [
          p(
            "(1) Für bestimmte Funktionen ist ein Nutzerkonto erforderlich. Die bei der Registrierung angegebenen Daten müssen zutreffend und vollständig sein.",
          ),
          p(
            "(2) Zugangsdaten sind vertraulich zu behandeln und dürfen nicht an Dritte weitergegeben werden. Besteht der Verdacht einer unbefugten Nutzung, ist uns dies unverzüglich mitzuteilen.",
          ),
          p(
            "(3) Sie können Ihr Konto jederzeit ohne Einhaltung einer Frist löschen. Laufende Verträge bleiben davon unberührt.",
          ),
        ])
      : "",

    section("4. Zulässige Nutzung", [
      p("(1) Das Angebot darf nur im Rahmen der geltenden Gesetze und dieser Bedingungen genutzt werden."),
      p("(2) Untersagt sind insbesondere:"),
      `<ul class="${TEXT_CLASS} list-disc pl-5">
        <li>das Einstellen rechtswidriger, beleidigender, diskriminierender oder jugendgefährdender Inhalte,</li>
        <li>das automatisierte Auslesen von Inhalten, soweit es über übliche Suchmaschinen-Indexierung hinausgeht,</li>
        <li>Maßnahmen, die geeignet sind, die Verfügbarkeit oder Sicherheit des Angebots zu beeinträchtigen,</li>
        <li>das Umgehen von Zugangsbeschränkungen oder Sicherheitsvorkehrungen.</li>
      </ul>`,
      p(
        "(3) Bei Verstößen können wir Inhalte entfernen und den Zugang vorübergehend oder dauerhaft sperren. Weitergehende Ansprüche bleiben unberührt.",
      ),
    ]),

    section("5. Rechte an Inhalten", [
      p(
        "(1) Die Inhalte dieser Website sind urheberrechtlich geschützt. Vervielfältigung, Bearbeitung und Verbreitung außerhalb der gesetzlich zugelassenen Fälle bedürfen unserer vorherigen Zustimmung in Textform.",
      ),
      profile.usesAccounts
        ? p(
            "(2) Für Inhalte, die Sie selbst einstellen, bleiben Sie verantwortlich. Sie räumen uns ein einfaches, räumlich und zeitlich unbeschränktes Recht ein, diese Inhalte im Rahmen des Angebots zu nutzen, soweit dies für den Betrieb erforderlich ist. Sie sichern zu, über die erforderlichen Rechte zu verfügen.",
          )
        : "",
    ]),

    section("6. Verfügbarkeit", [
      p(
        "(1) Wir bemühen uns um einen möglichst störungsfreien Betrieb. Ein Anspruch auf ständige Verfügbarkeit besteht nicht.",
      ),
      p(
        "(2) Wartungsarbeiten, Sicherheitsmaßnahmen oder Störungen außerhalb unseres Einflussbereichs können zu vorübergehenden Einschränkungen führen.",
      ),
    ]),

    section("7. Haftung", [
      p(
        "(1) Wir haften unbeschränkt für Vorsatz und grobe Fahrlässigkeit sowie für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit.",
      ),
      p(
        "(2) Bei einfacher Fahrlässigkeit haften wir nur bei Verletzung einer wesentlichen Vertragspflicht und begrenzt auf den vertragstypischen, vorhersehbaren Schaden.",
      ),
      p(
        "(3) Für Inhalte externer Websites, auf die wir verlinken, sind ausschließlich deren Betreiber verantwortlich. Zum Zeitpunkt der Verlinkung waren keine Rechtsverstöße erkennbar.",
      ),
    ]),

    section("8. Änderungen dieser Bedingungen", [
      p(
        "Wir können diese Nutzungsbedingungen ändern, wenn dies aufgrund geänderter Rechtslage oder einer Weiterentwicklung des Angebots erforderlich ist. Über wesentliche Änderungen informieren wir in geeigneter Form.",
      ),
    ]),

    section("9. Schlussbestimmungen", [
      p("(1) Es gilt das Recht der Bundesrepublik Deutschland."),
      p(
        "(2) Sollten einzelne Bestimmungen unwirksam sein, bleibt die Wirksamkeit der übrigen Bestimmungen unberührt.",
      ),
    ]),
  ]);
}

function nutzungsbedingungenEn(profile: LegalProfile): string {
  const operator = [profile.operatorName, profile.legalForm].filter(Boolean).join(" ");
  const site = siteName(profile);

  return document([
    section("1. Scope", [
      p(
        h`(1) These terms of use govern the use of the online offering at ${site || "this website"}, operated by ${operator || "us"}.`,
      ),
      p(
        "(2) By accessing and using the offering you accept these terms. For paid services, our general terms and conditions apply in addition.",
      ),
    ]),

    section("2. The offering", [
      profile.contractSubject
        ? p(h`(1) The offering comprises ${profile.contractSubject}.`)
        : p("(1) The offering comprises the content and features provided on this website."),
      p(
        "(2) We continue to develop the offering and may change, add to or discontinue individual features where this is reasonable for you.",
      ),
    ]),

    profile.usesAccounts
      ? section("3. User account", [
          p(
            "(1) Some features require a user account. The details provided on registration must be accurate and complete.",
          ),
          p(
            "(2) Access credentials must be kept confidential and must not be passed on to third parties. Please notify us immediately if you suspect unauthorised use.",
          ),
          p("(3) You may delete your account at any time without notice."),
        ])
      : "",

    section("4. Permitted use", [
      p("(1) The offering may only be used in accordance with applicable law and these terms."),
      p("(2) The following are prohibited in particular:"),
      `<ul class="${TEXT_CLASS} list-disc pl-5">
        <li>posting unlawful, abusive, discriminatory or harmful content,</li>
        <li>automated extraction of content beyond ordinary search engine indexing,</li>
        <li>any action liable to impair the availability or security of the offering,</li>
        <li>circumventing access restrictions or security measures.</li>
      </ul>`,
      p(
        "(3) In the event of a breach we may remove content and suspend or permanently block access. Further claims remain unaffected.",
      ),
    ]),

    section("5. Rights in content", [
      p(
        "(1) The content of this website is protected by copyright. Reproduction, adaptation and distribution outside the cases permitted by law require our prior consent in text form.",
      ),
      profile.usesAccounts
        ? p(
            "(2) You remain responsible for content you post yourself. You grant us a non-exclusive right, unlimited in time and territory, to use such content within the offering to the extent necessary for its operation, and you warrant that you hold the necessary rights.",
          )
        : "",
    ]),

    section("6. Availability", [
      p(
        "(1) We endeavour to keep the service running without interruption. There is no entitlement to constant availability.",
      ),
      p(
        "(2) Maintenance, security measures or disruptions beyond our control may lead to temporary restrictions.",
      ),
    ]),

    section("7. Liability", [
      p(
        "(1) We are liable without limitation for intent and gross negligence as well as for damage arising from injury to life, body or health.",
      ),
      p(
        "(2) In cases of simple negligence we are liable only for the breach of a material contractual obligation, limited to the foreseeable damage typical for this type of contract.",
      ),
      p(
        "(3) The operators of external websites we link to are solely responsible for their content. No legal violations were apparent at the time the links were created.",
      ),
    ]),

    section("8. Changes to these terms", [
      p(
        "We may amend these terms of use where this is necessary due to a change in the law or a further development of the offering. We will notify users of material changes in an appropriate manner.",
      ),
    ]),

    section("9. Final provisions", [
      p("(1) The law of the Federal Republic of Germany applies."),
      p(
        "(2) Should individual provisions be invalid, the validity of the remaining provisions remains unaffected.",
      ),
    ]),
  ]);
}

// ── Registry ────────────────────────────────────────────────────────────────

/** Welche legal_pages-Keys der Generator bedienen kann. */
export const GENERATABLE_LEGAL_KEYS = [
  "impressum",
  "agb",
  "datenschutz",
  "nutzungsbedingungen",
] as const;
export type GeneratableLegalKey = (typeof GENERATABLE_LEGAL_KEYS)[number];

const GENERATORS: Record<
  GeneratableLegalKey,
  Record<LegalLang, (profile: LegalProfile) => string>
> = {
  impressum: { de: impressumDe, en: impressumEn },
  agb: { de: agbDe, en: agbEn },
  datenschutz: { de: datenschutzDe, en: datenschutzEn },
  nutzungsbedingungen: { de: nutzungsbedingungenDe, en: nutzungsbedingungenEn },
};

/** Menschenlesbarer Name je Seite — treibt Überschrift und Hinweise im Editor. */
export const LEGAL_PAGE_TITLES: Record<GeneratableLegalKey, string> = {
  impressum: "Impressum",
  agb: "AGB",
  datenschutz: "Datenschutzerklärung",
  nutzungsbedingungen: "Nutzungsbedingungen",
};

export function canGenerate(key: string): key is GeneratableLegalKey {
  return (GENERATABLE_LEGAL_KEYS as readonly string[]).includes(key);
}

export function generateLegalHtml(
  key: GeneratableLegalKey,
  lang: LegalLang,
  profile: LegalProfile,
): string {
  return GENERATORS[key][lang](sanitizeLegalProfile(profile));
}
