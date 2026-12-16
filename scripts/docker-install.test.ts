import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { composeInstall, composeTokenCmd, composeUrl } from "../src/lib/links";

const tag = "v3.7.0";
const asset = "test compose file\n";
const checksum = new Bun.CryptoHasher("sha256").update(asset).digest("hex");
const launch = "docker compose -f docker-compose.yml up -d --pull missing";

// Execute the pasted block with real shell control flow and checksum utilities.
// Neither the network nor Docker is used.
function install(options: { fail?: "mkdir" | "manifest" | "download" | "checksum"; existing?: string; link?: boolean } = {}) {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), "cashpilot-install-")));
  const folder = join(cwd, "cashpilot");
  const file = join(folder, "docker-compose.yml");
  try {
    if (options.fail === "mkdir") writeFileSync(folder, "occupied");
    if (options.existing || options.link) {
      mkdirSync(folder);
      if (options.link) symlinkSync("missing", file);
      else writeFileSync(file, options.existing!);
    }
    const script = `
      curl() {
        while [ "$1" != "-o" ] && [ "$#" -gt 0 ]; do url=$1; shift; done
        echo "curl $url" >> "$calls"
        case "$url" in
          */SHA256SUMS)
            [ "$fail" != manifest ] && printf '%s  docker-compose.yml\\n' "$checksum" > "$2" ;;
          */docker-compose.yml)
            printf '%s' "$asset" > "$2" && [ "$fail" != download ] ;;
          *) return 1 ;;
        esac
      }
      docker() {
        echo "docker $*" >> "$calls"
        [ "$PWD" = "$folder" ]
      }
      ${composeInstall(tag)}
    `;
    const calls = join(cwd, "calls");
    writeFileSync(calls, "");
    const result = Bun.spawnSync(["sh", "-c", script], {
      cwd,
      env: { ...process.env, calls, folder, checksum, fail: options.fail ?? "", asset: options.fail === "checksum" ? "bad" : asset },
    });
    return {
      status: result.exitCode,
      calls: readFileSync(calls, "utf8").trim().split("\n").filter(Boolean),
      contents: existsSync(file) ? readFileSync(file, "utf8") : undefined,
    };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

describe("Docker card install commands", () => {
  // Allow for filesystem and checksum process startup on slow volumes.
  const shellTimeout = 30_000;
  const download = `curl ${composeUrl(tag)}`;
  const manifest = download.replace("docker-compose.yml", "SHA256SUMS");

  test("checks the pinned asset and starts it inside cashpilot", () => {
    expect(install()).toEqual({ status: 0, calls: [manifest, download, launch], contents: asset });
  }, shellTimeout);

  test("failed mkdir stops before curl and Compose", () => {
    const result = install({ fail: "mkdir" });
    expect(result.status).not.toBe(0);
    expect(result.calls).toEqual([]);
  }, shellTimeout);

  for (const fail of ["manifest", "download", "checksum"] as const)
    test(`failed ${fail} leaves no compose file and never starts Docker`, () => {
      const result = install({ fail });
      expect(result.status).not.toBe(0);
      expect(result.calls).toEqual(fail === "manifest" ? [manifest] : [manifest, download]);
      expect(result.contents).toBeUndefined();
    }, shellTimeout);

  test("checks an existing file without replacing it", () => {
    expect(install({ existing: asset })).toEqual({ status: 0, calls: [manifest, launch], contents: asset });
    const changed = install({ existing: "my configuration" });
    expect(changed.status).not.toBe(0);
    expect(changed.contents).toBe("my configuration");
    expect(changed.calls).toEqual([manifest]);
  }, shellTimeout);

  test("rejects a dangling symlink", () => {
    const result = install({ link: true });
    expect(result.status).not.toBe(0);
    expect(result.calls).toEqual([manifest]);
  }, shellTimeout);

  test("the setup-token command reads the same compose file the install launched", () => {
    expect(launch).toContain("docker compose -f docker-compose.yml ");
    expect(composeTokenCmd.startsWith("docker compose -f docker-compose.yml logs cashpilot-ui ")).toBe(true);
  });
});
