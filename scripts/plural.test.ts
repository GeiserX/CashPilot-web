import { expect, test } from "bun:test";
import { LOCALES } from "../src/i18n/locales";
import { renderPage, useT } from "./render-page";

for (const locale of LOCALES) {
  test(`${locale.code} renders the Sensors and bandwidth service counts`, async () => {
    const html = await renderPage("home", locale);
    const t = useT(locale);
    const rows = html.match(/<li class="index__row\b[^>]*>.*?<\/li>/gs) ?? [];
    function countFor(key: string) {
      const name = t(`home.categories.${key}.name`);
      const row = rows.find((li) => li.includes(`>${name}</span>`));
      return row?.match(/<span class="index__count\b[^>]*>([^<]+)<\/span>/)?.[1];
    }
    // The offline catalog has one sensor service and 19 bandwidth services.
    const counts = [countFor("sensors"), countFor("bandwidth")];
    const numbers = new Intl.NumberFormat(locale.code);
    expect(counts).toEqual([
      t("home.categories.countOne", { count: numbers.format(1) }),
      t("home.categories.count", { count: numbers.format(19) }),
    ]);
    if (locale.code === "en") expect(counts).toEqual(["1 service", "19 services"]);
    if (locale.code === "ar") expect(counts).toEqual([1, 19].map((n) => `عدد الخدمات: ${numbers.format(n)}`));
    if (locale.code === "ja") expect(counts).toEqual(["1 サービス", "19 サービス"]);
  }, 300_000);
}
