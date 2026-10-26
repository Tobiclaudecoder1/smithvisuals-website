/**
 * Regression check for the two properties an IP-keyed rate limit depends on:
 *
 *  1. The client IP is taken by counting back from the RIGHT of the
 *     X-Forwarded-For chain past the hops we put there — never the leftmost
 *     value, which the client writes and can forge.
 *  2. It NEVER collapses honest clients into one shared bucket. An empty
 *     trusted-proxy list used to resolve every chained request to nothing, so
 *     behind a CDN → nginx every visitor landed in the same bucket and three
 *     requests took every public form offline site-wide.
 *
 * Run: npm run check:client-ip
 */
import assert from "node:assert/strict";
import { getIp } from "better-auth/api";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

async function main() {
// Imported after loadProjectEnv(): lib/db/client.ts opens the pool on import.
const { clientIpFromHeaders, TRUSTED_PROXIES } = await import(
  "../lib/security/rate-limit"
);

const resolve = (xff: string) =>
  clientIpFromHeaders(new Headers({ "x-forwarded-for": xff }));

// --- 1. the chain walk -----------------------------------------------------

// No proxy: Next fills the header from the socket, one entry, used as is.
assert.equal(resolve("203.0.113.7"), "203.0.113.7");

// One proxy on a private network appends the address it actually saw, so the
// real client is the rightmost entry and the client's own claim is ignored.
assert.equal(resolve("1.1.1.1, 203.0.113.7"), "203.0.113.7");
assert.equal(resolve("evil, 10.0.0.1, 203.0.113.7"), "203.0.113.7");

// CDN → nginx: nginx is trusted, the CDN edge is not → bucket per CDN PoP.
// (Add the CDN ranges to TRUSTED_PROXY to get a bucket per client.)
assert.equal(resolve("1.1.1.1, 198.51.100.9, 10.0.0.5"), "198.51.100.9");

// --- 2. no shared bucket ---------------------------------------------------

// THE BUG: two honest clients behind the same two-hop proxy must not share one
// bucket. With trustedProxies empty better-auth resolves both to null, which the
// callers turned into the single literal bucket "unknown".
const a = resolve("1.1.1.1, 198.51.100.9, 10.0.0.5");
const b = resolve("2.2.2.2, 198.51.100.10, 10.0.0.5");
assert.notEqual(a, b);
assert.equal(getIp(new Headers({ "x-forwarded-for": "1.1.1.1, 10.0.0.5" }), {
  advanced: { ipAddress: { trustedProxies: [] } },
}), null); // <- what the old default did

// All hops trusted (an all-private LAN install): fall back to the leftmost
// entry, so clients still get distinct buckets instead of one shared one.
assert.equal(resolve("192.168.1.20, 10.0.0.5"), "192.168.1.20");

// Nothing usable at all is the only case that may share a bucket.
assert.equal(clientIpFromHeaders(new Headers()), "unknown");

// The default must not be empty — that is the collapse asserted against above.
assert.ok(TRUSTED_PROXIES.length > 0, "TRUSTED_PROXIES must never be empty");

console.log("client IP derivation OK (chain walk + no shared bucket)");
}

main().then(() => process.exit(0));
