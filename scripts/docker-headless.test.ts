import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";
import * as links from "../src/lib/links";

// The compose file publishes the dashboard on 127.0.0.1 only
// (CASHPILOT_BIND_ADDR), so on a headless server or Pi "Open
// http://localhost:8080" works only through the SSH tunnel the
// getting-started guide gives. The Docker card must say so itself.
const docker = (code: string) =>
  JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), "utf8")).download.docker as Record<string, string>;

describe("Docker card on a headless server or Pi", () => {
  test("gives the guide's tunnel command and links the guide's section on it", () => {
    expect((links as Record<string, unknown>).sshTunnel).toBe("ssh -L 8080:localhost:8080 <server-address>");
    expect((links.docs as Record<string, unknown>).headlessAccess).toBe(`${links.DOCS}/getting-started/#2-open-the-dashboard`);
  });

  for (const { code } of LOCALES)
    test(`${code} says how to reach the dashboard from another computer`, () => {
      const line = docker(code).headless;
      expect(line).toBeString();
      expect(line).toContain("{cmd}");
      expect(line).toContain('href="{url}"');
    });
});
