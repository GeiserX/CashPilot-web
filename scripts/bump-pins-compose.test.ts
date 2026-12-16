import { afterEach, describe, expect, test } from "bun:test";
import { composeSumsUrl, composeUrl } from "../src/lib/links";
import { linkedUrls } from "./bump-pins";

const tag = "v9.9.9";
const compose = "services:\n  ui:\n    image: drumsergio/cashpilot:9.9.9\n  worker:\n    image: drumsergio/cashpilot-worker:9.9.9\n";
const sum = new Bun.CryptoHasher("sha256").update(compose).digest("hex");
const realFetch = globalThis.fetch;

// Serve the release files bump-pins reads; any other URL is a 404.
function serve(files: Record<string, string>) {
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    return url in files ? new Response(files[url]) : new Response("", { status: 404 });
  }) as typeof fetch;
}

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("bump-pins checks the SHA256SUMS the Docker card downloads", () => {
  test("a release whose SHA256SUMS lists docker-compose.yml passes, and the sums URL is checked", async () => {
    serve({ [composeUrl(tag)]: compose, [composeSumsUrl(tag)]: `${sum}  docker-compose.yml\n` });
    const { urls, problems } = await linkedUrls("web", tag, "GeiserX/CashPilot");
    expect(problems).toEqual([]);
    expect(urls).toContain(composeSumsUrl(tag));
  });

  test("a release with no docker-compose.yml line in SHA256SUMS is not pinned", async () => {
    serve({ [composeUrl(tag)]: compose, [composeSumsUrl(tag)]: `${sum}  something-else.yml\n` });
    const { problems } = await linkedUrls("web", tag, "GeiserX/CashPilot");
    expect(problems.join("\n")).toContain("SHA256SUMS of v9.9.9 has no docker-compose.yml line");
  });

  test("a line the install command's grep would reject (binary marker) is not pinned", async () => {
    serve({ [composeUrl(tag)]: compose, [composeSumsUrl(tag)]: `${sum} *docker-compose.yml\n` });
    const { problems } = await linkedUrls("web", tag, "GeiserX/CashPilot");
    expect(problems.join("\n")).toContain("has no docker-compose.yml line");
  });

  test("a well-formed line whose hash does not match the compose bytes is not pinned", async () => {
    serve({ [composeUrl(tag)]: compose, [composeSumsUrl(tag)]: `${"a".repeat(64)}  docker-compose.yml\n` });
    const { problems } = await linkedUrls("web", tag, "GeiserX/CashPilot");
    expect(problems.join("\n")).toContain("docker-compose.yml of v9.9.9 does not match its SHA256SUMS line");
  });

  test("one bad line among matching ones fails, as sha256sum -c would", async () => {
    serve({ [composeUrl(tag)]: compose, [composeSumsUrl(tag)]: `${sum}  docker-compose.yml\n${"b".repeat(64)}  docker-compose.yml\n` });
    const { problems } = await linkedUrls("web", tag, "GeiserX/CashPilot");
    expect(problems.join("\n")).toContain("does not match its SHA256SUMS line");
  });

  test("a release with no SHA256SUMS at all is not pinned", async () => {
    serve({ [composeUrl(tag)]: compose });
    const error = await linkedUrls("web", tag, "GeiserX/CashPilot").then(() => null, (e: unknown) => e);
    expect(String(error)).toContain(`404 ${composeSumsUrl(tag)}`);
  });
});
