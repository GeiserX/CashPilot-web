import { afterEach, describe, expect, test } from "bun:test";
import pins from "../src/data/pins.json";
import { composeAssetUrl, fetchWebRelease } from "../src/data/fetch";
import { composeSumsUrl } from "../src/lib/links";

// Pages publishes the Docker card for the release fetchWebRelease picks, so it
// must hold the same SHA256SUMS check bump-pins holds before it pins a tag.
const api = "https://api.github.com/repos/GeiserX/CashPilot/releases";
const latest = "v9.9.0";
const compose = (tag: string) => `services:\n  ui:\n    image: drumsergio/cashpilot:${tag.slice(1)}\n`;
const sum = (text: string) => new Bun.CryptoHasher("sha256").update(text).digest("hex");
const release = (tag: string) => JSON.stringify({ tag_name: tag, published_at: "2026-12-01T00:00:00Z", assets: [{ name: "docker-compose.yml", size: 1 }, { name: "SHA256SUMS", size: 1 }] });
const realFetch = globalThis.fetch;

// Serves both releases; the latest one's SHA256SUMS body is the test's choice.
function serve(latestSums: string | null) {
  const files: Record<string, string> = {
    [`${api}/latest`]: release(latest),
    [`${api}/tags/${pins.web}`]: release(pins.web),
    [composeAssetUrl(latest)]: compose(latest),
    [composeAssetUrl(pins.web)]: compose(pins.web),
    [composeSumsUrl(pins.web)]: `${sum(compose(pins.web))}  docker-compose.yml\n`,
  };
  if (latestSums !== null) files[composeSumsUrl(latest)] = latestSums;
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    return url in files ? new Response(files[url]) : new Response("", { status: 404 });
  }) as typeof fetch;
}

afterEach(() => {
  globalThis.fetch = realFetch;
});

const pick = async () => {
  const logs: string[] = [];
  const { release, compose } = await fetchWebRelease((m) => logs.push(m));
  return { tag: release.tag, compose, logs };
};

describe("Pages publishes only a release whose compose file SHA256SUMS approves", () => {
  test("a latest release with a matching line is published", async () => {
    serve(`${sum(compose(latest))}  docker-compose.yml\n`);
    expect(await pick()).toEqual({ tag: latest, compose: compose(latest), logs: [] });
  });

  for (const [why, sums] of [
    ["no SHA256SUMS", null],
    ["no docker-compose.yml line", `${sum(compose(latest))}  other.yml\n`],
    ["a binary-marker line the install's grep rejects", `${sum(compose(latest))} *docker-compose.yml\n`],
    ["a well-formed line with another hash", `${"a".repeat(64)}  docker-compose.yml\n`],
  ] as const)
    test(`a latest release with ${why} falls back to the pinned tag`, async () => {
      serve(sums);
      const got = await pick();
      expect({ tag: got.tag, compose: got.compose }).toEqual({ tag: pins.web, compose: compose(pins.web) });
      expect(got.logs.join("\n")).toContain(`release web ${latest}`);
    });

  test("a pinned tag that fails the check fails the web release", async () => {
    serve(null);
    const pinnedSums = composeSumsUrl(pins.web);
    const inner = globalThis.fetch;
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input);
      return url === pinnedSums ? new Response(`${"b".repeat(64)}  docker-compose.yml\n`) : inner(input);
    }) as typeof fetch;
    const error = await fetchWebRelease(() => {}).then(() => null, (e: unknown) => e);
    expect(String(error)).toContain(`docker-compose.yml of ${pins.web} does not match its SHA256SUMS line`);
  });
});
