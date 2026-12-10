// The earners whose page also aims at "<name> docker compose" searches
// (src/lib/earner-seo.ts). No imports, so scripts/earners-check.ts can read it
// outside Astro. Picked on 2026-12-09 from search suggestions, Docker Hub pulls
// and the guides people read most; each catalog entry was then checked against
// the provider's own Docker instructions. Bitping waits for its catalog volume
// to move to /root/.bitpingd, the state path in Bitping's own instructions.
export const COMPOSE_TARGETS = new Set([
  "honeygain",
  "traffmonetizer",
  "storj",
  "packetstream",
  "repocket",
  "earnfm",
  "xmrig",
  "swarm-bee",
  "urnetwork",
]);
