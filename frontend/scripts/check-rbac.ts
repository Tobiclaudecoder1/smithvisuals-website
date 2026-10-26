import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { firstAdminPath, permissionForAdminPath, normalizePermissions } from "../lib/admin/permissions";
import { normalizeRoleKey } from "../lib/admin/roles";

assert.equal(permissionForAdminPath("/admin/users/roles"), "roles.manage");
assert.equal(permissionForAdminPath("/admin/users/abc"), "users.manage");
assert.equal(permissionForAdminPath("/api/admin/page-builder/home"), "pages.manage");
assert.equal(permissionForAdminPath("/api/admin/appointments/slots"), "events.manage");
assert.equal(permissionForAdminPath("/admin/not-in-catalog"), "system.full");
assert.equal(permissionForAdminPath("/preview/component/hero"), "pages.manage");
assert.deepEqual(normalizePermissions(["pages.manage", "pages.manage", "fake"]), ["pages.manage"]);
assert.equal(normalizeRoleKey(" Redaktion Nord "), "redaktion-nord");
assert.equal(normalizeRoleKey("ADMIN"), "admin");
assert.equal(firstAdminPath(["pages.manage"]), "/admin/seiten");

function filesBelow(root: string, filename: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(root, entry.name);
    return entry.isDirectory() ? filesBelow(absolute, filename) : entry.name === filename ? [absolute] : [];
  });
}

const routePaths = [
  ...filesBelow(path.join(process.cwd(), "app/(admin)/admin"), "page.tsx").map((file) =>
    file.replace(path.join(process.cwd(), "app/(admin)"), "").replace(/\/page\.tsx$/, "").replace(/\[[^/]+\]/g, "x"),
  ),
  ...filesBelow(path.join(process.cwd(), "app/api/admin"), "route.ts").map((file) =>
    file.replace(path.join(process.cwd(), "app"), "").replace(/\/route\.ts$/, "").replace(/\[[^/]+\]/g, "x"),
  ),
];
const unmapped = routePaths.filter((route) => route !== "/admin/forbidden" && permissionForAdminPath(route) === "system.full");
assert.deepEqual(unmapped, [], `Admin-Routen ohne explizite Rechtezuordnung: ${unmapped.join(", ")}`);

console.log("check-rbac: ok");
