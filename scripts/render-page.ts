import { plugin } from "bun";
import { transform } from "@astrojs/compiler-rs";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { readFileSync } from "node:fs";
import { LOCALES } from "../src/i18n/locales";

// Bun has no Vite locale glob. Supply the same eager dictionaries, keeping the
// real translator, component expressions and HTML rendering in the test.
plugin({
  name: "astro-test",
  setup(build) {
    build.onLoad({ filter: /\/src\/i18n\/index\.ts$/ }, ({ path }) => {
      const entries = LOCALES.map(({ code }) => `"./${code}.json": require("./${code}.json")`);
      return { contents: `import.meta.glob = () => ({${entries.join(",")}});\n` + readFileSync(path, "utf8"), loader: "ts" };
    });
    build.onLoad({ filter: /.*/, namespace: "astro" }, () => ({
      exports: { getImage: ({ src }: { src: string }) => ({ src }) }, loader: "object",
    }));
    build.onLoad({ filter: /\.astro$/ }, ({ path }) => {
      // Keep the templates under test. Only pass slots through the surrounding layout and widgets.
      const source = /\/(DownloadPage|index|HowItWorks)\.astro$/.test(path)
        ? readFileSync(path, "utf8")
        : "<slot />";
      const { code } = transform(source, {
        filename: path, internalURL: "astro/compiler-runtime",
        inlineComponentAssets: true, resolvePath: (id) => id,
      });
      return { contents: code, loader: "js" };
    });
  },
});

const { useT } = await import("../src/i18n");
const renderer = await AstroContainer.create();
export { useT };

export async function renderPage(page: "docker" | "home", locale: (typeof LOCALES)[number]) {
  const previous = process.env.CASHPILOT_OFFLINE;
  process.env.CASHPILOT_OFFLINE = "1";
  try {
    const { default: component } = page === "docker"
      ? await import("../src/components/DownloadPage.astro")
      : await import("../src/pages/[...locale]/index.astro");
    return await renderer.renderToString(component, {
      props: { t: useT(locale), os: "docker" }, params: { locale: locale.path },
    });
  } finally {
    if (previous === undefined) delete process.env.CASHPILOT_OFFLINE;
    else process.env.CASHPILOT_OFFLINE = previous;
  }
}
