import { describe, expect, test } from "bun:test";
import snapshot from "../src/data/snapshot.json";
import { projectPayoutSlugs } from "../src/lib/project-payouts";

// The receipts table of docs/research/our-payouts.md in GeiserX/CashPilot, as
// published on 2026-12-15. Provider Pulse must mark the same providers as paid.
const PUBLISHED = `# Our own payouts

We use our payout and support records as first-hand evidence for the [provider ratings](../ratings.md).

| Provider | Method | Requested | Confirmed receipt | Time or outcome |
|---|---|---|---|---|
| EarnApp | PayPal, auto-redeem | 2026-10-29 | 2026-10-29 | Same day. |
| EarnApp | PayPal, auto-redeem | 2026-11-27 | 2026-11-29 | About 2 days |
| Honeygain | PayPal through Tipalti | 2026-10-29 | 2026-10-30 | About 1 day, including the one-time Tipalti sign-up |
| Honeygain | PayPal through Tipalti | 2026-12-01 | 2026-12-02 | About 1 day |
| PacketStream | PayPal | 2026-10-30 | 2026-10-30 | About 15 hours |
| Pawns.app (IPRoyal) | PayPal through Tremendous | 2026-10-30 | — | Pawns deactivated the account 7 hours after the request. |
| Pawns.app (IPRoyal) | PayPal through Tremendous | 2026-11-27 | 2026-11-28 | About 20 hours |
| Repocket | USDT on Polygon | 2026-10-29 | 2026-11-10 | About 12 days |
| Traffmonetizer | USDT on Arbitrum | 2026-10-30 | 2026-11-01 | About 2.5 days |
| Bytelixir | USDC on Polygon | 2026-11-24 | 2026-11-24 | About 4 minutes |
| ProxyBase | USDC on Polygon | 2026-10-29 | — | The dashboard marked the withdrawal complete. Receipt is unverified. |
| MystNodes (Mysterium) | MYST, automatic settlement | — | — | Nodes settle by themselves to a wallet we own. |

## Support tickets

| Provider | Opened | First answer | Time taken |
|---|---|---|---|
| Kryptex | 2026-11-27 | 2026-11-27 | About 5 hours |
`;

const services = (snapshot as { services: { slug: string; name: string }[] }).services;

describe("Provider Pulse: providers that paid the project", () => {
  test("every provider with a confirmed receipt in the published record counts, Honeygain included", () => {
    expect(projectPayoutSlugs(PUBLISHED, services)).toEqual([
      "bytelixir",
      "earnapp",
      "honeygain",
      "iproyal",
      "packetstream",
      "repocket",
      "traffmonetizer",
    ]);
  });

  test("a row without a confirmed receipt date does not count", () => {
    const slugs = projectPayoutSlugs(PUBLISHED, services);
    expect(slugs).not.toContain("proxybase");
    expect(slugs).not.toContain("mysterium");
  });

  test("a receipt from a provider the catalog does not know fails instead of vanishing", () => {
    const md = PUBLISHED.replace("| Bytelixir |", "| Nobody Pays |");
    expect(() => projectPayoutSlugs(md, services)).toThrow(/Nobody Pays/);
  });

  test("a page without the receipts table fails instead of showing no payouts", () => {
    expect(() => projectPayoutSlugs("# Our own payouts\n\nNothing here.\n", services)).toThrow(/Confirmed receipt/);
  });

  test("the offline snapshot carries the published receipts, so an offline build shows Honeygain as paid", () => {
    expect((snapshot as { projectPayouts?: string[] }).projectPayouts).toContain("honeygain");
  });
});
