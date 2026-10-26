import {
  SHADOWS,
  styleToDeclarations,
  styleToMobileDeclarations,
  styleToNestedRules,
} from "@/lib/page-builder/style-props";
import type { BuilderPage } from "@/lib/page-builder/types";

function px(value: number | null | undefined) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return null;
  }
  return `${Math.max(0, value)}px`;
}

/** Custom CSS is declaration-only; selectors and at-rules cannot escape scope. */
export function sanitizeCustomCssDeclarations(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/<\/?style/gi, "")
    .replace(/[{}<>]/g, "")
    .replace(/@(?:import|charset|namespace|layer|supports|media|container|page|font-face|keyframes)\b/gi, "")
    .trim()
    .slice(0, 20_000);
}

/**
 * SICHERHEITSGRENZE. Das Ergebnis dieser Datei landet in
 * `<style dangerouslySetInnerHTML>` (builder-page-view.tsx, builder-extras.tsx)
 * und laeuft bei jedem oeffentlichen Besucher.
 *
 * Anders als die style-Schicht (jeder Wert durch `sanitizeStyleProps()`) sind
 * die Legacy-Spalten freier Text: `css`, `mobile_css`, dazu die direkt
 * gesetzten Spaltenwerte `backgroundColor`, `display`, `align`, `overflow` …
 * Keine Schreibpruefung filtert sie — `save-page.ts` nimmt `nullableText()`.
 * Ungeprueft in `selector{…}` gesetzt genuegt eine schliessende Klammer, um den
 * Scope zu verlassen:
 *
 *     color:red} body{display:none
 *
 * gilt dann fuer die ganze Seite. Und `</style>` verlaesst sogar das
 * Style-Element:
 *
 *     color:red</style><script>…</script>
 *
 * — Stored XSS bei jedem Besucher, ausgeloest ueber ein Feld, das nur eine
 * Hintergrundfarbe sein sollte. Deshalb wird jede Deklarationsliste kurz vor
 * dem Einsetzen versiegelt, nicht beim Schreiben: das schuetzt auch die Zeilen,
 * die schon in der Datenbank stehen.
 */
export function sealCssDeclarations(text: string): string {
  return text
    .replace(/<\/style/gi, "")
    .replace(/[{}]/g, "")
    // Ohne Klammern kann eine At-Rule keinen Block mehr oeffnen. Das Schluessel-
    // wort faellt trotzdem, weil CSS-Nesting At-Rules INNERHALB einer Regel
    // erlaubt — sonst haengt die Sicherheit daran, dass beide Filter greifen.
    // Trifft bewusst nur die Schluesselwoerter: `url(logo@2x.png)` bleibt heil.
    .replace(
      /@(?:import|charset|namespace|layer|supports|media|container|page|font-face|keyframes)\b/gi,
      "",
    );
}

/**
 * Letzte Verteidigungslinie fuer den fertigen Block. `</style` ist die einzige
 * Zeichenfolge, die ein `<style>`-Element beendet — alles andere darf stehen
 * bleiben, damit CSS-Range-Syntax (`(width <= 768px)`) und Data-URIs weiter
 * funktionieren.
 */
function sealStyleElement(css: string): string {
  return css.replace(/<\/style/gi, "");
}

export function builderComponentScopeId(
  sectionId: number | string,
  componentId: number | string,
  stableId?: string,
): string {
  return stableId && /^[a-f0-9-]{36}$/i.test(stableId)
    ? stableId
    : `s-${sectionId}-c-${componentId}`;
}

/**
 * KASKADEN-REGEL — NICHT UMDREHEN:
 * Die generische style-Schicht wird in jedem Block als ERSTES geschrieben, die
 * alten, direkt gesetzten Spaltenwerte (backgroundColor, paddingX, css, …)
 * danach. Bei gleicher Spezifität gewinnt die spätere Deklaration, die
 * Spaltenwerte behalten also Vorrang vor `style`. Wer die Reihenfolge tauscht,
 * lässt die generische Schicht stillschweigend alles Bestehende überschreiben.
 *
 * Auf Section-Ebene überschneiden sich einige style-Felder mit eigenen Spalten
 * (background_color, padding_*, border_radius, shadow, opacity, border_width).
 * Sie werden trotzdem geschrieben: die Reihenfolge entscheidet, die Spalte
 * gewinnt. Wer sie hier herausfiltert, macht neun Bedienelemente im
 * Design-Tab der Section (style-editor.tsx rendert alle STYLE_FIELDS) still
 * wirkungslos.
 */

export function buildBuilderRuntimeCss(page: BuilderPage) {
  const root = `[data-builder-page="${page.slug}"]`;
  const desktop: string[] = [];
  const mobile: string[] = [];

  // style-Schicht der Seite zuerst (siehe KASKADEN-REGEL oben).
  const pageStyle = page.style ?? {};
  const pageDeclarations = styleToDeclarations(pageStyle);
  if (pageDeclarations) desktop.push(`${root}{${pageDeclarations}}`);
  const pageMobileDeclarations = styleToMobileDeclarations(pageStyle);
  if (pageMobileDeclarations) mobile.push(`${root}{${pageMobileDeclarations}}`);
  const pageNestedRules = styleToNestedRules(pageStyle, root);
  if (pageNestedRules) desktop.push(pageNestedRules);

  const pageMaxWidth = px(page.maxWidth);
  const pageGutterX = px(page.gutterX);
  const pageMaxWidthMobile = px(page.maxWidthMobile);
  const pageGutterXMobile = px(page.gutterXMobile);

  if (pageMaxWidth) {
    desktop.push(
      `${root} > .builder-page-inner{max-width:${pageMaxWidth};margin-left:auto;margin-right:auto;}`,
    );
  }
  if (pageGutterX) {
    desktop.push(
      `${root} > .builder-page-inner{padding-left:${pageGutterX};padding-right:${pageGutterX};}`,
    );
  }
  if (page.css) {
    desktop.push(`${root}{${sealCssDeclarations(page.css)}}`);
  }
  if (pageMaxWidthMobile) {
    mobile.push(
      `${root} > .builder-page-inner{max-width:${pageMaxWidthMobile};margin-left:auto;margin-right:auto;}`,
    );
  }
  if (pageGutterXMobile) {
    mobile.push(
      `${root} > .builder-page-inner{padding-left:${pageGutterXMobile};padding-right:${pageGutterXMobile};}`,
    );
  }

  for (const section of page.sections) {
    const sectionSelector = `${root} .builder-section-${section.id}`;
    const sectionDesktopRules: string[] = [];
    const sectionMobileRules: string[] = [];

    // style-Schicht der Section zuerst (siehe KASKADEN-REGEL oben).
    const sectionStyleProps = section.style ?? {};
    const sectionStyleDeclarations = styleToDeclarations(sectionStyleProps);
    if (sectionStyleDeclarations) sectionDesktopRules.push(sectionStyleDeclarations);
    const sectionStyleMobile = styleToMobileDeclarations(sectionStyleProps);
    if (sectionStyleMobile) sectionMobileRules.push(sectionStyleMobile);
    const sectionNestedRules = styleToNestedRules(sectionStyleProps, sectionSelector);
    if (sectionNestedRules) desktop.push(sectionNestedRules);

    const sectionMinHeight = px(section.minHeight);
    const sectionMinHeightMobile = px(section.minHeightMobile);
    const sectionMaxWidth = px(section.maxWidth);
    const sectionMaxWidthMobile = px(section.maxWidthMobile);
    const sectionPaddingX = px(section.paddingX);
    const sectionPaddingXMobile = px(section.paddingXMobile);
    const sectionPaddingY = px(section.paddingY);
    const sectionPaddingYMobile = px(section.paddingYMobile);

    if (sectionMinHeight) sectionDesktopRules.push(`min-height:${sectionMinHeight}`);
    if (sectionMaxWidth)
      sectionDesktopRules.push(
        `max-width:${sectionMaxWidth}`, 
        "margin-left:auto",
        "margin-right:auto",
      );
    if (sectionPaddingX) {
      sectionDesktopRules.push(`padding-left:${sectionPaddingX}`);
      sectionDesktopRules.push(`padding-right:${sectionPaddingX}`);
    }
    if (sectionPaddingY) {
      sectionDesktopRules.push(`padding-top:${sectionPaddingY}`);
      sectionDesktopRules.push(`padding-bottom:${sectionPaddingY}`);
    }
    if (section.display && section.display !== 'block') {
      sectionDesktopRules.push(`display:${section.display}`);
    }
    if (section.display === 'flex') {
      if (section.flexDirection) sectionDesktopRules.push(`flex-direction:${section.flexDirection}`);
      if (section.flexWrap) sectionDesktopRules.push(`flex-wrap:${section.flexWrap}`);
      if (section.flexJustify) sectionDesktopRules.push(`justify-content:${section.flexJustify}`);
      if (section.flexAlign) sectionDesktopRules.push(`align-items:${section.flexAlign}`);
    }
    if (section.display === 'grid' && section.gridCols) {
      sectionDesktopRules.push(`grid-template-columns:repeat(${section.gridCols},1fr)`);
      if (section.gridRows) sectionDesktopRules.push(`grid-auto-rows:1fr`);
    }
    if (section.gap != null) sectionDesktopRules.push(`gap:${section.gap}px`);
    if (section.backgroundColor) {
      sectionDesktopRules.push(`background-color:${section.backgroundColor}`);
    }
    if (section.backgroundImageUrl) {
      // Der Wert steht roh in einem url("…")-Token. `"`, `\` und Zeilenumbrüche
      // beenden es vorzeitig und sprengen damit den ganzen Regelblock —
      // ein Bild-URL mit Anführungszeichen reicht dafür schon.
      const backgroundUrl = section.backgroundImageUrl.replace(/["\\\r\n]/g, "");
      sectionDesktopRules.push(
        `background-image:url("${backgroundUrl}")`,
        "background-size:cover",
        "background-position:center",
      );
    }
    if (section.borderWidth && section.borderWidth > 0) {
      sectionDesktopRules.push(`border:${section.borderWidth}px solid ${section.borderColor ?? 'currentColor'}`);
    }
    if (section.borderRadius) {
      sectionDesktopRules.push(`border-radius:${section.borderRadius}px`);
    }
    if (section.shadow && section.shadow !== 'none') {
      sectionDesktopRules.push(
        `box-shadow:${SHADOWS[section.shadow as keyof typeof SHADOWS] ?? section.shadow}`,
      );
    }
    if (section.opacity != null && section.opacity !== 1) {
      sectionDesktopRules.push(`opacity:${section.opacity}`);
    }
    if (section.overflow && section.overflow !== 'visible') {
      sectionDesktopRules.push(`overflow:${section.overflow}`);
    }
    if (section.zIndex != null) {
      sectionDesktopRules.push(`z-index:${section.zIndex}`);
    }
    if (section.css) {
      sectionDesktopRules.push(section.css);
    }

    if (sectionMinHeightMobile)
      sectionMobileRules.push(`min-height:${sectionMinHeightMobile}`);
    if (sectionMaxWidthMobile)
      sectionMobileRules.push(
        `max-width:${sectionMaxWidthMobile}`,
        "margin-left:auto",
        "margin-right:auto",
      );
    if (sectionPaddingXMobile) {
      sectionMobileRules.push(`padding-left:${sectionPaddingXMobile}`);
      sectionMobileRules.push(`padding-right:${sectionPaddingXMobile}`);
    }
    if (sectionPaddingYMobile) {
      sectionMobileRules.push(`padding-top:${sectionPaddingYMobile}`);
      sectionMobileRules.push(`padding-bottom:${sectionPaddingYMobile}`);
    }
    if (section.mobileCss) {
      sectionMobileRules.push(section.mobileCss);
    }

    if (sectionDesktopRules.length > 0) {
      desktop.push(`${sectionSelector}{${sealCssDeclarations(sectionDesktopRules.join(";"))}}`);
    }
    if (sectionMobileRules.length > 0) {
      mobile.push(`${sectionSelector}{${sealCssDeclarations(sectionMobileRules.join(";"))}}`);
    }

    for (const component of section.components) {
      const scopeId = builderComponentScopeId(section.id, component.id, component.stableId);
      const componentSelector = `${root} [data-builder-component="${scopeId}"]`;
      const componentDesktopRules: string[] = [];
      const componentMobileRules: string[] = [];

      // style-Schicht der Komponente zuerst (siehe KASKADEN-REGEL oben).
      const componentStyle = component.style ?? {};
      const componentStyleDeclarations = styleToDeclarations(componentStyle);
      if (componentStyleDeclarations) componentDesktopRules.push(componentStyleDeclarations);
      const componentStyleMobile = styleToMobileDeclarations(componentStyle);
      if (componentStyleMobile) componentMobileRules.push(componentStyleMobile);
      const componentNestedRules = styleToNestedRules(componentStyle, componentSelector);
      if (componentNestedRules) desktop.push(componentNestedRules);

      const width = px(component.width);
      const widthMobile = px(component.widthMobile);
      const height = px(component.height);
      const heightMobile = px(component.heightMobile);

      if (width) componentDesktopRules.push(`width:${width}`);
      if (height) componentDesktopRules.push(`min-height:${height}`);
      if (component.align) componentDesktopRules.push(`text-align:${component.align}`);
      if (component.css) componentDesktopRules.push(component.css);

      if (widthMobile) componentMobileRules.push(`width:${widthMobile}`);
      if (heightMobile) componentMobileRules.push(`min-height:${heightMobile}`);
      if (component.mobileAlign)
        componentMobileRules.push(`text-align:${component.mobileAlign}`);
      if (component.mobileCss) componentMobileRules.push(component.mobileCss);
      const customCss = sanitizeCustomCssDeclarations(component.customCss);
      const customCssMobile = sanitizeCustomCssDeclarations(component.customCssMobile);
      if (customCss) componentDesktopRules.push(customCss);
      if (customCssMobile) componentMobileRules.push(customCssMobile);

      if (componentDesktopRules.length > 0) {
        desktop.push(`${componentSelector}{${sealCssDeclarations(componentDesktopRules.join(";"))}}`);
      }
      if (componentMobileRules.length > 0) {
        mobile.push(`${componentSelector}{${sealCssDeclarations(componentMobileRules.join(";"))}}`);
      }
    }
  }

  return sealStyleElement(
    `${desktop.join("\n")}\n@media (max-width: 768px){${mobile.join("\n")}}`,
  );
}
