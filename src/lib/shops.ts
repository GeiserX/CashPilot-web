// Shops and hosts that pay the project a commission on what a visitor buys.
//
// A shop shows on the site only once `url` holds a link with the project's
// affiliate code. Until then it renders nothing: a plain link to a shop would
// send it buyers and earn the project nothing. Every shop with a url is also
// listed on /referrals/, under "Shops".
export interface Shop {
  name: string;
  /** The affiliate link, or null while the project has no code with this shop. */
  url: string | null;
}

export const shops = {
  // HeliumDeploy creator programme: 5% of the order. https://heliumdeploy.com/pages/become-an-affiliate
  heliumdeploy: { name: "HeliumDeploy", url: null },
  // Amazon Afiliados, amazon.es: 3% on computers and drives. https://afiliados.amazon.es
  amazonEs: { name: "Amazon.es", url: null },
  // FreshMiners affiliate programme (EU): 5%. https://freshminers.com/affiliates/
  freshminers: { name: "FreshMiners", url: null },
  // netcup affiliate programme: 10% of the referee's revenue while both stay
  // customers, paid out in cash to business customers only.
  // https://www.netcup.com/en/helpcenter/documentation/general/affiliate-program
  netcup: { name: "netcup", url: null },
  // Contabo affiliate programme through CJ: a fixed sum on the first order.
  // https://contabo.com/en/affiliate-program/
  contabo: { name: "Contabo", url: null },
} satisfies Record<string, Shop>;

export type ShopId = keyof typeof shops;

/** The shops that have an affiliate link, in the order given. */
export const linked = (ids: readonly ShopId[]): Shop[] => ids.map((id) => shops[id]).filter((s) => s.url !== null);

/** Every shop with an affiliate link, for the /referrals/ page. */
export const allLinked = (): Shop[] => Object.values(shops).filter((s) => s.url !== null);
