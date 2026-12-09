import { describe, expect, test } from "bun:test";
import { seriesMismatch } from "../src/data/fetch";

describe("seriesMismatch", () => {
  test("accepts the series tag and its patch tags", () => {
    expect(seriesMismatch("v3.6.0", "drumsergio/cashpilot:3.6")).toBeNull();
    expect(seriesMismatch("v3.6.2", "drumsergio/cashpilot-worker:3.6.2")).toBeNull();
  });

  test("rejects an image from another series", () => {
    expect(seriesMismatch("v3.6.0", "drumsergio/cashpilot:3.5")).toContain("not from the 3.6 series");
    expect(seriesMismatch("v3.6.0", "drumsergio/cashpilot:3.60")).toContain("not from the 3.6 series");
  });

  test("reads the tag of a digest-pinned image", () => {
    const digest = "@sha256:" + "a".repeat(64);
    expect(seriesMismatch("v3.6.0", `drumsergio/cashpilot:3.6${digest}`)).toBeNull();
    expect(seriesMismatch("v3.6.0", `drumsergio/cashpilot:3.5${digest}`)).toContain("not from the 3.6 series");
  });

  test("rejects a release tag that is not a version", () => {
    expect(seriesMismatch("nightly", "drumsergio/cashpilot:3.6")).toContain("is not a version");
  });
});
