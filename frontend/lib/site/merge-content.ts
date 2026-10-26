// ---------------------------------------------------------------------------
// Code-Defaults mit gespeicherten Seiten-Props zusammenführen.
//
// Die Form gibt der Default vor: Gruppen werden rekursiv gemischt, Listen und
// Werte aus der DB gewinnen, solange sie nicht leer sind. Ein leeres Feld im
// Editor zeigt also wieder den Code-Default statt einer Lücke auf der Seite —
// dieselbe Regel wie in about-me/contact vor dem Umbau, nur an einer Stelle.
// Schlüssel, die der Default nicht kennt, fallen weg: was die Seite nicht
// liest, muss sie auch nicht durchreichen.
// ---------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function mergeContent<T>(defaults: T, stored: unknown): T {
  if (isPlainObject(defaults)) {
    const src = isPlainObject(stored) ? stored : {};
    const out: Record<string, unknown> = {};
    for (const [key, def] of Object.entries(defaults)) {
      out[key] = mergeContent(def, src[key]);
    }
    return out as T;
  }
  if (Array.isArray(defaults)) {
    return (Array.isArray(stored) && stored.length > 0 ? stored : defaults) as T;
  }
  if (typeof defaults === "string") {
    return (typeof stored === "string" && stored.trim() !== "" ? stored : defaults) as T;
  }
  if (typeof defaults === "boolean") {
    return (typeof stored === "boolean" ? stored : defaults) as T;
  }
  if (typeof defaults === "number") {
    return (typeof stored === "number" && Number.isFinite(stored) ? stored : defaults) as T;
  }
  return defaults;
}
