import { createHash } from "node:crypto";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// The "Several machines" row asked for "Two or more machines with Docker". A
// computer with the desktop app can join the same dashboard with the Add a box
// block (docs/fleet.md in GeiserX/CashPilot), so the row has to say so, and
// every translation has to follow the new English.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const all = Object.fromEntries(
  LOCALES.map(({ code }) => [code, JSON.parse(read(`../src/i18n/${code}.json`)).download.homelab.items.fleet.tools as string]),
);
const stamps = Object.fromEntries(
  LOCALES.filter((l) => l.code !== "en").map(({ code }) => [code, JSON.parse(read(`../i18n/source-hashes/${code}.json`))]),
);
const tools = (code: string) => all[code]!;
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 12);

describe("download page: several machines", () => {
  test("the row says the other machines can use the desktop app", () => {
    expect(tools("en")).toMatch(/desktop app/i);
    expect(tools("en")).toMatch(/Docker/);
  });

  for (const { code } of LOCALES.filter((l) => l.code !== "en"))
    test(`${code}: the translation was made from the current English`, () => {
      expect(stamps[code]["download.homelab.items.fleet.tools"]).toBe(hash(tools("en")));
      expect(tools(code)).not.toBe(tools("en"));
    });
});
