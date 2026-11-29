// Shops and hosts that the site links to, so a visitor can buy what a page
// describes.
//
// Every entry renders a plain link to the shop's own page (`plain`). The
// affiliates lane fills `url` once the project has an affiliate code with the
// shop, and nothing else changes: the paid link then shows with a "Paid link"
// label, the plain link stays beside it, and the shop is also listed on
// /referrals/, under "Shops". Pages list shops in alphabetical order. A
// commission never changes the order or the words around a link.
export interface Shop {
  name: string;
  /** The shop's own page, with no affiliate code. */
  plain: string;
  /** The affiliate link, or null while the project has no code with this shop. */
  url: string | null;
}

export const shops = {
  // Amazon Associates. One tag per marketplace, or Amazon's own geo-routing,
  // is the affiliates lane's choice. The plain link is amazon.com.
  amazon: { name: "Amazon", plain: "https://www.amazon.com/", url: null },
  // Crypship: GEODNET, WeatherXM, Wingbits and other network devices. https://crypship.io/affiliate/
  crypship: { name: "Crypship", plain: "https://crypship.io/", url: null },
  // FreshMiners: Bitaxe and other small miners. https://freshminers.com/affiliates/
  freshminers: { name: "FreshMiners", plain: "https://freshminers.com/", url: null },
  // HeliumDeploy: Bitaxe miners and network devices. https://heliumdeploy.com/pages/become-an-affiliate
  heliumdeploy: { name: "HeliumDeploy", plain: "https://heliumdeploy.com/", url: null },
  // Hexaspot: GEODNET stations. https://hexaspot.com/pages/geodnet
  hexaspot: { name: "Hexaspot", plain: "https://hexaspot.com/", url: null },
  // MINISFORUM: mini PCs from the maker. https://store.minisforum.com/pages/affiliate
  minisforum: { name: "MINISFORUM", plain: "https://store.minisforum.com/", url: null },
  // WeatherXM: weather stations from the network itself. https://weatherxm.com/affiliates/
  weatherxm: { name: "WeatherXM", plain: "https://weatherxm.com/shop/", url: null },
  // Hosts for the VPS page. The affiliate terms are in cashpilot-referrals
  // docs/NEW-EARNING-2026-11.md.
  contabo: { name: "Contabo", plain: "https://contabo.com/en/vps/", url: null },
  digitalocean: { name: "DigitalOcean", plain: "https://www.digitalocean.com/pricing/droplets", url: null },
  hostinger: { name: "Hostinger", plain: "https://www.hostinger.com/vps-hosting", url: null },
  netcup: { name: "netcup", plain: "https://www.netcup.com/en/server/vps", url: null },
  racknerd: { name: "RackNerd", plain: "https://www.racknerd.com/kvm-vps", url: null },
  vultr: { name: "Vultr", plain: "https://www.vultr.com/pricing/", url: null },
  // Exchanges for /cash-out/. The money-surfaces lane owns their programmes.
  // The page shows a venue's name, and links it only once `url` is set, always
  // under the crypto risk warning.
  kraken: { name: "Kraken", plain: "https://www.kraken.com/", url: null },
  bit2me: { name: "Bit2Me", plain: "https://bit2me.com/", url: null },
  cryptocom: { name: "Crypto.com", plain: "https://crypto.com/", url: null },
} satisfies Record<string, Shop>;

export type ShopId = keyof typeof shops;

/** A shop for one place on a page, with an optional deeper plain link (a search for the device). */
export interface ShopLink {
  id: ShopId;
  plain?: string;
}

/** The shops for one place on a page, sorted by name. Commission never sets the order. */
export const forPage = (links: readonly (ShopId | ShopLink)[]): Shop[] =>
  links
    .map((l) => (typeof l === "string" ? { id: l } : l))
    .map(({ id, plain }) => ({ ...shops[id], plain: plain ?? shops[id].plain }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));

/** Every shop with an affiliate link, for the /referrals/ page. */
export const allLinked = (): Shop[] => Object.values(shops).filter((s) => s.url !== null);
