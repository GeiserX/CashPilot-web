import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";

// The download page has to tell a visitor which Linux file fits the computer,
// what the desktop app asks of them, and where the Mac app belongs.
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const locales = readdirSync(new URL("../src/i18n/", import.meta.url)).filter((f) => f.endsWith(".json"));
const download = (file: string) => JSON.parse(read(`src/i18n/${file}`)).download;

describe("download page help", () => {
  test("covers all 20 languages", () => expect(locales.length).toBe(20));

  for (const file of locales) {
    test(`${file}: says how to pick the Linux file`, () => {
      const arch: string = download(file).linux.arch;
      expect(arch).toMatch(/<code>uname -m<\/code>.*<code>x86_64<\/code>.*x86_64.*<code>aarch64<\/code>.*Arm64/);
    });

    test(`${file}: says that the desktop app needs Docker or Podman, and Linux the terminal`, () => {
      const { desktop, android } = download(file).paths;
      expect(desktop.skills).not.toBe(android.skills);
      expect(desktop.skills).toMatch(/Docker.*Podman/);
      expect(desktop.skills).toContain("Linu");
    });
  }

  test("English says that either runtime will do, and that Linux needs a terminal", () => {
    expect(download("en.json").paths.desktop.skills).toMatch(/^Install Docker or Podman if .*neither.*Linux.*terminal/);
  });

  test("English says to move the Mac app to the Applications folder", () => {
    expect(download("en.json").macos.requires).toContain("Applications folder");
  });

  test("the page renders the Linux line as HTML, so the command shows as code", () => {
    expect(read("src/components/DownloadPage.astro")).toContain('set:html={t("download.linux.arch")}');
  });

  test("the footer sends people to the download page, not to the archived repository", () => {
    const footer = read("src/components/Footer.astro");
    expect(footer).toContain('<a href={t.href("/download/")}>{t("footer.desktop")}</a>');
    expect(footer).not.toContain("repo.desktop");
  });
});
