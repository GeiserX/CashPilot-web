import { describe, expect, test } from "bun:test";
import { tokens } from "../src/lib/cash-out";
import {
  COINGECKO_IDS,
  checkCashoutVenues,
  evaluateMarkets,
  formatReport,
  type CoinGeckoMarket,
} from "./check-cashout-venues";

describe("check-cashout-venues", () => {
  test("every token in src/lib/cash-out.ts has a CoinGecko ID mapping", () => {
    for (const tk of tokens) {
      expect(COINGECKO_IDS[tk.symbol]).toBeDefined();
    }
  });

  test("classifies healthy, low-liquidity, and delisted tokens from CoinGecko JSON", () => {
    const mockedMarkets: CoinGeckoMarket[] = [
      { id: "bitcoin", symbol: "btc", current_price: 92_000, total_volume: 28_000_000_000 },
      { id: "mysterium", symbol: "myst", current_price: 0.12, total_volume: 12_500 },
      { id: "storj", symbol: "storj", current_price: null, total_volume: 0 },
      // "kaspa" intentionally omitted to simulate a delisted / missing coin
    ];

    const results = evaluateMarkets(["BTC", "MYST", "STORJ", "KAS"], mockedMarkets, {
      lowLiquidityUsd: 50_000,
    });

    expect(results.map((r) => [r.symbol, r.status])).toEqual([
      ["BTC", "healthy"],
      ["MYST", "low_liquidity"],
      ["STORJ", "delisted"],
      ["KAS", "delisted"],
    ]);
    expect(results[1].reason).toContain("below $50,000");
    expect(results[2].reason).toContain("No active market price or 24h volume");
    expect(results[3].reason).toContain("Not returned by CoinGecko");
  });

  test("checkCashoutVenues parses mocked HTTP 200 response and separates warnings", async () => {
    const mockFetch = (async () =>
      new Response(
        JSON.stringify([
          { id: "bitcoin", symbol: "btc", current_price: 90_000, total_volume: 25_000_000_000 },
          { id: "mysterium", symbol: "myst", current_price: 0.09, total_volume: 4_200 },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )) as unknown as typeof fetch;

    const run = await checkCashoutVenues({
      symbols: ["BTC", "MYST", "XMR"],
      lowLiquidityUsd: 50_000,
      fetchImpl: mockFetch,
    });

    expect(run.rateLimited).toBe(false);
    expect(run.error).toBeUndefined();
    expect(run.results).toHaveLength(3);
    expect(run.warnings.map((w) => [w.symbol, w.status])).toEqual([
      ["MYST", "low_liquidity"],
      ["XMR", "delisted"],
    ]);

    const report = formatReport(run);
    expect(report).toContain("| BTC | bitcoin | healthy |");
    expect(report).toContain("## Warnings (2)");
    expect(report).toContain("**MYST** (low_liquidity)");
    expect(report).toContain("**XMR** (delisted)");
  });

  test("handles CoinGecko HTTP 429 rate-limit gracefully without throwing", async () => {
    const mockFetch = (async () =>
      new Response("Throttled", { status: 429 })) as unknown as typeof fetch;

    const run = await checkCashoutVenues({
      symbols: ["BTC", "STORJ"],
      fetchImpl: mockFetch,
    });

    expect(run.rateLimited).toBe(true);
    expect(run.error).toContain("429");
    expect(run.results).toEqual([]);
    expect(formatReport(run)).toContain("Skipped gracefully");
  });
});
