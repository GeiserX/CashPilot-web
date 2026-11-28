// Where each token that CashPilot users earn can be sold.
//
// Source: the first page of venues on CoinGecko for each token, read on
// 2026-11-28, checked against the MiCA authorisations that the venues and
// their regulators publish. A venue is listed as "authorised" only when it
// holds a CASP authorisation under MiCA. The lists are not complete: CoinGecko
// shows more venues for most tokens. Update `checked` with every edit.
import type { ShopId } from "./shops";

export const checked = "2026-11-28";

export interface Venue {
  name: string;
  /** The affiliate slot in shops.ts, for a venue with an affiliate programme. */
  shop?: ShopId;
}

export interface Token {
  symbol: string;
  /** Venues with a MiCA authorisation, in alphabetical order. */
  authorised: Venue[];
  /**
   * For a token with no authorised venue: the venues on its first page, which
   * are decentralised exchanges or have no MiCA authorisation. Empty otherwise.
   */
  other: string[];
}

export const tokens: Token[] = [
  { symbol: "GRASS", authorised: [{ name: "Bit2Me", shop: "bit2me" }, { name: "Bitvavo" }, { name: "Bybit EU" }], other: [] },
  { symbol: "KAS", authorised: [{ name: "Bit2Me", shop: "bit2me" }, { name: "Bitvavo" }, { name: "Kraken", shop: "kraken" }], other: [] },
  { symbol: "MYST", authorised: [], other: ["MEXC", "QuickSwap", "Uniswap (Ethereum)", "Uniswap (Polygon)"] },
  { symbol: "PRE", authorised: [], other: ["Uniswap V2"] },
  {
    symbol: "STORJ",
    authorised: [{ name: "Bit2Me", shop: "bit2me" }, { name: "Crypto.com", shop: "cryptocom" }, { name: "Kraken", shop: "kraken" }],
    other: [],
  },
];
