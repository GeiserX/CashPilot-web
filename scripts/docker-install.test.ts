import { describe, expect, test } from "bun:test";
import { composeInstall, composeUrl } from "../src/lib/links";

// The Docker card links to the getting-started guide, which says the install
// "creates a cashpilot folder" and that later Compose commands run from it,
// as the README's install command does (mkdir -p cashpilot; cd cashpilot).
describe("Docker card install commands", () => {
  const lines = composeInstall("v3.7.0").split("\n");

  test("make and enter the cashpilot folder before the compose file is downloaded", () => {
    const enter = lines.findIndex((l) => /^mkdir -p cashpilot && cd cashpilot$/.test(l));
    const download = lines.findIndex((l) => l.startsWith("curl "));
    expect(enter).toBe(0);
    expect(download).toBeGreaterThan(enter);
  });

  test("still download the pinned release's compose file and start it", () => {
    expect(lines).toContain(`curl -fsSLO ${composeUrl("v3.7.0")}`);
    expect(lines.at(-1)).toBe("docker compose up -d");
  });
});
