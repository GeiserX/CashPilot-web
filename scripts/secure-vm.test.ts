import { afterEach, expect, test } from "bun:test";
import snapshot from "../src/data/snapshot.json";
import { fetchSecureVm } from "../src/data/fetch";
import { earnerT } from "../src/lib/earners-copy";

// The earner pages name the Desktop version that has the Secure VM, so the
// placements under that name have to be the ones of that version.
const overlay: Record<string, Record<string, string>> = {
  "v2.3.0": { grass: "guest:\n  macos: {}\n", uprock: "guest:\n  macos: {}\n" },
  main: { grass: "guest:\n  macos: {}\n  windows: {}\n", uprock: "guest:\n  refused: terms\n", later: "guest:\n  macos: {}\n" },
};
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("shows the placements of the version the label names, and keeps later refusals", async () => {
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    const ref = url.match(/\/git\/trees\/([^?]+)/)?.[1];
    if (ref) return Response.json({ tree: Object.keys(overlay[ref]!).map((s) => ({ path: `catalog-overlay/append/depin/${s}.yml` })) });
    const file = url.match(/CashPilot-Desktop\/([^/]+)\/catalog-overlay\/append\/depin\/(.+)\.yml$/);
    if (file) return new Response(overlay[file[1]!]![file[2]!]!);
    // The old Linux list, which no released version has.
    if (url.endsWith("/allow.go")) return new Response('var Slugs = []string{"earnfm"}');
    return new Response("", { status: 404 });
  }) as typeof fetch;
  const none = { linux: false, macos: false, windows: false, refused: null };
  expect(await fetchSecureVm()).toEqual({
    grass: { ...none, macos: true },
    uprock: { ...none, refused: "terms" },
  });
});

for (const code of ["en", "es"]) {
  test(`${code}: the label names 2.3.0`, () => expect(earnerT(code)("page.fact.secureVm")).toContain("2.3.0"));
}

test("the offline snapshot offers no Secure VM on Linux, which 2.3.0 does not have", () => {
  expect(Object.values(snapshot.secureVm).filter((v) => v.linux)).toEqual([]);
});
