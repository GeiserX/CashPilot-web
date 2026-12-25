import { afterEach, describe, expect, test } from "bun:test";
import pins from "../src/data/pins.json";
import { fetchAndroidRelease } from "../src/data/fetch";
import { downloadsFor } from "../src/lib/links";

// The Android page offered 1.2.0 after 1.3.0, 1.3.1 and 1.3.2 were out, because
// each version waited for a PR. Pages now publishes the release this picks.
const api = "https://api.github.com/repos/GeiserX/CashPilot-android/releases";
const apk = { name: "app-release.apk", size: 14_000_000, state: "uploaded" };
const release = (tag: string, day: number, extra: object = {}) => ({
  tag_name: tag,
  draft: false,
  prerelease: false,
  published_at: `2027-01-0${day}T00:00:00Z`,
  assets: [{ name: "app-release.aab", size: 1, state: "uploaded" }, apk],
  ...extra,
});
const stable = release("v9.1.0", 2);
const realFetch = globalThis.fetch;

/** Serves the release list, the pinned release, and every APK unless apkStatus says otherwise. */
function serve(list: () => Response, apkStatus = 200) {
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.startsWith(`${api}?`)) return list();
    if (url === `${api}/tags/${pins.android}`) return Response.json(release(pins.android, 1));
    if (url.endsWith("/app-release.apk")) return new Response(null, { status: apkStatus });
    return new Response("", { status: 404 });
  }) as typeof fetch;
}

afterEach(() => {
  globalThis.fetch = realFetch;
});

const pick = async () => {
  const logs: string[] = [];
  const release = await fetchAndroidRelease((m) => logs.push(m));
  return { release, logs };
};

describe("the Android download follows the newest stable release with the APK", () => {
  test("the newest release is used for the version, the size and the link, in any list order", async () => {
    serve(() => Response.json([release("v9.0.0", 1), stable]));
    const { release: got, logs } = await pick();
    expect(got.tag).toBe("v9.1.0");
    expect(got.assets).toContainEqual({ name: apk.name, size: apk.size });
    expect(downloadsFor("v0.0.0", got.tag).apk).toBe("https://github.com/GeiserX/CashPilot-android/releases/download/v9.1.0/app-release.apk");
    expect(logs).toEqual([]);
  });

  for (const [why, extra] of [
    ["prerelease", { prerelease: true }],
    ["draft", { draft: true }],
    ["release without the APK", { assets: [{ name: "app-release.aab", size: 1, state: "uploaded" }] }],
    ["release whose APK is still uploading", { assets: [{ ...apk, state: "starter" }] }],
    ["release with an empty APK", { assets: [{ ...apk, size: 0 }] }],
    ["release with an odd tag", { tag_name: "nightly" }],
  ] as const)
    test(`a newer ${why} is ignored`, async () => {
      serve(() => Response.json([release("v9.2.0", 3, extra), stable]));
      expect((await pick()).release.tag).toBe("v9.1.0");
    });

  for (const [why, list] of [
    ["an API error", () => new Response("", { status: 403 })],
    ["a network failure", () => { throw new Error("offline"); }],
    ["a body that is not JSON", () => new Response("<html>")],
    ["an answer that is not a list", () => Response.json({ message: "rate limit" })],
    ["a list with broken entries", () => Response.json([null, {}, { tag_name: "v9.3.0" }])],
    ["no usable release", () => Response.json([])],
  ] as [string, () => Response][])
    test(`${why} falls back to the pinned tag`, async () => {
      serve(list);
      const { release: got, logs } = await pick();
      expect(got.tag).toBe(pins.android);
      expect(got.assets).toContainEqual({ name: apk.name, size: apk.size });
      expect(logs.join("\n")).toContain(`using the pinned ${pins.android}`);
    });

  test("an APK whose public URL does not answer falls back to the pinned tag", async () => {
    serve(() => Response.json([stable]), 404);
    const { release: got, logs } = await pick();
    expect(got.tag).toBe(pins.android);
    expect(logs.join("\n")).toContain("404");
  });

  test("with GitHub fully down the pinned tag still gives a whole link, only without a size", async () => {
    globalThis.fetch = (async () => { throw new Error("offline"); }) as unknown as typeof fetch;
    const { release: got } = await pick();
    expect(got).toEqual({ tag: pins.android, publishedAt: "", assets: [] });
    expect(downloadsFor("v0.0.0", got.tag).apk).toBe(`https://github.com/GeiserX/CashPilot-android/releases/download/${pins.android}/app-release.apk`);
  });
});
