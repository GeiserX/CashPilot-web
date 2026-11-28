// Where each token that CashPilot users earn can be sold.
//
// Since 1 July 2026, a firm needs a MiCA authorisation (Art. 63), or must be a
// bank or other licensed financial firm that notified its regulator (Art. 60),
// to offer crypto services in the EU. Every venue listed here holds a CASP
// authorisation in ESMA's interim MiCA register, checked on 2026-11-29. Each
// token's venues come from its first page of venues on CoinGecko, read the same
// day. A venue missing from the register is never listed. The lists are not
// complete: CoinGecko shows more venues for most tokens. Update `checked` with
// every edit.
import type { ShopId } from "./shops";

export const checked = "2026-11-29";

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
  /** A note under the token, as a key under cashOut.notes. */
  note?: "storj" | "xmr";
}

export const tokens: Token[] = [
  {
    symbol: "BTC",
    authorised: [
      { name: "Bit2Me", shop: "bit2me" },
      { name: "Bitvavo" },
      { name: "Bybit EU" },
      { name: "Crypto.com", shop: "cryptocom" },
      { name: "Kraken", shop: "kraken" },
    ],
    other: [],
  },
  { symbol: "GRASS", authorised: [{ name: "Bit2Me", shop: "bit2me" }, { name: "Bitvavo" }, { name: "Bybit EU" }], other: [] },
  { symbol: "KAS", authorised: [{ name: "Bit2Me", shop: "bit2me" }, { name: "Bitvavo" }, { name: "Kraken", shop: "kraken" }], other: [] },
  { symbol: "MYST", authorised: [], other: ["MEXC", "QuickSwap", "Uniswap (Ethereum)", "Uniswap (Polygon)"] },
  { symbol: "SC", authorised: [{ name: "Bit2Me", shop: "bit2me" }], other: [] },
  {
    symbol: "STORJ",
    authorised: [{ name: "Bit2Me", shop: "bit2me" }, { name: "Crypto.com", shop: "cryptocom" }, { name: "Kraken", shop: "kraken" }],
    other: [],
    note: "storj",
  },
  // Kraken delisted XMR in the EEA in 2024, and AMLR (Regulation (EU) 2024/1624)
  // Art. 79 bars these venues from it from 10 July 2027.
  { symbol: "XMR", authorised: [], other: [], note: "xmr" },
];
