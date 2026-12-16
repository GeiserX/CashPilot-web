import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// "A look inside" on a phone: the five screen choices sat in one row that
// scrolled sideways, so "Desktop app" and "Android companion" started off
// screen and a visitor had to find them by swiping. On a phone the choices
// have to wrap onto more lines, so that every one shows.
const tour = readFileSync(new URL("../src/components/Tour.astro", import.meta.url), "utf8");
const phone = tour.match(/@media \(max-width: 760px\) \{([\s\S]*?)\n  \}/)?.[1] ?? "";
const rule = (css: string, sel: string) => css.match(new RegExp(`${sel.replace(/[.]/g, "\\.")} \\{([^}]*)\\}`))?.[1] ?? "";

describe("tour: screen choices on a phone", () => {
  test("the tabs wrap everywhere", () => {
    expect(rule(tour, ".sw__tabs")).toMatch(/flex-wrap: wrap/);
  });
  test("no phone rule turns them back into a sideways scroller", () => {
    expect(phone).not.toBe("");
    expect(rule(phone, ".sw__tabs")).not.toMatch(/flex-wrap: nowrap/);
    expect(rule(phone, ".sw__tabs")).not.toMatch(/overflow-x: (auto|scroll)/);
  });
  test("on a phone a long name wraps inside its choice", () => {
    const label = rule(phone, ".sw__tabs label");
    expect(label).toMatch(/white-space: normal/);
    expect(label).toMatch(/max-inline-size: 100%/);
    expect(label).toMatch(/overflow-wrap: anywhere/);
  });
});
