// The security page shows a verified date only for a control whose stamp is
// valid and passed. Everything else must yield no date, never a guess.
import { afterEach, expect, test } from "bun:test";

const realFetch = globalThis.fetch;
const offline = process.env.CASHPILOT_OFFLINE;
afterEach(() => {
  globalThis.fetch = realFetch;
  if (offline === undefined) delete process.env.CASHPILOT_OFFLINE;
  else process.env.CASHPILOT_OFFLINE = offline;
});

// The module caches its one fetch, so each case loads a fresh copy.
let copy = 0;
async function stampsFrom(res: () => Response) {
  delete process.env.CASHPILOT_OFFLINE;
  globalThis.fetch = (async () => res()) as unknown as typeof fetch;
  const mod = (await import(`../src/data/verified.ts?copy=${copy++}`)) as typeof import("../src/data/verified");
  return mod.getVerifiedStamps();
}
const good = { test_ids: ["t"], passed: true, verified_at: "2026-12-25", commit: "abc" };

test("keeps a valid stamp and drops failed or malformed ones", async () => {
  const stamps = await stampsFrom(() =>
    Response.json({ lan_fence: good, socket_proxy: { ...good, passed: false }, digest_pinning: { ...good, verified_at: "soon" } }),
  );
  expect(Object.keys(stamps)).toEqual(["lan_fence"]);
  expect(stamps.lan_fence?.verified_at).toBe("2026-12-25");
});

test("a missing or broken stamp file gives no dates", async () => {
  expect(await stampsFrom(() => new Response("<!doctype html>", { status: 404 }))).toEqual({});
  expect(await stampsFrom(() => new Response("<!doctype html>"))).toEqual({});
});
