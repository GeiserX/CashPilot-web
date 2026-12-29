import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { desktopPin, desktopRelease, desktopReleases, downloadsFor } from "../src/lib/links";
import { formatPins, hasDesktopFiles, parsePins, pickDesktopRelease, type GhRelease } from "./bump-pins";

const PINS_TEXT = readFileSync(new URL("../src/data/pins.json", import.meta.url), "utf8");

describe("desktop pin in pins.json", () => {
  const OLD = "GeiserX/CashPilot-Desktop";
  const NEW = "GeiserX/CashPilot";
  // The URLs the page builds for each repo the Desktop files may come from.
  const expected = (repoSlug: string, tag: string) => {
    const base = `https://github.com/${repoSlug}/releases/download/${tag}`;
    return {
      winInstaller: `${base}/CashPilot-Desktop-windows-amd64-setup.exe`,
      winPortable: `${base}/CashPilot-Desktop-windows-amd64.exe`,
      winArmInstaller: `${base}/CashPilot-Desktop-windows-arm64-setup.exe`,
      winArmPortable: `${base}/CashPilot-Desktop-windows-arm64.exe`,
      mac: `${base}/CashPilot-Desktop-darwin-arm64.zip`,
      macIntel: `${base}/CashPilot-Desktop-darwin-amd64.zip`,
      linux: `${base}/CashPilot-Desktop-linux-amd64.tar.gz`,
      linuxArm: `${base}/CashPilot-Desktop-linux-arm64.tar.gz`,
      sums: `${base}/CashPilot-Desktop-SHA256SUMS`,
      apk: "https://github.com/GeiserX/CashPilot-android/releases/download/v1.1.0/app-release.apk",
    };
  };
  // pins.json as it is committed, with its desktop line swapped for another.
  const withDesktopLine = (repoSlug: string, tag: string) =>
    PINS_TEXT.replace(/^ {2}"desktop": .*$/m, `  "desktop": { "repo": "${repoSlug}", "tag": "${tag}" },`);

  test("the default links follow whatever pins.json commits", () => {
    const committed = parsePins(PINS_TEXT).desktop;
    expect(desktopRelease).toEqual(committed);
    expect(downloadsFor(committed.tag, "v1.1.0")).toEqual(expected(committed.repo, committed.tag));
    expect(desktopReleases()).toBe(`https://github.com/${committed.repo}/releases`);
  });

  test("the repo in the pin decides where every Desktop link goes", () => {
    const pin = parsePins(withDesktopLine(OLD, "v2.3.0")).desktop;
    expect(pin).toEqual({ repo: OLD, tag: "v2.3.0" });
    expect(downloadsFor(pin.tag, "v1.1.0", pin.repo)).toEqual(expected(OLD, "v2.3.0"));
    expect(desktopReleases(pin.repo)).toBe(`https://github.com/${OLD}/releases`);
  });

  test("changing the one desktop line moves every Desktop link to GeiserX/CashPilot", () => {
    const before = parsePins(withDesktopLine(OLD, "v2.3.0"));
    const after = parsePins(withDesktopLine(NEW, "v4.0.0"));
    expect(after.desktop).toEqual({ repo: NEW, tag: "v4.0.0" });
    // Android and web pins are untouched by the edit.
    expect({ android: after.android, web: after.web }).toEqual({ android: before.android, web: before.web });

    const links = downloadsFor(after.desktop.tag, "v1.1.0", after.desktop.repo);
    expect(links).toEqual(expected(NEW, "v4.0.0"));
    for (const [k, url] of Object.entries(links)) if (k !== "apk") expect(url).not.toContain(`${OLD}/releases`);
    expect(desktopReleases(after.desktop.repo)).toBe(`https://github.com/${NEW}/releases`);
  });

  test("the committed file is in the format bump-pins writes, so a bump stays a one-line diff", () => {
    const committed = parsePins(PINS_TEXT);
    expect(formatPins(committed)).toBe(PINS_TEXT);
    // A target that always differs from the committed pin, whatever it is.
    const target = { repo: committed.desktop.repo === NEW ? OLD : NEW, tag: `${committed.desktop.tag}-next` };
    const bumped = formatPins({ ...committed, desktop: target });
    const old = PINS_TEXT.split("\n");
    const changed = bumped.split("\n").filter((l, i) => l !== old[i]);
    expect(changed).toEqual([`  "desktop": { "repo": "${target.repo}", "tag": "${target.tag}" },`]);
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
    "CashPilot-Desktop-SHA256SUMS",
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
