// Shops and hosts that the site links to, so a visitor can buy what a page
// describes.
//
// An entry without a code renders a plain link to the shop's own page
// (`plain`). The affiliates lane fills `url` once the project has an affiliate
// code with the shop: from then on only the paid link shows, with a "Paid
// link" label, never the plain link beside it, and the shop is also listed on
// /referrals/, under "Shops". Pages list shops in alphabetical order. A
// commission never changes the order or the words around a link.
export interface Shop {
  name: string;
  /** The shop's own page, with no affiliate code. Shown only while `url` is null. */
  plain: string;
  /** The affiliate link, or null while the project has no code with this shop. */
  url: string | null;
  /**
   * Bare HTTPS affiliate redirect endpoint (e.g. a WHMCS `aff.php` endpoint on
   * a billing subdomain) when the shop's programme cannot attach its code to
   * `plain`. The build validates that `url` matches this exact origin + path.
   */
  redirectEndpoint?: string;
  /**
   * Puts the code in `url` on another page of the same shop, so a deeper link
   * (a search for the device) and its paid link open the same page. A shop
   * without it is linked at its front page only.
   */
  onPage?: (url: string, page: string) => string;
  /** The i18n key of a statement the shop's programme requires next to its paid links. */
  notice?: string;
}

/** Copies the `name` query parameter of a paid link onto another page. */
const withParam =
  (name: string) =>
  (url: string, page: string): string => {
    const code = new URL(url).searchParams.get(name);
    if (!code) throw new Error(`shops.ts: ${url} has no ${name}= parameter`);
    const out = new URL(page);
    out.searchParams.set(name, code);
    return out.href;
  };

/** What every exchange entry shares: the crypto risk warning beside a paid link. */
const exchange = { notice: "cashOut.risk.text" } as const;

export const shops = {
  // Amazon Associates. One tag per marketplace, or Amazon's own geo-routing,
  // is the affiliates lane's choice. The plain link is amazon.com. The url is
  // a link with the tag (https://www.amazon.com/?tag=<tag>); each search link
  // then gets the same tag. The programme requires its statement on the page.
  amazon: {
    name: "Amazon",
    plain: "https://www.amazon.com/",
    url: null,
    onPage: withParam("tag"),
    notice: "paid.amazonNotice",
  },
  // Bitaxe.de: Bitaxe and NerdQaxe miners, coolers and spares, shipped from
  // the EU. Affiliate code cashpilot (active since 2026-12-10).
  bitaxede: {
    name: "Bitaxe.de",
    plain: "https://bitaxe.de/",
    url: "https://bitaxe.de/?ref=cashpilot",
  },
  // Crypship: GEODNET, Wingbits and other network devices. https://crypship.io/affiliate/
  crypship: { name: "Crypship", plain: "https://crypship.io/", url: null },
  // FreshMiners: GEODNET, Hivemapper, NATIX, Wingbits and other network devices.
  // Affiliate ID 35 (active since 2026-12-05). The portal shows /ref/35/, but
  // the site's AffiliateWP also reads ?ref= (AFFWP.referral_var), and the
  // query form keeps the paid link on the same page as the plain one.
  freshminers: {
    name: "FreshMiners",
    plain: "https://freshminers.com/",
    url: "https://freshminers.com/?ref=35",
  },
  // HeliumDeploy: Bitaxe miners and network devices. https://heliumdeploy.com/pages/become-an-affiliate
  heliumdeploy: { name: "HeliumDeploy", plain: "https://heliumdeploy.com/", url: null },
  // MINISFORUM: mini PCs from the maker. https://store.minisforum.com/pages/affiliate
  minisforum: { name: "MINISFORUM", plain: "https://store.minisforum.com/", url: null },
  // Raspberry Pi: the maker's list of approved resellers in each country. No
  // affiliate programme, so it stays a plain link.
  raspberrypi: { name: "Raspberry Pi", plain: "https://www.raspberrypi.com/resellers/", url: null },
  // Seeed Studio: ARM boards, mini PCs and SenseCAP/network hardware.
  // Affiliate code z9chjIn (active since 2026-11-29).
  seeedstudio: {
    name: "Seeed Studio",
    plain: "https://www.seeedstudio.com/",
    url: "https://www.seeedstudio.com/?ref=z9chjIn",
  },
  // WeatherXM: weather stations from the network itself. https://weatherxm.com/affiliates/
  weatherxm: { name: "WeatherXM", plain: "https://weatherxm.com/company/partners/", url: null },
  // Hosts for the VPS page. The affiliate terms are in cashpilot-referrals
  // docs/NEW-EARNING-2026-11.md.
  contabo: { name: "Contabo", plain: "https://contabo.com/en/vps/", url: null },
  digitalocean: { name: "DigitalOcean", plain: "https://www.digitalocean.com/pricing/droplets", url: null },
  // Hostinger referral (cashpilot-referrals docs/programmes.md): the new
  // customer gets 20% off the first purchase. On /vps-hosting the
  // REFERRALCODE parameter sets the rr_referralcode cookie (checked 2026-11-29).
  hostinger: {
    name: "Hostinger",
    plain: "https://www.hostinger.com/vps-hosting",
    url: "https://www.hostinger.com/vps-hosting?REFERRALCODE=ZETQINFOOMAB",
  },
  netcup: { name: "netcup", plain: "https://www.netcup.com/en/server/vps", url: null },
  // RackNerd WHMCS affiliate link (aff=22927): sets the affiliate cookie on
  // my.racknerd.com and redirects to racknerd.com.
  racknerd: {
    name: "RackNerd",
    plain: "https://www.racknerd.com/kvm-vps",
    url: "https://my.racknerd.com/aff.php?aff=22927",
    redirectEndpoint: "https://my.racknerd.com/aff.php",
  },
  // Vultr referral (cashpilot-referrals docs/growth-2026-12/signups-2026-12-09.md):
  // the new customer gets Vultr's referral credit to try it, and the project earns
  // a referral reward under Vultr's terms. Brand account info@cashpilot.club,
  // joined 2026-12-09. The ref parameter works on /pricing/ (checked 2026-12-09).
  vultr: {
    name: "Vultr",
    plain: "https://www.vultr.com/pricing/",
    url: "https://www.vultr.com/pricing/?ref=9941353-9J",
  },
  // Exchanges for /cash-out/. The money-surfaces lane owns their programmes.
  // Every venue links plainly to the site in its ESMA register entry, always
  // under the crypto risk warning; a paid link joins it once `url` is set, and
  // /referrals/ then shows the same warning. Bullish links bullish.com, since
  // the register's /home-de/ page is gone. KuCoin EU is left out: Austria's
  // FMA barred KuCoin EU Exchange GmbH from doing business (order of
  // 2026-11-27, published 2026-12-07, under appeal).
  bit2me: { name: "Bit2Me", plain: "https://bit2me.com/", url: null, ...exchange },
  bitstamp: { name: "Bitstamp", plain: "https://www.bitstamp.net/", url: null, ...exchange },
  bitvavo: { name: "Bitvavo", plain: "https://bitvavo.com/", url: null, ...exchange },
  bullish: { name: "Bullish", plain: "https://bullish.com/", url: null, ...exchange },
  bybiteu: { name: "Bybit EU", plain: "https://www.bybit.eu/", url: null, ...exchange },
  coinbase: { name: "Coinbase", plain: "https://www.coinbase.com/", url: null, ...exchange },
  cryptocom: { name: "Crypto.com", plain: "https://crypto.com/", url: null, ...exchange },
  kraken: { name: "Kraken", plain: "https://www.kraken.com/", url: null, ...exchange },
  okx: { name: "OKX", plain: "https://www.okx.com/", url: null, ...exchange },
  // Hardware wallets and privacy tools for /secure-setup/.
  // Never cross-link these from individual earner pages.
  adguardvpn: {
    name: "AdGuard VPN",
    plain: "https://adguard-vpn.com/",
    url: "https://adguard-vpn.com/?aid=138805",
  },
  bitbox: {
    name: "BitBox",
    plain: "https://bitbox.swiss/",
    url: "https://bitbox.swiss/?ref=zqjjajhn",
  },
  keystone: {
    name: "Keystone",
    plain: "https://keyst.one/",
    url: "https://keyst.one/?rfsn=9448743.9f89a3",
  },
  ledger: {
    name: "Ledger",
    plain: "https://shop.ledger.com/",
    url: "https://shop.ledger.com/?r=338845272f7e",
  },
  proton: { name: "Proton", plain: "https://proton.me/", url: null },
  safepal: {
    name: "SafePal",
    plain: "https://www.safepal.com/store/s1",
    url: "https://www.safepal.com/store/s1?ref=yznhnwz",
  },
  trezor: { name: "Trezor", plain: "https://trezor.io/", url: null },
  // Crypto tax tools for /cash-out/: after a sale, the visitor reports it.
  // Koinly gives the user no discount, and its terms ban paid ads and coupon
  // sites, so the page names no Koinly discount. CoinLedger gives 10% off
  // with the coupon CRYPTOTAX10; CoinTracking gives 10% off paid plans.
  coinledger: {
    name: "CoinLedger",
    plain: "https://coinledger.io/",
    url: "https://coinledger.io/?fpr=yzipn7",
  },
  cointracking: {
    name: "CoinTracking",
    plain: "https://cointracking.info/",
    url: "https://cointracking.info/?ref=G962413",
  },
  koinly: {
    name: "Koinly",
    plain: "https://koinly.io/",
    url: "https://koinly.io/?via=FFF185D5",
  },
  // Unraid: the home server OS that CashPilotClub ships a template for, on
  // /hardware/ and beside the Unraid install on /download/.
  unraid: {
    name: "Unraid",
    plain: "https://unraid.net/pricing",
    url: "https://unraid.net/pricing?via=b4de8c",
  },
  // Residential and ISP proxy providers for /proxies/.
  // Plain links only until affiliate codes are set; alphabetical order is enforced by PaidLinks.
  decodo: { name: "Decodo", plain: "https://decodo.com/", url: null },
  iproyal: { name: "IPRoyal", plain: "https://iproyal.com/", url: null },
  // PacketStream affiliate programme (approved 2026-11-29): 20% of what a
  // referred buyer pays for 12 months. The link is the dashboard's customer
  // link, not the earner referral code in the catalog. The programme asks for a
  // commission statement next to the link.
  packetstream: {
    name: "PacketStream",
    plain: "https://packetstream.io/",
    url: "https://packetstream.io/?psr=99j1kcvrrd",
    notice: "paid.packetstreamNotice",
  },
  proxycheap: { name: "Proxy-Cheap", plain: "https://www.proxy-cheap.com/", url: null },
  webshare: { name: "Webshare", plain: "https://www.webshare.io/", url: null },
} satisfies Record<string, Shop>;

export type ShopId = keyof typeof shops;

/** A shop for one place on a page, with an optional deeper plain link (a search for the device). */
export interface ShopLink {
  id: ShopId;
  plain?: string;
}

// A paid link must open the same page as the plain link it replaces, unless
// the shop declares an explicit bare HTTPS `redirectEndpoint` for a dedicated
// affiliate redirector (such as WHMCS `aff.php`). Every paid link must match
// its target's exact origin and path, so the build fails here otherwise.
// This also covers the /referrals/ list.
const samePage = (a: string, b: string) => {
  const [x, y] = [new URL(a), new URL(b)];
  return x.origin === y.origin && x.pathname === y.pathname;
};
for (const [id, shop] of Object.entries(shops) as [string, Shop][]) {
  if (shop.redirectEndpoint) {
    const ep = new URL(shop.redirectEndpoint);
    if (ep.protocol !== "https:" || ep.search || ep.hash)
      throw new Error(`shops.ts: ${id}'s redirectEndpoint must be a bare HTTPS URL without query or hash`);
  }
  const expected = shop.redirectEndpoint ?? shop.plain;
  if (shop.url && !samePage(shop.url, expected))
    throw new Error(`shops.ts: ${id}'s url opens another page than ${expected}`);
}

/**
 * The shops for one place on a page, sorted by name. Commission never sets the
 * order. A deeper plain link gets a paid link to the same page, so the build
 * fails for a shop that cannot put its code on another page.
 */
export const forPage = (links: readonly (ShopId | ShopLink)[]): Shop[] =>
  links
    .map((l) => (typeof l === "string" ? { id: l } : l))
    .map(({ id, plain }): Shop => {
      const shop: Shop = shops[id];
      if (!plain) return shop;
      if (!shop.onPage) throw new Error(`shops.ts: ${id} links its front page only, so it takes no deeper link`);
      return { ...shop, plain, url: shop.url && shop.onPage(shop.url, plain) };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"));

/** The statements that the shown paid links require, once each. */
export const notices = (list: readonly Shop[]): string[] => [
  ...new Set(list.flatMap((s) => (s.url && s.notice ? [s.notice] : []))),
];

/** Every shop with an affiliate link, for the /referrals/ page. */
export const allLinked = (): Shop[] => Object.values(shops).filter((s: Shop) => s.url !== null);
