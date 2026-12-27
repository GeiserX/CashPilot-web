// Count strings. A key such as "home.categories.count" ("{count} services")
// has a sibling with "One" appended ("{count} service") for the counts the
// locale's plural rules call "one": 1 in English, 0 and 1 in French. Locales
// that word a count the same way for every number repeat the same string.
const rules = new Map<string, Intl.PluralRules>();

/** The key to read for count n in this locale: key + "One" or key itself. */
export function pluralKey(locale: string, key: string, n: number): string {
  let r = rules.get(locale);
  if (!r) rules.set(locale, (r = new Intl.PluralRules(locale)));
  return r.select(n) === "one" ? `${key}One` : key;
}
