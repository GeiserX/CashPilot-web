import { expect, test } from "bun:test";
import { LOCALES } from "../src/i18n/locales";
import { DOCS } from "../src/lib/links";
import { renderPage } from "./render-page";

for (const locale of LOCALES) {
  test(`${locale.code} shows the tunnel and guide under Docker step 3`, async () => {
    const html = await renderPage("docker", locale);
    const steps = html.match(/<ol class="cmd-steps\b[^>]*>(.*?)<\/ol>/s)?.[1];
    const step = steps?.split("</li>")[2];
    expect(step).toContain("<code>http://localhost:8080</code>");
    expect(step).toContain('<code dir="ltr">ssh -L 8080:localhost:8080 user@server.example</code>');
    expect(step).toContain('<code dir="ltr">user@server.example</code>');
    const guide = step?.match(/<a href="([^"]+)">[^<]+<\/a>/)?.[1];
    const path = "/getting-started/#2-open-the-dashboard";
    expect([DOCS + path, `${DOCS}/${locale.code}${path}`]).toContain(guide ?? "");
    expect(step).not.toContain("{cmd}");
  }, 300_000);
}
