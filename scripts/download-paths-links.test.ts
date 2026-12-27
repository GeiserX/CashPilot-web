import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// "Which one do I need?" on /download/ has three choices. "Server with Docker"
// and "Android companion" were links, but the recommended "Desktop app" was
// plain text, so it looked like the one choice you could not follow. Every
// heading has to link; the desktop one goes to the system picker on the same
// page, where the desktop downloads are.
const page = readFileSync(new URL("../src/components/DownloadPage.astro", import.meta.url), "utf8");

describe("download page: comparison headings", () => {
  test("every comparison heading is a link", () => {
    expect(page).toMatch(/<h3>\s*<a href=\{href\}>\{t\(`download\.paths\.\$\{k\}\.title`\)\}<\/a>/);
    expect(page).not.toMatch(/rec \? t\(`download\.paths\.\$\{k\}\.title`\)/);
  });
  test("the desktop heading goes to the system picker on this page", () => {
    expect(page).toMatch(/\["desktop", "#systems", true\]/);
    expect(page).toMatch(/<nav class="picker" id="systems"/);
  });
});
