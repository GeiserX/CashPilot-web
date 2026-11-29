// The hosts on the VPS page, with the cheapest plan each one lists.
//
// Prices are as each host's VPS page showed them on `checked`. They depend on
// the visitor's country, taxes and the length of the term, and they change
// often, so the page says so and links the host's own page. Hosts that bill by
// use come first: a VPS that earns less than its rent costs least when you can
// stop it at once. The others follow by price. A commission never sets the
// order. Update `checked` with every edit.
import type { ShopId } from "./shops";

export const checked = "2026-11-29";

export interface Host {
  shop: ShopId;
  /** The price as the host lists it, with its currency. */
  price: string;
  per: "month" | "year";
  /** A key under vps.hosts.terms. */
  terms: "byUse" | "vultr" | "yearly" | "contabo" | "hostinger" | "netcup";
}

export const hosts: Host[] = [
  // vc2-1c-0.5gb, the cheapest plan with an IPv4 address in the public
  // https://api.vultr.com/v2/plans, offered only in New Jersey (ewr). The
  // $2.50 plan is IPv6-only. In most other locations the cheapest is
  // vc2-1c-1gb at $5.00. Honolulu and Milan do not offer it, and stock per
  // location changes: Frankfurt lacked it on one check on 2026-11-29 and had
  // it on the next (api.vultr.com/v2/regions/<id>/availability). Billed by
  // the hour.
  { shop: "vultr", price: "$3.50", per: "month", terms: "vultr" },
  // 512 MiB, 1 vCPU; billed by the second, 60 s minimum.
  { shop: "digitalocean", price: "$4.00", per: "month", terms: "byUse" },
  // 512 MB, 1 vCore, paid by the year.
  { shop: "racknerd", price: "$26.99", per: "year", terms: "yearly" },
  // Cloud VPS 4, €4.40 before VAT, for the first 24 months. A monthly
  // contract adds a one-time setup fee (contabo.com/en/vps/).
  { shop: "contabo", price: "€4.40", per: "month", terms: "contabo" },
  // KVM 1, $6.49 a month on a 24-month prepay, renews at $11.99.
  { shop: "hostinger", price: "$6.49", per: "month", terms: "hostinger" },
  // VPS 500 G12.5, 24-month contract: €5.40 plus €0.50 for the IPv4
  // address, before VAT, the same basis and term as Contabo.
  { shop: "netcup", price: "€5.90", per: "month", terms: "netcup" },
];
