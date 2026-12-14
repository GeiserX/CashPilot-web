import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { desktopPin, desktopRelease, desktopReleases, downloadsFor } from "../src/lib/links";
import { formatPins, hasDesktopFiles, parsePins, pickDesktopRelease, type GhRelease } from "./bump-pins";

const PINS_TEXT = readFileSync(new URL("../src/data/pins.json", import.meta.url), "utf8");

describe("desktop pin in pins.json", () => {
  test("the committed pin still serves every Desktop file from GeiserX/CashPilot-Desktop", () => {
    expect(desktopRelease.repo).toBe("GeiserX/CashPilot-Desktop");
    const tag = desktopRelease.tag;
    const base = `https://github.com/GeiserX/CashPilot-Desktop/releases/download/${tag}`;
    // The URLs the page built before the pin named its repo.
    expect(downloadsFor(tag, "v1.1.0")).toEqual({
      winInstaller: `${base}/CashPilot-Desktop-windows-amd64-setup.exe`,
      winPortable: `${base}/CashPilot-Desktop-windows-amd64.exe`,
      mac: `${base}/CashPilot-Desktop-darwin-arm64.zip`,
      linux: `${base}/CashPilot-Desktop-linux-amd64.tar.gz`,
      sums: `${base}/SHA256SUMS`,
      apk: "https://github.com/GeiserX/CashPilot-android/releases/download/v1.1.0/app-release.apk",
    });
    expect(desktopReleases()).toBe("https://github.com/GeiserX/CashPilot-Desktop/releases");
  });

  test("changing the one desktop line moves every Desktop link to GeiserX/CashPilot", () => {
    const lines = PINS_TEXT.split("\n");
    const i = lines.findIndex((l) => l.trimStart().startsWith('"desktop"'));
    lines[i] = '  "desktop": { "repo": "GeiserX/CashPilot", "tag": "v4.0.0" },';
    const flipped = parsePins(lines.join("\n"));
    expect(flipped.desktop).toEqual({ repo: "GeiserX/CashPilot", tag: "v4.0.0" });
    // Android and web pins are untouched by the edit.
    expect({ android: flipped.android, web: flipped.web }).toEqual({
      android: parsePins(PINS_TEXT).android,
      web: parsePins(PINS_TEXT).web,
    });

    const links = downloadsFor(flipped.desktop.tag, flipped.android, flipped.desktop.repo);
    const base = "https://github.com/GeiserX/CashPilot/releases/download/v4.0.0";
    expect(links.winInstaller).toBe(`${base}/CashPilot-Desktop-windows-amd64-setup.exe`);
    expect(links.winPortable).toBe(`${base}/CashPilot-Desktop-windows-amd64.exe`);
    expect(links.mac).toBe(`${base}/CashPilot-Desktop-darwin-arm64.zip`);
    expect(links.linux).toBe(`${base}/CashPilot-Desktop-linux-amd64.tar.gz`);
    expect(links.sums).toBe(`${base}/SHA256SUMS`);
    for (const [k, url] of Object.entries(links))
      if (k !== "apk") expect(url).not.toContain("CashPilot-Desktop/releases");
    expect(links.apk).toContain("/GeiserX/CashPilot-android/releases/download/");
    expect(desktopReleases(flipped.desktop.repo)).toBe("https://github.com/GeiserX/CashPilot/releases");
  });

  test("the committed file is in the format bump-pins writes, so a bump stays a one-line diff", () => {
    expect(formatPins(parsePins(PINS_TEXT))).toBe(PINS_TEXT);
    const bumped = formatPins({ ...parsePins(PINS_TEXT), desktop: { repo: "GeiserX/CashPilot", tag: "v4.0.1" } });
    const changed = bumped.split("\n").filter((l, i) => l !== PINS_TEXT.split("\n")[i]);
    expect(changed).toEqual(['  "desktop": { "repo": "GeiserX/CashPilot", "tag": "v4.0.1" },']);
  });

  test("a malformed desktop entry fails instead of building broken links", () => {
    expect(() => desktopPin({ desktop: "v2.3.0" })).toThrow();
    expect(() => desktopPin({ desktop: { repo: "CashPilot", tag: "v4.0.0" } })).toThrow();
    expect(() => desktopPin({ desktop: { repo: "GeiserX/CashPilot", tag: "" } })).toThrow();
    expect(() => parsePins('{"desktop":{"repo":"GeiserX/CashPilot","tag":"v4.0.0"},"web":"v3.6.0"}')).toThrow();
  });
});

describe("bump-pins picks only a release with Desktop files", () => {
  const asset = (name: string) => ({ name });
  const desktopAssets = [
    "CashPilot-Desktop-windows-amd64-setup.exe",
    "CashPilot-Desktop-windows-amd64.exe",
    "CashPilot-Desktop-darwin-arm64.zip",
    "CashPilot-Desktop-linux-amd64.tar.gz",
    "SHA256SUMS",
  ].map(asset);
  const server371: GhRelease = {
    tag_name: "v3.7.1",
    published_at: "2027-01-20T10:00:00Z",
    assets: [asset("docker-compose.yml"), asset("SHA256SUMS")],
  };
  const v400: GhRelease = { tag_name: "v4.0.0", published_at: "2027-01-10T10:00:00Z", assets: desktopAssets };
  const v361: GhRelease = { tag_name: "v3.6.1", published_at: "2026-12-01T10:00:00Z", assets: [asset("docker-compose.yml")] };

  test("a server-only release that is GitHub's latest is skipped", () => {
    // Control: GitHub's latest here is the server-only release, so a pick
    // without the guard lands on a tag with no Desktop file.
    expect(hasDesktopFiles(server371)).toBe(false);
    expect(pickDesktopRelease(server371, [server371, v400, v361])?.tag_name).toBe("v4.0.0");
  });

  test("drafts and prereleases are never picked", () => {
    const draft: GhRelease = { ...v400, tag_name: "v4.1.0", draft: true, published_at: "2027-02-01T10:00:00Z" };
    const rc: GhRelease = { ...v400, tag_name: "v4.1.0-rc.1", prerelease: true, published_at: "2027-02-02T10:00:00Z" };
    expect(pickDesktopRelease(server371, [rc, draft, server371, v400])?.tag_name).toBe("v4.0.0");
  });

  test("no release with a Desktop file gives null, so bump-pins fails that repo instead of pinning a server tag", () => {
    expect(pickDesktopRelease(server371, [server371, v361])).toBeNull();
  });

  test("today's GeiserX/CashPilot-Desktop path: the latest release is used as is", () => {
    const desktop230: GhRelease = { tag_name: "v2.3.0", published_at: "2026-11-01T10:00:00Z", assets: desktopAssets };
    expect(pickDesktopRelease(desktop230, [])?.tag_name).toBe("v2.3.0");
  });

  test("a release with only some Desktop files is still picked, so its missing files fail the URL check", () => {
    const partial: GhRelease = { tag_name: "v4.0.2", published_at: "2027-02-01T10:00:00Z", assets: [asset("CashPilot-Desktop-darwin-arm64.zip")] };
    expect(pickDesktopRelease(partial, [partial, v400])?.tag_name).toBe("v4.0.2");
  });
});
