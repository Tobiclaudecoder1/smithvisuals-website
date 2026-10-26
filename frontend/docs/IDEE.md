# Ideen für später

Diese Datei sammelt bewusst noch nicht beschlossene Erweiterungen. Sie ist keine
Beschreibung des Ist-Stands und kein freigegebener Implementierungsplan.

## Externe installierbare Plugins

Später könnte das interne Modul-SDK für externe Pakete geöffnet werden. Gemeint
sind versionierte, geprüfte Code-Pakete, nicht über den Admin hochgeladener und
sofort ausgeführter Quellcode.

Mögliches Modell:

```text
@nextcms/plugin-events
├── cms-plugin.json
├── server/
├── admin/
├── blocks/
├── migrations/
└── package.json
```

Vor einer Umsetzung sind mindestens folgende Fragen zu lösen:

- Signierung, Herkunft und Vertrauensmodell der Pakete
- CMS-/Node-/React-Kompatibilität
- Abhängigkeits- und Supply-Chain-Prüfung
- Capability-Freigaben für Netzwerk, Storage, Jobs und personenbezogene Daten
- Migration, Upgrade, Downgrade und fehlgeschlagenes Update
- Mandantenfähigkeit und Datenbesitz
- UI-Isolation und Design-System-Kompatibilität
- Supportgrenzen und reproduzierbare Fehlerberichte
- Plugin-Katalog, Reviewprozess und Sperrung kompromittierter Versionen

Eine mögliche Installation wäre später ein CLI-/Deployment-Schritt:

```bash
pnpm cms plugin:add @anbieter/plugin
pnpm cms plugin:doctor
pnpm cms plugin:migrate
pnpm build
```

Explizit nicht vorgesehen ist vorerst ein WordPress-artiger ZIP-Upload mit
beliebiger Codeausführung im laufenden Admin-Prozess.

## Weitere offene Ideen

- Visueller Template-Builder für `content:list`-Karten ohne eigenen React-Code
- Preset-Marktplatz für reine Page Documents und Blockkonfigurationen
- Modulübergreifende Automationen mit typisierten Events
- Separater Worker-Prozess für Jobs externer Integrationen
- Signierte Exportpakete für Content Types, Inhalte und Medienreferenzen
