// Fetches the CI-written security control verification stamp published by
// GeiserX/CashPilot at build time. If the fetch fails, times out, or returns a
// non-200 status (e.g. before the first deploy or during offline builds), it
// returns an empty map, and the page says only that CI enforces the control,
// never a date it does not have.

export const VERIFIED_STAMP_URL = "https://geiserx.github.io/CashPilot/verified.json";
const TIMEOUT_MS = 10_000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface VerifiedControl {
  test_ids: string[];
  passed: boolean;
  verified_at: string;
  commit: string;
}

export type VerifiedStamps = Record<string, VerifiedControl>;

let cached: Promise<VerifiedStamps> | undefined;

async function fetchVerifiedStamps(): Promise<VerifiedStamps> {
  if (process.env.CASHPILOT_OFFLINE === "1") {
    return {};
  }
  try {
    const res = await fetch(VERIFIED_STAMP_URL, {
      headers: { Accept: "application/json", "User-Agent": "cashpilot-web-build" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return {};
    const raw = (await res.json()) as unknown;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: VerifiedStamps = {};
    for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
      if (!val || typeof val !== "object" || Array.isArray(val)) continue;
      const v = val as Record<string, unknown>;
      if (
        v.passed === true &&
        typeof v.verified_at === "string" &&
        ISO_DATE_RE.test(v.verified_at) &&
        typeof v.commit === "string" &&
        Array.isArray(v.test_ids)
      ) {
        out[key] = {
          test_ids: v.test_ids.filter((x): x is string => typeof x === "string"),
          passed: true,
          verified_at: v.verified_at,
          commit: v.commit,
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function getVerifiedStamps(): Promise<VerifiedStamps> {
  cached ??= fetchVerifiedStamps();
  return cached;
}
