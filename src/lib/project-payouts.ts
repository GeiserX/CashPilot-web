// Which providers have paid the project, read from the payout record CashPilot
// publishes (docs/research/our-payouts.md in GeiserX/CashPilot). A provider
// counts once a row of the receipts table has a confirmed receipt date; a row
// with "—" there (a refused or unverified payout) does not.

/** The published page, relative to the root of GeiserX/CashPilot. */
export const PAYOUTS_DOC = "docs/research/our-payouts.md";

const headers = ["Provider", "Method", "Requested", "Confirmed receipt", "Time or outcome"];

function cells(line: string, number: number): string[] {
  const row = line.slice(1, -1).split("|").map((s) => s.trim());
  if (!line.startsWith("|") || !line.endsWith("|") || row.length !== headers.length || row.some((s) => !s))
    throw new Error(`${PAYOUTS_DOC}:${number}: expected five nonempty cells (${headers.join(", ")})`);
  return row;
}

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value);
  // Date normalizes e.g. February 31 into March. Require an exact round trip.
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// The record includes company names for these two providers. Match the whole
// label so an unrelated provider in parentheses cannot claim a receipt.
const aliases = new Map([
  ["Pawns.app (IPRoyal)", "iproyal"],
  ["MystNodes (Mysterium)", "mysterium"],
]);

/** Only the first table is a receipt record. Support tickets are in a later section. */
export function projectPayoutSlugs(markdown: string, services: { slug: string; name: string }[]): string[] {
  const lines = markdown.split("\n").map((line) => line.trim());
  const head = lines.findIndex((line) => line.startsWith("|"));
  if (head < 0 || cells(lines[head]!, head + 1).some((cell, i) => cell !== headers[i]))
    throw new Error(`${PAYOUTS_DOC}: expected headers ${headers.join(", ")}`);
  if (cells(lines[head + 1] ?? "", head + 2).some((cell) => !/^:?-{3,}:?$/.test(cell)))
    throw new Error(`${PAYOUTS_DOC}:${head + 2}: invalid table separator`);

  const slugs = new Set<string>();
  let i = head + 2;
  for (; i < lines.length && lines[i]; i++) {
    const row = cells(lines[i]!, i + 1);
    const provider = row[0]!;
    const label = aliases.get(provider) ?? provider;
    const matches = services.filter((s) => s.slug === label || s.name === label);
    if (matches.length !== 1)
      throw new Error(`${PAYOUTS_DOC}:${i + 1}: expected one catalog match for "${provider}"`);
    for (const column of [2, 3]) {
      const value = row[column]!;
      if (value !== "—" && !isDate(value))
        throw new Error(`${PAYOUTS_DOC}:${i + 1}: invalid ${headers[column]} for ${provider}: "${value}"`);
    }
    if (row[3] !== "—") slugs.add(matches[0]!.slug);
  }
  if (i === head + 2) throw new Error(`${PAYOUTS_DOC}: empty receipts table`);
  // A stray blank line must not silently discard the rest of the table.
  while (i < lines.length && !lines[i]) i++;
  if (i < lines.length && !lines[i]!.startsWith("## "))
    throw new Error(`${PAYOUTS_DOC}:${i + 1}: unexpected content after receipts`);
  return [...slugs].sort();
}
