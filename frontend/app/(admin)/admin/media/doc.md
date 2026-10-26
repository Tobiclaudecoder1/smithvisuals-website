# Admin: Media Library

- **Datei:** `app/(admin)/admin/media/page.tsx`
- **URL:** `/admin/media`
- **Verwaltet:** **Keine DB-Tabelle** — MinIO-Bucket `frontend` (`FRONTEND_MEDIA_BUCKET`, `lib/storage/media.ts`), angesprochen über `@aws-sdk/client-s3` in `lib/storage/object-store.ts` (Path-Style).
- **Speist öffentliche Seite(n):** Liefert Public-URLs für Bilder/Videos, die in Blog, Seiten, Page-Builder etc. referenziert werden (als gespeicherte URLs, keine Tabellenbindung).

## Lesen/Schreiben
| Aktion | Tabelle/Store | Funktion/Store (Datei) |
|---|---|---|
| Bucket auflisten (Ordner/Dateien) | Bucket `frontend` | `GET /api/admin/media/list` (`app/api/admin/media/list/route.ts`) |
| Datei hochladen | Bucket `frontend` | `POST /api/admin/media/upload` (`uploadObject`, `lib/storage/object-store.ts`) |
| Ordner anlegen | Bucket `frontend` | `/api/admin/media/folder` (Marker-Objekt `.folder`) |
| Datei/Ordner löschen | Bucket `frontend` | `/api/admin/media/delete` |
| Public-URL bilden | Bucket `frontend` | `getPublicUrl(path, bucket)` (`lib/storage/media.ts`) — baut die URL aus `NEXT_PUBLIC_S3_PUBLIC_ENDPOINT` |

## Auth
- Die Page selbst ruft keinen Guard auf — sie liegt unter `app/(admin)/layout.tsx`, das `requireAdminAccess()` erzwingt (Login **und** Rolle `admin`).
- **Alle vier** Media-API-Routen prüfen selbst per `requireAdminApiAuth()` — das ist eine echte Rollenprüfung (`auth_user.role === "admin"`), nicht nur „eingeloggt". Ein Layout guarded keine Route-Handler, deshalb steht der Guard in jeder Route.

## Hinweise / Fallen
- Bucket-Name konfigurierbar über `NEXT_PUBLIC_FRONTEND_MEDIA_BUCKET` / `NEXT_PUBLIC_PAGEBUILDER_MEDIA_BUCKET`, Default `frontend`.
- Ordner werden über einen Marker `.folder` (`STORAGE_FOLDER_MARKER_FILENAME`) realisiert; Listing blendet diesen aus (`isStorageFolderMarker`).
- Reines Storage-Feature: **keine** `revalidateTag`/DB-Cache-Invalidierung.
- Upload-Limit sitzt in `lib/storage/object-store.ts` (`BUCKET_MAX_BYTES`) — es gibt kein serverseitiges Bucket-Limit wie `file_size_limit` früher.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
