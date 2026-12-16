import { expect, test } from "bun:test";
import { LOCALES } from "../src/i18n/locales";
import { DOCS } from "../src/lib/links";
import { renderPage, useT } from "./render-page";

for (const locale of LOCALES) {
  test(`${locale.code} links the ARM guide and puts prerequisites before Pi commands`, async () => {
    const html = await renderPage("docker", locale);
    const t = useT(locale);
    const pi = t("download.homelab.items.pi.title");
    const commands = t("download.homelab.items.pi.text");
    const row = html.match(/<tr\b[^>]*>.*?<\/tr>/gs)?.find((r) => r.includes(`>${pi}</a>`));
    const arm = row?.match(/<a href="([^"]+)"[^>]*>/)?.[1];
    expect([`${DOCS}/arm/`, `${DOCS}/${locale.code}/arm/`]).toContain(arm ?? "");
    const prereq = row?.match(/<a href="([^"]+\/getting-started\/#prerequisites)">[^<]+<\/a>/)?.[1];
    const path = "/getting-started/#prerequisites";
    expect([DOCS + path, `${DOCS}/${locale.code}${path}`]).toContain(prereq ?? "");
    expect(row!.indexOf(commands)).toBeGreaterThan(row!.indexOf(prereq!));
  }, 300_000);
}
