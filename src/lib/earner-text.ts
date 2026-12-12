// Catalog text helpers with no page or Vite imports, so scripts run under Bun
// (scripts/earners-i18n.ts) and the pages share one list of strings.
import type { Service } from "../data/fetch";

// A provider can publish a fee or a price per unit. A typical payout for
// a given day or month goes stale as demand and prices change.
function statesTypicalEarnings(sentence: string): boolean {
  const amount = /\$\s?\d[\d.,]*(?:\s?[-–]\s?\$?\d[\d.,]*)?/g;
  for (const match of sentence.matchAll(amount)) {
    const before = sentence.slice(0, match.index);
    const after = sentence.slice(match.index + match[0].length);
    const time = after.match(/^\s*(?:\/\s*|(?:per|each|a|an)\s+)(?:hrs?|hours?|days?|weeks?|mo|months?|years?)\b/i);
    if (/^\s+(?:subscription\s+)?fees?\b/i.test(after.slice(time?.[0].length ?? 0))) continue;
    if (/\b(?:fee|cost|price)\s+(?:(?:of|is)\s+)?$/i.test(before)) continue;
    if (time || /\b(?:typical(?:ly)?|expected|estimated)\b/i.test(before)) return true;
  }
  // Token averages can lack a dollar amount. Require a quantity and a
  // monetary unit, so uptime and bandwidth averages remain valid.
  const average = sentence.match(
    /\baverag\w*\b.*?\b\d[\d.,]*\s+(\w+)\s+(?:per|a|each)\s+(?:hour|day|week|month|year)\b/i,
  );
  if (!average) return false;
  const unit = average[1]!;
  if (/^(?:[KMGT]i?B|[KMGT]?bps|[KMGT]?Wh)$/i.test(unit)) return false;
  return /^(?:tokens?|coins?|dollars?|cents?)$/i.test(unit) || /^x?[A-Z][A-Z0-9]+$/.test(unit);
}

const sentences = (text: string) => text.split(/(?<=[.!?])\s+/);

export function withoutTypicalEarnings(text: string): string {
  return sentences(text)
    .filter((sentence) => !statesTypicalEarnings(sentence))
    .join(" ")
    .trim();
}

/**
 * Catalog entries whose short_description states an earnings figure as typical.
 * Lists and meta descriptions show that line whole, so the build fails on it
 * (src/data/index.ts) and the fix goes in GeiserX/CashPilot services/.
 */
export function typicalEarningsInSummaries(services: Service[]): string[] {
  return services
    .filter((s) => s.shortDescription && sentences(s.shortDescription).some(statesTypicalEarnings))
    .map((s) => `${s.slug}: "${s.shortDescription}"`);
}

/** The catalog description as a page shows it. */
export const pageDescription = (s: Service) => withoutTypicalEarnings(s.detail.description);

/** One line for meta descriptions and the list: the catalog's short_description, else the first sentence of the description. */
export function oneLine(s: Service): string {
  const short = withoutTypicalEarnings(s.shortDescription ?? "");
  if (short) return short;
  const desc = pageDescription(s);
  const first = desc.match(/^.*?[.!?](\s|$)/)?.[0] ?? desc;
  return first.trim();
}

/** Every English catalog string a provider page can show, in page order. The extraction script and the pages use the same list. */
export function translatable(s: Service): string[] {
  const d = s.detail;
  const out = [
    oneLine(s),
    pageDescription(s),
    d.disclosure?.sells,
    d.disclosure?.thirdPartyTraffic,
    d.disclosure?.dataCollected,
    d.disclosure?.ispRisk,
    d.disclosure?.accountRules,
    s.minimumPayout,
    d.payFrequency,
    s.bonusReferee,
    s.note,
    d.hostingNote,
    d.setup,
    ...d.incidents.flatMap((i) => [i.title, i.summary]),
    ...(d.rating?.cons ?? []).map((c) => c.text),
    ...(d.rating?.pros ?? []).map((p) => p.text),
    ...Object.values(d.rating?.notes ?? {}),
    ...d.env.flatMap((e) => [e.label, e.description]),
  ];
  return [...new Set(out.filter((x): x is string => typeof x === "string" && x.trim() !== ""))];
}

/** Only flag a benefit the catalog actually describes for the new user. */
export function hasBonus(s: Pick<Service, "bonusReferee">): boolean {
  const text = s.bonusReferee?.trim();
  return !!text && !/^(?:nothing extra|nothing published|none published|no bonus)\b/i.test(text);
}
