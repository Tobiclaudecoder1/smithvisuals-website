import {
  BUILDER_PROP_TYPES,
  type BuilderPropType,
  type BuilderProps,
  type BuilderPropsSchema,
  type PropSchemaEntry,
} from "./types";

const ALLOWED_TYPES = new Set<string>(BUILDER_PROP_TYPES);

/**
 * Fallback-Beschriftung, wenn kein handgeschriebenes Schema ein echtes Label
 * liefert: "statOneLabel" → "Stat One Label", "title_line1" → "Title Line1".
 * Ohne das steht im Editor der rohe JSON-Key als Label — direkt neben dem
 * Key-Badge, also zweimal dasselbe Wort.
 */
export function humanizeKey(key: string): string {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

function inferPropType(value: unknown, key: string): BuilderPropType {
  if (typeof value === "number") return "number";
  if (typeof value === "boolean") return "boolean";
  if (Array.isArray(value)) {
    if (
      /(images|image|img|gallery|photos|mockimages|thumbnails|slides)/i.test(key) &&
      value.every((item) => typeof item === "string")
    ) {
      return "image_list";
    }
    // Array of strings (non-image) → text_list
    if (value.every((item) => typeof item === "string")) {
      return "text_list";
    }
    // Array of plain objects → repeater
    if (
      value.length > 0 &&
      value.every(
        (item) => item !== null && typeof item === "object" && !Array.isArray(item),
      )
    ) {
      return "repeater";
    }
    return "json";
  }
  if (typeof value === "object" && value !== null) {
    // Detect link-shaped objects
    if (
      /(link|href|url|cta)/i.test(key) &&
      "href" in (value as object)
    ) {
      return "link";
    }
    return "json";
  }

  // Match image keys but exclude compound keys like imageObjectFit, imageAlt, etc.
  if (
    /(image|img|src|thumbnail|preview|icon|avatar|logo|banner|hero)/i.test(key) &&
    !/(?:object|alt|fit|position|width|height|max|min|class|style|size)/i.test(key)
  ) {
    return "image";
  }

  if (/(color|colour|bg|background)/i.test(key) && typeof value === "string") {
    return "color";
  }

  if (/(link|href|url)/i.test(key) && typeof value === "string") {
    return "link";
  }

  if (typeof value === "string" && value.length > 140) {
    return "longtext";
  }

  return "text";
}

export function inferPropsSchemaFromProps(props: BuilderProps): BuilderPropsSchema {
  const schema: BuilderPropsSchema = {};

  for (const [key, value] of Object.entries(props)) {
    const type = inferPropType(value, key);
    // Build the correct PropSchemaEntry shape per the discriminated union
    if (type === "select") {
      schema[key] = { type: "select", label: humanizeKey(key), options: [], defaultValue: typeof value === "string" ? value : undefined };
    } else if (type === "image_list") {
      schema[key] = { type: "image_list", label: humanizeKey(key), defaultValue: Array.isArray(value) ? (value as string[]) : [] };
    } else if (type === "text_list") {
      schema[key] = { type: "text_list", label: humanizeKey(key), defaultValue: Array.isArray(value) ? (value as string[]) : [] };
    } else if (type === "link") {
      schema[key] = { type: "link", label: humanizeKey(key) };
    } else if (type === "group") {
      schema[key] = { type: "group", label: humanizeKey(key), schema: {} };
    } else if (type === "repeater") {
      const firstItem =
        Array.isArray(value) && value.length > 0
          ? (value[0] as BuilderProps)
          : {};
      schema[key] = {
        type: "repeater",
        label: humanizeKey(key),
        itemSchema: inferPropsSchemaFromProps(firstItem),
      };
    } else if (type === "color") {
      schema[key] = { type: "color", label: humanizeKey(key), defaultValue: typeof value === "string" ? value : undefined };
    } else {
      schema[key] = {
        type,
        label: humanizeKey(key),
        defaultValue: value,
      };
    }
  }

  return schema;
}

/**
 * Upgrades a schema by checking actual prop values.
 * Replaces `json` entries with `repeater` (array of objects) or `image_list`
 * (array of strings with image key) when the real value makes it obvious.
 * Call this after normalizePropsSchema or inferPropsSchemaFromProps.
 */
/**
 * Die typunabhängigen Metadaten eines Schema-Eintrags. Beim Upgrade eines
 * `json`-Eintrags auf `group`/`repeater`/`image_list` müssen sie überleben —
 * ohne `order` rutscht das Feld im Editor an eine zufällige Stelle, ohne
 * `advanced` springt es aus dem Erweitert-Block heraus. `defaultValue` bleibt
 * bewusst aussen vor: der Default des alten Typs passt nicht zum neuen.
 */
function keepCommon(entry: PropSchemaEntry | undefined) {
  if (!entry) return {};
  const { label, description, required, order, advanced } = entry;
  return { label, description, required, order, advanced };
}

export function patchSchemaFromValues(
  schema: BuilderPropsSchema,
  props: BuilderProps,
): BuilderPropsSchema {
  const patched: BuilderPropsSchema = { ...schema };

  for (const [key, value] of Object.entries(props)) {
    const entry = patched[key];
    const isJson = !entry || entry.type === "json";
    if (!isJson) continue;

    // Non-array object → group
    if (!Array.isArray(value) && typeof value === "object" && value !== null) {
      const obj = value as BuilderProps;
      const subKeys = Object.keys(obj);
      if (subKeys.length > 0) {
        const subSchema = inferPropsSchemaFromProps(obj);
        patched[key] = {
          // `...entry` zuerst: `order`, `advanced`, `description`, `required`
          // eines handgeschriebenen Eintrags müssen das Upgrade überleben.
          // Sie zu verwerfen ist dieselbe Fehlerklasse wie der früher
          // verschluckte `flat`-Marker — das Feld rutscht danach an eine
          // zufällige Stelle im Editor.
          ...keepCommon(entry),
          type: "group",
          label: entry?.label ?? humanizeKey(key),
          schema: patchSchemaFromValues(subSchema, obj),
        };
      }
      continue;
    }

    if (!Array.isArray(value) || value.length === 0) continue;

    // Array of plain objects → repeater
    if (value.every((item) => item !== null && typeof item === "object" && !Array.isArray(item))) {
      const firstItem = value[0] as BuilderProps;
      patched[key] = {
        ...keepCommon(entry),
        type: "repeater",
        label: entry?.label ?? humanizeKey(key),
        itemSchema: patchSchemaFromValues(inferPropsSchemaFromProps(firstItem), firstItem),
      };
      continue;
    }

    // Array of strings → image_list or text_list based on key
    if (value.every((item) => typeof item === "string")) {
      if (/(images|image|img|gallery|photos|mockimages|thumbnails|slides)/i.test(key)) {
        patched[key] = { ...keepCommon(entry), type: "image_list", label: entry?.label ?? humanizeKey(key) };
      } else {
        patched[key] = { ...keepCommon(entry), type: "text_list", label: entry?.label ?? humanizeKey(key) };
      }
    }
  }

  return patched;
}

export function normalizePropsSchema(input: unknown): BuilderPropsSchema {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {};
  }

  const source = input as Record<string, unknown>;
  const normalized: BuilderPropsSchema = {};

  for (const [key, value] of Object.entries(source)) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      continue;
    }

    const candidate = value as Record<string, unknown>;
    const typeValue = candidate.type;

    if (typeof typeValue !== "string" || !ALLOWED_TYPES.has(typeValue)) {
      continue;
    }

    const type = typeValue as BuilderPropType;

    // Gemeinsame Felder EINMAL einsammeln und in jeden Zweig spreaden. Vorher
    // hat diese Funktion label/description/required je nach Typ verschluckt und
    // `order`/`advanced` immer — womit jedes geseedete Schema seine Beschriftung
    // und Sortierung beim ersten Normalisieren verloren hat.
    const common = {
      label: typeof candidate.label === "string" ? candidate.label : humanizeKey(key),
      description: typeof candidate.description === "string" ? candidate.description : undefined,
      required: candidate.required === true,
      order: typeof candidate.order === "number" ? candidate.order : undefined,
      advanced: candidate.advanced === true ? true : undefined,
    };

    // Build the correct discriminated union entry based on type
    let entry: PropSchemaEntry;

    if (type === "select") {
      const rawOptions = candidate.options;
      const options: Array<{ value: string; label: string }> = Array.isArray(rawOptions)
        ? rawOptions.filter(
            (o): o is { value: string; label: string } =>
              typeof o === "object" && o !== null && typeof (o as Record<string, unknown>).value === "string",
          )
        : [];
      entry = {
        ...common,
        type: "select",
        options,
        defaultValue: typeof candidate.defaultValue === "string" ? candidate.defaultValue : undefined,
      };
    } else if (type === "image_list" || type === "text_list") {
      // `defaultValue` muss den Roundtrip überleben — dieselbe Klasse Verlust
      // wie seinerzeit `flat`: aus der DB gelesene Schemas hätten sonst für
      // diese Typen NIE einen Default, und der Editor zeigt ein leeres Feld,
      // wo das Schema einen Wert vorgibt.
      entry = {
        ...common,
        type,
        defaultValue: Array.isArray(candidate.defaultValue)
          ? candidate.defaultValue.filter((item): item is string => typeof item === "string")
          : undefined,
      };
    } else if (type === "link") {
      const link = candidate.defaultValue;
      entry = {
        ...common,
        type: "link",
        defaultValue:
          link && typeof link === "object" && !Array.isArray(link)
            ? {
                href: typeof (link as Record<string, unknown>).href === "string"
                  ? ((link as Record<string, unknown>).href as string)
                  : "",
                label: typeof (link as Record<string, unknown>).label === "string"
                  ? ((link as Record<string, unknown>).label as string)
                  : "",
                newTab: (link as Record<string, unknown>).newTab === true ? true : undefined,
              }
            : undefined,
      };
    } else if (type === "group") {
      const nestedSchema = normalizePropsSchema(candidate.schema);
      // `flat` must survive normalisation: it decides whether the sub-field
      // values live under the group key or at the parent level. Dropping it
      // made every editor treat a flat group as nested and write props
      // (`props[groupKey][field]`) that the component never reads.
      entry = {
        ...common,
        type: "group",
        schema: nestedSchema,
        defaultValue: candidate.defaultValue,
        ...(candidate.flat === true ? { flat: true as const } : {}),
      };
    } else if (type === "repeater") {
      const itemSchema = normalizePropsSchema(candidate.itemSchema);
      entry = {
        ...common,
        type: "repeater",
        itemSchema,
        defaultValue: Array.isArray(candidate.defaultValue) ? candidate.defaultValue : undefined,
        itemTitleKey:
          typeof candidate.itemTitleKey === "string" ? candidate.itemTitleKey : undefined,
      };
    } else if (type === "color") {
      entry = {
        ...common,
        type: "color",
        defaultValue: typeof candidate.defaultValue === "string" ? candidate.defaultValue : undefined,
      };
    } else {
      // "text" | "longtext" | "html" | "number" | "boolean" | "image" | "json"
      entry = { ...common, type, defaultValue: candidate.defaultValue };
    }

    normalized[key] = entry;
  }

  return normalized;
}

/**
 * Keys, die `flat`-Gruppen dieses Schemas für sich beanspruchen.
 *
 * Eine flache Gruppe ist reine Anzeige: die Werte ihrer Unterfelder liegen auf
 * ELTERN-Ebene, nicht unter dem Gruppen-Key. Diese Kind-Keys dürfen daneben
 * nicht ein zweites Mal als eigenständiges Feld erscheinen — `coach_intro_1`
 * führt `title`/`subtitle` sowohl top-level als auch unter `_g2_header`, das
 * wären zwei Eingaben auf denselben Prop.
 *
 * Rekursiv durch verschachtelte flache Gruppen: deren Kinder landen ebenfalls
 * auf dieser Ebene.
 */
export function flatGroupChildKeys(
  schema: BuilderPropsSchema,
  out = new Set<string>(),
): Set<string> {
  for (const entry of Object.values(schema)) {
    if (entry.type === "group" && entry.flat && entry.schema) {
      for (const key of Object.keys(entry.schema)) out.add(key);
      flatGroupChildKeys(entry.schema, out);
    }
  }
  return out;
}
