import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// The VPS page lists the miners that accept a VPS (Kryptex Pool, XMRig).
// "Read the host's terms" says many hosts forbid mining on a VPS, so a reader
// has to meet that restriction before the list of services it restricts, not
// after it.
const page = readFileSync(new URL("../src/pages/[...locale]/vps.astro", import.meta.url), "utf8");
const at = (id: string) => {
  const i = page.indexOf(`<section aria-labelledby="${id}">`);
  expect(i).toBeGreaterThan(-1);
  return i;
};

describe("VPS page: host restrictions", () => {
  test("the host's terms come before the services that accept a VPS", () => {
    expect(at("h-terms")).toBeLessThan(at("h-services"));
  });
  test("the host's terms still come after the hosts table they refer to", () => {
    expect(at("h-hosts")).toBeLessThan(at("h-terms"));
  });
});
