// Translations of catalog text for the earner pages: descriptions, disclosures,
// cited pros and cons, incidents, setup notes. The catalog is English; one file
// per locale and earner, src/data/earners-i18n/<locale>/<slug>.json, holds
//
//   { "<source hash>": { "en": "<the English string>", "text": "<translation>" } }
//
// keyed by the first 12 hex digits of the SHA-256 of the English string (the
// same hash CashPilot's services/_i18n uses). A lookup hashes today's English:
// when the catalog changes a sentence, its old translation no longer matches
// and the page shows the new English, marked lang="en", never a stale
// translation. `bun scripts/earners-i18n.ts <locale>` writes the missing
// entries for a translator and drops the ones nothing uses any more.
import { sourceHash, type Service, type SiteData } from "../data/fetch";
import { catalogText, type CatalogText } from "./catalog-text";
import type { Translator } from "../i18n";
import { typedCode } from "./typed-codes";

type Memory = Record<string, { en: string; text: string }>;
const files = import.meta.glob<Memory>("../data/earners-i18n/*/*.json", { eager: true, import: "default" });

function memory(locale: string, slug: string): Memory | undefined {
  return files[`../data/earners-i18n/${locale}/${slug}.json`];
}

/** A catalog string in the page's locale, or the English one marked lang="en". */
export function tr(locale: string, slug: string, english: string | null | undefined): CatalogText | null {
  if (!english) return null;
  if (locale === "en") return { text: english };
  const hit = memory(locale, slug)?.[sourceHash(english)];
  return hit?.text?.trim() ? { text: hit.text } : { text: english, lang: "en" };
}

/**
 * Bonus, minimum payout and requirement note: CashPilot's own translations
 * first (services/_i18n, which also guard referral codes), then this memory.
 */
export function trField(data: SiteData, t: Translator, s: Service, field: "referral.bonus.referee" | "payment.minimum_payout" | "requirements.note"): CatalogText | null {
  const own = catalogText(data, t, s, field);
  if (!own || !own.lang) return own;
  const mine = tr(t.locale.code, s.slug, own.text);
  // A referral code named in the English must survive the translation byte for byte.
  const codes = [s.code, s.codeEntry, typedCode(s)?.code].filter((c): c is string => Boolean(c) && own.text.includes(c!));
  return mine && !mine.lang && codes.every((c) => mine.text.includes(c)) ? mine : own;
}

export { translatable } from "./earner-text";
