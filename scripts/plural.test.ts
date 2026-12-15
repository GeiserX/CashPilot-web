import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// The home page's service groups printed "Sensors · 1 services": one string,
// "{count} services", for every count. A count string now has a "One" sibling
// that the locale's plural rules pick for counts like 1.
// Loaded this way so each test below fails on its own when the helper is missing.
const plural: any = await import("../src/i18n/plural").catch(() => ({}));
const dict = (code: string) => JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), "utf8"));
const at = (d: any, key: string) => key.split(".").reduce((o, k) => o?.[k], d) as string | undefined;
const render = (code: string, key: string, n: number) =>
  at(dict(code), plural.pluralKey(code, key, n))!.replace("{count}", String(n));

describe("service counts on the home page", () => {
  test("one service reads as singular, more as plural", () => {
    expect(render("en", "home.categories.count", 1)).toBe("1 service");
    expect(render("en", "home.categories.count", 19)).toBe("19 services");
    expect(render("es", "home.categories.count", 1)).toBe("1 servicio");
    expect(render("de", "home.categories.count", 1)).toBe("1 Dienst");
    expect(render("fr", "home.categories.count", 1)).toBe("1 service");
  });

  test("the group list uses the plural-aware count", () => {
    const src = readFileSync(new URL("../src/components/HowItWorks.astro", import.meta.url), "utf8");
    expect(src.match(/t\.plural\("home\.categories\.count", c\.count\)/)?.[0]).toBe('t.plural("home.categories.count", c.count)');
  });

  for (const { code } of LOCALES)
    test(`${code} has a singular count string`, () => {
      expect(at(dict(code), "home.categories.countOne")).toContain("{count}");
    });
});
