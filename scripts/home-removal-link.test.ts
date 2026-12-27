import { expect, test } from "bun:test";
import { LOCALES } from "../src/i18n/locales";
import { DOCS } from "../src/lib/links";
import { renderPage, useT } from "./render-page";

for (const locale of LOCALES) {
  test(`${locale.code} links the uninstall guide inside the removal paragraph`, async () => {
    const html = await renderPage("home", locale);
    const heading = useT(locale)("home.control.stop.title");
    const item = html.match(/<li\b[^>]*>.*?<\/li>/gs)?.find((li) => li.includes(`>${heading}</h3>`));
    const paragraph = item?.match(/<p\b[^>]*>(.*?)<\/p>/s)?.[1];
    const href = paragraph?.match(/<a href="([^"]+)">[^<]+<\/a>/)?.[1];
    expect([`${DOCS}/uninstall/`, `${DOCS}/${locale.code}/uninstall/`]).toContain(href ?? "");
  }, 300_000);
}
