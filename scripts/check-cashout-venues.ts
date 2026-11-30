// Checks CoinGecko's public unauthenticated API for market liquidity and
// delisting status of the earned tokens listed on /cash-out/.
//
// Designed for weekly CI runs: prints a clear report, warns on low-liquidity
// or delisted tokens, and handles HTTP 429 rate-limits gracefully without
// failing the workflow.
import { appendFileSync } from "node:fs";
import { tokens } from "../src/lib/cash-out";

export const COINGECKO_IDS: Record<string, string> = {
  BTC: "bitcoin",
  GRASS: "grass",
  KAS: "kaspa",
  MYST: "mysterium",
  SC: "siacoin",
  STORJ: "storj",
  XMR: "monero",
};

export const DEFAULT_LOW_LIQUIDITY_USD = 50_000;

export interface CoinGeckoMarket {
  id: string;
  symbol: string;
  current_price: number | null;
  total_volume: number | null;
  market_cap?: number | null;
  last_updated?: string | null;
}

export type TokenStatus = "healthy" | "low_liquidity" | "delisted" | "unmapped";

export interface TokenCheckResult {
  symbol: string;
  coingeckoId: string | null;
  status: TokenStatus;
  priceUsd: number | null;
  volume24hUsd: number | null;
  reason?: string;
}

export interface CheckRunResult {
  checkedAt: string;
  rateLimited: boolean;
  error?: string;
  results: TokenCheckResult[];
  warnings: TokenCheckResult[];
}

export function evaluateMarkets(
  symbols: readonly string[],
  markets: readonly CoinGeckoMarket[],
  options: { lowLiquidityUsd?: number } = {},
): TokenCheckResult[] {
  const threshold = options.lowLiquidityUsd ?? DEFAULT_LOW_LIQUIDITY_USD;
  const byId = new Map<string, CoinGeckoMarket>();
  for (const m of markets) {
    if (m && typeof m.id === "string") byId.set(m.id, m);
  }

  return symbols.map((symbol): TokenCheckResult => {
    const id = COINGECKO_IDS[symbol] ?? null;
    if (!id) {
      return {
        symbol,
        coingeckoId: null,
        status: "unmapped",
        priceUsd: null,
        volume24hUsd: null,
        reason: `No CoinGecko ID configured for ${symbol}`,
      };
    }

    const entry = byId.get(id);
    if (!entry) {
      return {
        symbol,
        coingeckoId: id,
        status: "delisted",
        priceUsd: null,
        volume24hUsd: null,
        reason: `Not returned by CoinGecko markets API (possible delisting or ID change)`,
      };
    }

    const price = typeof entry.current_price === "number" && Number.isFinite(entry.current_price) ? entry.current_price : null;
    const volume = typeof entry.total_volume === "number" && Number.isFinite(entry.total_volume) ? entry.total_volume : null;

    if (price === null || volume === null || volume <= 0) {
      return {
        symbol,
        coingeckoId: id,
        status: "delisted",
        priceUsd: price,
        volume24hUsd: volume,
        reason: `No active market price or 24h volume reported on CoinGecko`,
      };
    }

    if (volume < threshold) {
      return {
        symbol,
        coingeckoId: id,
        status: "low_liquidity",
        priceUsd: price,
        volume24hUsd: volume,
        reason: `24h volume ($${Math.round(volume).toLocaleString("en-US")}) is below $${threshold.toLocaleString("en-US")} threshold`,
      };
    }

    return {
      symbol,
      coingeckoId: id,
      status: "healthy",
      priceUsd: price,
      volume24hUsd: volume,
    };
  });
}

export async function checkCashoutVenues(options: {
  symbols?: readonly string[];
  lowLiquidityUsd?: number;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
} = {}): Promise<CheckRunResult> {
  const symbols = options.symbols ?? tokens.map((t) => t.symbol);
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 15_000;
  const checkedAt = new Date().toISOString();

  const ids = [...new Set(symbols.map((s) => COINGECKO_IDS[s]).filter((id): id is string => Boolean(id)))];
  if (ids.length === 0) {
    const results = evaluateMarkets(symbols, [], { lowLiquidityUsd: options.lowLiquidityUsd });
    return {
      checkedAt,
      rateLimited: false,
      results,
      warnings: results.filter((r) => r.status !== "healthy"),
    };
  }

  const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${encodeURIComponent(ids.join(","))}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchImpl(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "CashPilot-web-cashout-refresh/1.0 (+https://github.com/GeiserX/CashPilot-web)",
      },
      signal: controller.signal,
    });

    if (res.status === 429) {
      return {
        checkedAt,
        rateLimited: true,
        error: "CoinGecko API rate limit (HTTP 429)",
        results: [],
        warnings: [],
      };
    }

    if (!res.ok) {
      return {
        checkedAt,
        rateLimited: res.status >= 500,
        error: `CoinGecko API returned HTTP ${res.status}`,
        results: [],
        warnings: [],
      };
    }

    const body = (await res.json()) as unknown;
    if (!Array.isArray(body)) {
      return {
        checkedAt,
        rateLimited: false,
        error: "Unexpected non-array response from CoinGecko API",
        results: [],
        warnings: [],
      };
    }

    const results = evaluateMarkets(symbols, body as CoinGeckoMarket[], {
      lowLiquidityUsd: options.lowLiquidityUsd,
    });
    return {
      checkedAt,
      rateLimited: false,
      results,
      warnings: results.filter((r) => r.status !== "healthy"),
    };
  } catch (err) {
    return {
      checkedAt,
      rateLimited: true,
      error: `CoinGecko request failed: ${(err as Error).message}`,
      results: [],
      warnings: [],
    };
  } finally {
    clearTimeout(timer);
  }
}

const fmtUsd = (n: number | null): string => {
  if (n === null) return "—";
  if (n >= 1) return `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  return `$${n.toPrecision(4)}`;
};

export function formatReport(run: CheckRunResult): string {
  const lines: string[] = [`# Cash-Out Token Liquidity Report`, ``, `Checked at: \`${run.checkedAt}\``, ``];

  if (run.rateLimited) {
    lines.push(`> Skipped gracefully: ${run.error ?? "CoinGecko rate limit or transient outage"}.`);
    return lines.join("\n") + "\n";
  }

  if (run.error) {
    lines.push(`> Error: ${run.error}`);
    return lines.join("\n") + "\n";
  }

  lines.push(`| Token | CoinGecko ID | Status | Price (USD) | 24h Volume (USD) | Note |`);
  lines.push(`|---|---|---|---:|---:|---|`);
  for (const r of run.results) {
    lines.push(
      `| ${r.symbol} | ${r.coingeckoId ?? "—"} | ${r.status} | ${fmtUsd(r.priceUsd)} | ${fmtUsd(r.volume24hUsd)} | ${r.reason ?? ""} |`,
    );
  }

  if (run.warnings.length > 0) {
    lines.push(``, `## Warnings (${run.warnings.length})`);
    for (const w of run.warnings) {
      lines.push(`- **${w.symbol}** (${w.status}): ${w.reason}`);
    }
  } else {
    lines.push(``, `All ${run.results.length} tokens have healthy liquidity on CoinGecko.`);
  }

  return lines.join("\n") + "\n";
}

if (import.meta.main) {
  const rawThreshold = process.env.LOW_LIQUIDITY_USD;
  const lowLiquidityUsd = rawThreshold ? Number(rawThreshold) : DEFAULT_LOW_LIQUIDITY_USD;
  const run = await checkCashoutVenues({
    lowLiquidityUsd: Number.isFinite(lowLiquidityUsd) ? lowLiquidityUsd : DEFAULT_LOW_LIQUIDITY_USD,
  });

  const report = formatReport(run);
  console.log(report);

  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, report, "utf8");
  }

  if (run.rateLimited) {
    console.log(`::warning::${run.error ?? "CoinGecko rate-limited; skipping without failing CI"}`);
    process.exit(0);
  }

  if (run.error) {
    console.log(`::warning::${run.error}`);
    process.exit(0);
  }

  for (const w of run.warnings) {
    console.log(`::warning::/cash-out/ token ${w.symbol} (${w.status}): ${w.reason}`);
  }
}
