// The provider pages that also aim at two long-tail searches, "<name> docker
// compose" and "how much does <name> pay". Each search gets one page: the
// earner's own /earners/<slug>/ page, so no second URL competes with it.
//
// The compose targets were picked on 2026-12-09 from search suggestions, Docker
// Hub pulls and the guides people read most. Their catalog entries were then
// checked against each provider's own Docker instructions. The pay targets are
// the ones in src/data/earner-pay.ts.
import type { Service } from "../data/fetch";
import { earnerPay, type ProviderPay } from "../data/earner-pay";
import { handCompose } from "./earners";
import { COMPOSE_TARGETS } from "./earner-targets";
export { COMPOSE_TARGETS };


/** The published pay terms a page shows, or null. */
export const payFor = (s: Service): ProviderPay | null => earnerPay[s.slug] ?? null;

/**
 * Whether the page leads with Docker Compose in its title. Only a target that
 * still has a compose file: when a catalog change takes the file away, the
 * page falls back to its normal title on the next build.
 */
export const composeTarget = (s: Service) => COMPOSE_TARGETS.has(s.slug) && handCompose(s) !== null;
