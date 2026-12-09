// Where each token that CashPilot users earn can be sold.
//
// Since 1 July 2026, a firm needs a MiCA authorisation (Art. 63), or must be a
// bank or other licensed financial firm that notified its regulator (Art. 60),
// to offer crypto services in the EU. Every venue listed here is a firm with a
// CASP authorisation in ESMA's interim MiCA register, in the version ESMA
// published on `registerDate` (CASPS.csv on its MiCA page), read on `checked`.
//
// One rule decides whether a venue lists a token, the same for every token:
// - A venue that publishes a market list for EU customers counts when that
//   list trades the token: Bybit EU (api.bybit.eu) publishes its own, and
//   OKX's EEA site (eea.okx.com) returns the same list as its global site.
// - Any other venue counts when it is on the token's first page of venues on
//   CoinGecko: Bit2Me, Bitstamp, Bitvavo, Bullish, Coinbase, Crypto.com and
//   Kraken, whose EU customers use that same market. Bitstamp and Bullish are
//   on BTC's first page only, not on GRASS's, KAS's, SC's or STORJ's.
// - Gate, BingX, Kanga, tothemoon, Webot and WhiteBIT are in the register too,
//   but their EU branches run separate sites whose market lists we could not
//   read, so none is listed.
// - KuCoin EU is in the register but not listed: Austria's FMA barred KuCoin
//   EU Exchange GmbH from doing business with immediate effect (order of
//   2026-11-27, published 2026-12-07, under appeal).
// The lists are not complete. Update `checked` with every edit.
import type { ShopId } from "./shops";

export const checked = "2026-11-29";
/** The "Last update" date of ESMA's interim MiCA register that was read. */
export const registerDate = "2026-11-27";
export const registerUrl =
  "https://www.esma.europa.eu/esmas-activities/digital-finance-and-innovation/markets-crypto-assets-regulation-mica";

export interface Token {
  symbol: string;
  /** Venues with a MiCA authorisation, as shops.ts entries. The page sorts them by name. */
  authorised: ShopId[];
  /**
   * For a token with no authorised venue: the venues on its first page, which
   * are decentralised exchanges or have no MiCA authorisation. Empty otherwise.
   */
  other: string[];
  /** A note under the token, as a key under cashOut.notes. */
  note?: "grass" | "storj" | "xmr";
}

export const tokens: Token[] = [
  {
    symbol: "BTC",
    authorised: ["bit2me", "bitstamp", "bitvavo", "bullish", "bybiteu", "coinbase", "cryptocom", "kraken", "okx"],
    other: [],
  },
  {
    symbol: "GRASS",
    authorised: ["bit2me", "bitvavo", "bybiteu", "cryptocom", "kraken", "okx"],
    other: [],
    note: "grass",
  },
  // Bybit EU does not trade KAS, SC or STORJ.
  { symbol: "KAS", authorised: ["bit2me", "bitvavo", "kraken"], other: [] },
  { symbol: "MYST", authorised: [], other: ["MEXC", "QuickSwap", "Uniswap (Ethereum)", "Uniswap (Polygon)"] },
  { symbol: "SC", authorised: ["bit2me", "cryptocom", "kraken"], other: [] },
  { symbol: "STORJ", authorised: ["bit2me", "cryptocom", "kraken"], other: [], note: "storj" },
  // Kraken and KuCoin are on XMR's first page, but Kraken delisted XMR in the
  // EEA in 2024 and KuCoin EU does not trade it. AMLR (Regulation (EU)
  // 2024/1624) Art. 79 bars these venues from it from 10 July 2027.
  { symbol: "XMR", authorised: [], other: [], note: "xmr" },
];
