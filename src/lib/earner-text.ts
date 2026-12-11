// Catalog text helpers with no page or Vite imports, so scripts run under Bun
// (scripts/earners-i18n.ts) and the pages share one list of strings.
import type { Service } from "../data/fetch";

/**
 * The site never states an earnings figure as typical (AGENTS.md). A catalog
 * sentence that does ("typical $4-8/month", "typically earns $0.20-0.40/hr",
 * "nodes averaged 11.14 xBZZ per month (under $1/month)") is left out of the
 * page until the catalog drops it.
 */
export function withoutTypicalEarnings(text: string): string {
  return text
    .split(/(?<=[.!?])\s+/)
    .filter(
      (sentence) =>
        !/\btypical(ly)?\b[^.]*\$\s?\d/i.test(sentence) &&
        !/\baverag\w*\b.*\b(per|a|each)\s+(hour|day|week|month|year)\b/i.test(sentence) &&
        !/\$\s?\d[\d.,]*\s?\/\s?(hr|hour|day|week|mo|month|year)\b/i.test(sentence),
    )
    .join(" ")
    .trim();
}

/** The catalog description as a page shows it. */
export const pageDescription = (s: Service) => withoutTypicalEarnings(s.detail.description);

/** One line for meta descriptions and the list: the catalog's short_description, else the first sentence of the description. */
export function oneLine(s: Service): string {
  if (s.shortDescription) return s.shortDescription;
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
