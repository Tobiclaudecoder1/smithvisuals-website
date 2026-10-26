import { mkdir, writeFile } from "node:fs/promises";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import path from "node:path";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { components } from "@/lib/db/schema/components";
import { revalidateBuilderRoutes } from "@/lib/page-builder/cache";
import {
  decodeLegacyTemplateHtmlFromPath,
  isLegacyDbHtmlPath,
} from "@/lib/page-builder/legacy-component-path";
import { normalizePropsSchema } from "@/lib/page-builder/props-schema";
import { normalizeBuilderSlug } from "@/lib/page-builder/reserved-slugs";

type SaveComponentRequest = {
  key?: string;
  name?: string;
  html?: string;
  defaultProps?: Record<string, unknown>;
  propsSchema?: Record<string, unknown>;
  writeFile?: boolean;
  saveMode?: "full" | "props";
};

type ComponentRow = {
  key: string;
  name: string | null;
  path: string | null;
  render_mode?: string | null;
  template_html?: string | null;
  source_code?: string | null;
  default_props?: Record<string, unknown> | null;
  props_schema?: Record<string, unknown> | null;
  updated_at?: string | null;
};

function normalizeComponentKey(input: string) {
  return normalizeBuilderSlug(input);
}

function isValidComponentKey(key: string) {
  return /^[a-z0-9_-]+$/.test(key);
}

function toComponentName(key: string) {
  const pascal = key
    .split(/[-_]/g)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

  if (!pascal) return "CustomComponent";
  return /^\d/.test(pascal) ? `C${pascal}` : pascal;
}

function escapeTemplateLiteral(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${");
}

function buildTsxSource(key: string, html: string) {
  const componentName = toComponentName(key);
  const escapedHtml = escapeTemplateLiteral(html);

  return `export default function ${componentName}() {\n  return (\n    <div\n      data-component-key=\"${key}\"\n      dangerouslySetInnerHTML={{ __html: \`${escapedHtml}\` }}\n    />\n  );\n}\n`;
}

/**
 * Syntaxpruefung der erzeugten .tsx-Datei.
 *
 * Der TypeScript-Compiler wird erst hier geladen, nicht beim Import des
 * Moduls. Ein statischer `import ts from "typescript"` in einem Route-Handler
 * zieht den ganzen Compiler in den Server-Bundle jeder Produktionsinstanz —
 * fuer eine Pruefung, die nur greift, wenn tatsaechlich eine Datei geschrieben
 * wird, und das geht nur mit PAGEBUILDER_ENABLE_FILE_WRITE=true, also in der
 * Entwicklung. `typescript` steht ausserdem in den devDependencies: im
 * Standalone-Image ist es nur deshalb vorhanden, weil der Trace es hineinzieht.
 */
async function validateTsxSource(sourceCode: string) {
  const ts = (await import("typescript")).default;
  const result = ts.transpileModule(sourceCode, {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.ESNext,
    },
    reportDiagnostics: true,
  });

  const errorDiagnostics = (result.diagnostics ?? []).filter(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );

  if (errorDiagnostics.length === 0) return;

  const first = errorDiagnostics[0];
  const message = ts.flattenDiagnosticMessageText(first.messageText, "\n");
  throw new Error(`Syntax check failed: ${message}`);
}


function isDbComponent(component: ComponentRow) {
  if (component.render_mode === "html" || component.render_mode === "registry") {
    return true;
  }

  if (
    typeof component.template_html === "string" &&
    component.template_html.trim().length > 0
  ) {
    return true;
  }

  if (component.path === null) {
    return true;
  }

  if (isLegacyDbHtmlPath(component.path)) {
    return true;
  }

  return (
    typeof component.path === "string" &&
    component.path.startsWith("@/components/pagebuilder/generated/")
  );
}

function resolveStoredRenderMode(component: ComponentRow | null): "html" | "registry" {
  if (!component) {
    return "registry";
  }

  if (component.render_mode === "html") {
    return "html";
  }

  if (component.render_mode === "registry") {
    return "registry";
  }

  if (
    (typeof component.template_html === "string" &&
      component.template_html.trim().length > 0) ||
    isLegacyDbHtmlPath(component.path) ||
    (typeof component.path === "string" &&
      component.path.startsWith("@/components/pagebuilder/generated/"))
  ) {
    return "html";
  }

  return "registry";
}

/**
 * AUTHZ: every query below ran through `createAdminClient()` (service role), so
 * RLS was already bypassed; the gate is `requireAdminApiAuth()` in GET/POST.
 * Unchanged by this port.
 *
 * The supabase versions walked a ladder of six select strings / six
 * upsert payloads, retrying on "could not find column" because PostgREST's
 * schema cache could lag behind a migration. `lib/db/schema/components.ts` is
 * now the source of truth for those columns, so there is nothing to probe for.
 */
async function queryComponentByKey(key: string) {
  try {
    const [row] = await db
      .select({
        key: components.key,
        name: components.name,
        path: components.path,
        render_mode: components.renderMode,
        template_html: components.templateHtml,
        source_code: components.sourceCode,
        default_props: components.defaultProps,
        props_schema: components.propsSchema,
      })
      .from(components)
      .where(eq(components.key, key))
      .limit(1);

    return { data: (row ?? null) as ComponentRow | null, error: null };
  } catch (err) {
    console.error("[Components] Failed to query component", key, err);
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to query component.",
    };
  }
}

/** Upsert-by-key shared by the full-save and props-only-save paths. */
async function upsertComponent(
  values: Omit<typeof components.$inferInsert, "key"> & { key: string },
  what: string,
) {
  const { key: _key, ...updatable } = values;
  try {
    await db
      .insert(components)
      .values(values)
      .onConflictDoUpdate({
        target: components.key,
        set: { ...updatable, updatedAt: new Date() },
      });
    return { ok: true as const, error: null };
  } catch (err) {
    console.error("[Components] Failed to save", what, values.key, err);
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : `Failed to save ${what}.`,
    };
  }
}

function normalizeDefaultProps(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { slug } = await params;
  const key = normalizeComponentKey(slug);

  const { data, error } = await queryComponentByKey(key);

  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Component not found." }, { status: 404 });
  }

  const templateHtml =
    (typeof data.template_html === "string"
      ? data.template_html
      : decodeLegacyTemplateHtmlFromPath(data.path)) ?? null;
  const persistedSourceCode =
    typeof data.source_code === "string" ? data.source_code : null;
  const fallbackSourceCode =
    !persistedSourceCode && templateHtml ? buildTsxSource(key, templateHtml) : null;
  const normalizedDefaultProps =
    data.default_props &&
    typeof data.default_props === "object" &&
    !Array.isArray(data.default_props)
      ? data.default_props
      : {};
  const normalizedPropsSchema = normalizePropsSchema(data.props_schema);

  return NextResponse.json({
    ok: true,
    component: {
      key: data.key,
      name: data.name,
      path: data.path,
      render_mode: data.render_mode ?? null,
      template_html: templateHtml,
      source_code: persistedSourceCode ?? fallbackSourceCode,
      default_props: normalizedDefaultProps,
      props_schema: normalizedPropsSchema,
      component_type: isDbComponent(data) ? "db_comp" : "static",
    },
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: SaveComponentRequest;
  try {
    payload = (await request.json()) as SaveComponentRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { slug } = await params;
  const key = normalizeComponentKey(payload.key ?? slug);
  const name =
    typeof payload.name === "string" && payload.name.trim().length > 0
      ? payload.name.trim()
      : key;
  const html =
    typeof payload.html === "string" && payload.html.trim().length > 0
      ? payload.html.trim()
      : "";
  const defaultProps =
    payload.defaultProps &&
    typeof payload.defaultProps === "object" &&
    !Array.isArray(payload.defaultProps)
      ? payload.defaultProps
      : {};
  const propsSchema = normalizePropsSchema(payload.propsSchema);
  const saveMode = payload.saveMode === "props" ? "props" : "full";

  if (!key || !isValidComponentKey(key)) {
    return NextResponse.json(
      {
        error:
          "Invalid component key. Allowed characters: lowercase letters, numbers, dash, underscore.",
      },
      { status: 400 },
    );
  }

  const existingResult = await queryComponentByKey(key);

  if (existingResult.error) {
    return NextResponse.json({ error: existingResult.error }, { status: 500 });
  }

  if (saveMode === "full" && existingResult.data && !isDbComponent(existingResult.data)) {
    return NextResponse.json(
      {
        error:
          "Static filesystem components are read-only in this editor. Create a new db_comp component instead.",
      },
      { status: 403 },
    );
  }

  const existingComponent = existingResult.data;
  const storedRenderMode = resolveStoredRenderMode(existingComponent);

  if (saveMode === "full" && existingComponent && storedRenderMode === "registry") {
    return NextResponse.json(
      {
        error:
          "Registry/native components are props-only in this editor. Switch to props save mode.",
      },
      { status: 403 },
    );
  }

  if (saveMode === "props") {
    const warnings: string[] = [];

    if (payload.writeFile) {
      warnings.push("writeFile ignored in props mode.");
    }

    // props-only save: never touches template_html / source_code.
    const propsUpsert = await upsertComponent(
      {
        key,
        name,
        path: existingComponent?.path ?? null,
        isActive: true,
        renderMode: existingComponent ? storedRenderMode : "registry",
        defaultProps,
        propsSchema,
      },
      "component props",
    );

    if (!propsUpsert.ok) {
      return NextResponse.json(
        {
          error: propsUpsert.error ?? "Failed to save component props.",
        },
        { status: 500 },
      );
    }

    const persistedResult = await queryComponentByKey(key);
    if (persistedResult.error) {
      return NextResponse.json({ error: persistedResult.error }, { status: 500 });
    }
    const persisted = persistedResult.data;
    const persistedDefaultProps = normalizeDefaultProps(persisted?.default_props);
    const persistedPropsSchema = normalizePropsSchema(persisted?.props_schema);

    revalidateBuilderRoutes();

    return NextResponse.json({
      ok: true,
      key,
      path: existingComponent?.path ?? null,
      sourceCode:
        typeof persisted?.source_code === "string"
          ? persisted.source_code
          : typeof existingComponent?.source_code === "string"
            ? existingComponent.source_code
            : "",
      defaultProps: persistedDefaultProps,
      propsSchema: persistedPropsSchema,
      fileWritten: false,
      warnings,
      componentType: "registry",
    });
  }

  if (!html) {
    return NextResponse.json({ error: "HTML is required." }, { status: 400 });
  }

  const sourceCode = buildTsxSource(key, html);

  const warnings: string[] = [];
  let fileWritten = false;

  if (payload.writeFile) {
    const writeEnabled = process.env.PAGEBUILDER_ENABLE_FILE_WRITE === "true";

    // Die Pruefung gehoert an die Datei, nicht an den Request: sie soll
    // verhindern, dass eine kaputte .tsx auf der Platte landet. Ohne
    // Dateischreiben gibt es nichts zu schuetzen — und der Compiler bleibt
    // ungeladen.
    if (writeEnabled) {
      try {
        await validateTsxSource(sourceCode);
      } catch (error) {
        return NextResponse.json(
          { error: error instanceof Error ? error.message : "Syntax check failed." },
          { status: 400 },
        );
      }
    }

    if (!writeEnabled) {
      warnings.push(
        "File write skipped: set PAGEBUILDER_ENABLE_FILE_WRITE=true to enable runtime file generation.",
      );
    } else {
      try {
        const outputDir = path.join(process.cwd(), "components/pagebuilder/generated");
        await mkdir(outputDir, { recursive: true });
        await writeFile(path.join(outputDir, `${key}.tsx`), sourceCode, "utf8");
        fileWritten = true;
        warnings.push(
          "Local file generated for development. Runtime still renders components.template_html from the database.",
        );
      } catch (error) {
        warnings.push(
          error instanceof Error
            ? `File write failed: ${error.message}`
            : "File write failed.",
        );
      }
    }
  }

  const upsertResult = await upsertComponent(
    {
      key,
      name,
      path: null,
      isActive: true,
      renderMode: "html",
      templateHtml: html,
      sourceCode,
      defaultProps,
      propsSchema,
    },
    "component",
  );

  if (!upsertResult.ok) {
    const message = upsertResult.error ?? "Failed to save component.";
    const lower = message.toLowerCase();

    if (lower.includes("template_html") && lower.includes("column")) {
      return NextResponse.json(
        {
          error:
            "Missing column template_html on public.components. Run the component runtime migration first.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ error: message }, { status: 500 });
  }

  const persistedResult = await queryComponentByKey(key);
  if (persistedResult.error) {
    return NextResponse.json({ error: persistedResult.error }, { status: 500 });
  }
  const persisted = persistedResult.data;
  const persistedDefaultProps = normalizeDefaultProps(persisted?.default_props);
  const persistedPropsSchema = normalizePropsSchema(persisted?.props_schema);

  // Component changes can affect multiple builder pages.
  // Revalidate all builder page caches so every usage gets fresh HTML immediately.
  revalidateBuilderRoutes();

  return NextResponse.json({
    ok: true,
    key,
    path: null,
    sourceCode,
    defaultProps: persistedDefaultProps,
    propsSchema: persistedPropsSchema,
    fileWritten,
    warnings,
    componentType: "db_comp",
  });
}
