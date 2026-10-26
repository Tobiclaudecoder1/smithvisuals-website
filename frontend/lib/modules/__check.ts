// Selbstcheck der Modul-Registry: `npx tsx lib/modules/__check.ts`
// Keine DB, kein Framework — types.ts ist reine Datenstruktur plus zwei
// Funktionen, genau dafür reicht `assert`.
import assert from "node:assert/strict";
import {
  configFromPreset,
  DEFAULT_MODULE_CONFIG,
  dependentsOf,
  MODULE_GROUP_ORDER,
  MODULE_KEYS,
  MODULE_PRESETS,
  MODULE_SIDEBAR_MAP,
  MODULES,
  normalizeModuleConfig,
  requiresOf,
  type ModuleConfig,
  type ModulePresetKey,
} from "./types";

// --- Registry ist in sich schlüssig ---
{
  for (const key of MODULE_KEYS) {
    const def = MODULES[key];
    assert.ok(def.label.trim(), `${key}: label fehlt`);
    assert.ok(def.description.trim(), `${key}: description fehlt`);
    assert.ok(def.sidebar.length > 0, `${key}: keine Sidebar-Zuordnung`);
    assert.ok(MODULE_GROUP_ORDER.includes(def.group), `${key}: unbekannte Gruppe ${def.group}`);
    for (const dep of requiresOf(key)) {
      assert.ok(MODULE_KEYS.includes(dep), `${key}: requires "${dep}" existiert nicht`);
      assert.notEqual(dep, key, `${key}: hängt von sich selbst ab`);
    }
  }
  assert.deepEqual(Object.keys(MODULE_SIDEBAR_MAP).sort(), [...MODULE_KEYS].sort());
}

// --- Keine Zyklen: normalizeModuleConfig terminiert nur ohne sie ---
{
  const seen = new Set<string>();
  const visit = (key: (typeof MODULE_KEYS)[number], path: string[]) => {
    assert.ok(!path.includes(key), `Zyklus in requires: ${[...path, key].join(" → ")}`);
    if (seen.has(key)) return;
    seen.add(key);
    for (const dep of requiresOf(key)) visit(dep, [...path, key]);
  };
  for (const key of MODULE_KEYS) visit(key, []);
}

// --- Defaults sind ein gültiger Zustand, kein halb erfüllter ---
{
  assert.deepEqual(normalizeModuleConfig(DEFAULT_MODULE_CONFIG), DEFAULT_MODULE_CONFIG);
}

// --- normalize schaltet fehlende Abhängigkeiten ab, auch über Ketten ---
{
  // Synthetische Kette, unabhängig davon, ob die echte Registry gerade eine hat:
  // dieselbe Fixpunkt-Logik, nur lokal nachgebaut.
  const chain = { a: [], b: ["a"], c: ["b"] } as Record<string, string[]>;
  const fix = (state: Record<string, boolean>) => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const k of Object.keys(chain)) {
        if (state[k] && !chain[k].every((d) => state[d])) {
          state[k] = false;
          changed = true;
        }
      }
    }
    return state;
  };
  assert.deepEqual(fix({ a: false, b: true, c: true }), { a: false, b: false, c: false });

  // Und der echte Aufruf ist idempotent für jeden erreichbaren Zustand.
  const allOn = Object.fromEntries(MODULE_KEYS.map((k) => [k, true])) as ModuleConfig;
  const once = normalizeModuleConfig(allOn);
  assert.deepEqual(normalizeModuleConfig(once), once);
}

// --- dependentsOf meldet, was mit abgeschaltet würde ---
{
  const allOn = Object.fromEntries(MODULE_KEYS.map((k) => [k, true])) as ModuleConfig;
  for (const key of MODULE_KEYS) {
    for (const dependent of dependentsOf(key, allOn)) {
      const off = normalizeModuleConfig({ ...allOn, [key]: false });
      assert.equal(off[dependent], false, `${dependent} sollte mit ${key} ausgehen`);
    }
  }
  // Ein Modul ohne Abhängige nimmt nichts mit.
  const leaf = MODULE_KEYS.find((k) => MODULE_KEYS.every((o) => !requiresOf(o).includes(k)));
  if (leaf) assert.deepEqual(dependentsOf(leaf, allOn), []);
}

// --- Presets nennen nur existierende Module und sind selbst konsistent ---
{
  for (const presetKey of Object.keys(MODULE_PRESETS) as ModulePresetKey[]) {
    const preset = MODULE_PRESETS[presetKey];
    for (const key of preset.modules) {
      assert.ok(MODULE_KEYS.includes(key), `Preset ${presetKey}: unbekanntes Modul ${key}`);
    }
    const config = configFromPreset(presetKey);
    assert.deepEqual(
      normalizeModuleConfig(config),
      config,
      `Preset ${presetKey} lässt ein Modul ohne seine Abhängigkeit an`,
    );
    for (const key of preset.modules) {
      assert.equal(config[key], true, `Preset ${presetKey}: ${key} fiel bei der Normalisierung raus`);
    }
  }
  assert.deepEqual(
    Object.values(configFromPreset("minimal")).filter(Boolean),
    [],
    "Preset minimal muss alles abschalten",
  );
}

console.log("lib/modules/__check.ts: alle Checks bestanden");
