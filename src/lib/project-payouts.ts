// Which providers have paid the project, read from the payout record CashPilot
// publishes (docs/research/our-payouts.md in GeiserX/CashPilot). A provider
// counts once a row of the receipts table has a confirmed receipt date; a row
// with "—" there (a refused or unverified payout) does not.

/** The published page, relative to the root of GeiserX/CashPilot. */
export const PAYOUTS_DOC = "docs/research/our-payouts.md";

const RECEIPT_COLUMN = "Confirmed receipt";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

/** Provider names, as the page writes them, that have at least one confirmed receipt. */
export function confirmedReceipts(markdown: string): string[] {
  const lines = markdown.split("\n");
  const head = lines.findIndex((l) => l.trim().startsWith("|") && cells(l).includes(RECEIPT_COLUMN));
  if (head < 0) throw new Error(`${PAYOUTS_DOC} has no table with a "${RECEIPT_COLUMN}" column`);
  const columns = cells(lines[head]!);
  const provider = columns.indexOf("Provider");
  const receipt = columns.indexOf(RECEIPT_COLUMN);
  if (provider < 0) throw new Error(`${PAYOUTS_DOC}: the "${RECEIPT_COLUMN}" table has no "Provider" column`);
  const names: string[] = [];
  // Skip the header and its |---| line; the table ends at the first line that is not a row.
  for (const line of lines.slice(head + 2)) {
    if (!line.trim().startsWith("|")) break;
    const row = cells(line);
    if (ISO_DATE.test(row[receipt] ?? "") && row[provider]) names.push(row[provider]!);
  }
  return [...new Set(names)];
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * The catalog slugs of the providers with a confirmed receipt. The page names a
 * provider by its display name, sometimes with its company in brackets
 * ("Pawns.app (IPRoyal)"), so either part may match a catalog slug or name. A
 * receipt that matches no catalog service throws, so a renamed provider fails
 * the build instead of quietly showing "No record".
 */
export function projectPayoutSlugs(markdown: string, services: { slug: string; name: string }[]): string[] {
  const keys = services.map((s) => ({ slug: s.slug, keys: new Set([norm(s.slug), norm(s.name)]) }));
  const slugs = new Set<string>();
  for (const name of confirmedReceipts(markdown)) {
    const parts = [name.replace(/\([^)]*\)/g, ""), ...[...name.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]!)].map(norm).filter(Boolean);
    const hit = keys.find((k) => parts.some((p) => k.keys.has(p)));
    if (!hit) throw new Error(`${PAYOUTS_DOC} confirms a payout from "${name}", which matches no catalog service`);
    slugs.add(hit.slug);
  }
  return [...slugs].sort();
}
