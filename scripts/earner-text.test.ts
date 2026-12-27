import { expect, test } from "bun:test";
import { toService } from "../src/data/fetch";
import { oneLine, pageDescription, typicalEarningsInSummaries, withoutTypicalEarnings } from "../src/lib/earner-text";

test.each(["GPU ~$0.048/hr", "GPU ~$0.20-0.40/hr", "Expected earnings after fees are $5."])(
  "rejects stale summaries and falls back to a useful sentence for %s",
  (short_description) => {
    const service = toService({ slug: "example", short_description, description: "Rent out a GPU. Set your price." });
    expect(typicalEarningsInSummaries([service])).toEqual(['example: "' + short_description + '"']);
    expect(oneLine(service)).toBe("Rent out a GPU.");
  },
);

test("keeps published rates and fees while dropping a monthly claim", () => {
  const terms = "A $2/month subscription fee applies. The rate is $0.10/GB.";
  expect(withoutTypicalEarnings(terms + " Hosts earn $5 a month.")).toBe(terms);
});

test.each([
  "Typically earns $0.10/GB.",
  "Nodes averaged 11.14 xBZZ per month.",
  "Hosts earn an average of 3 tokens per day.",
  "Hosts average $10 each month.",
])("rejects an earnings claim in summaries and descriptions: %s", (claim) => {
  const service = toService({ slug: "host", short_description: claim, description: "Share bandwidth. " + claim });
  expect(pageDescription(service)).toBe("Share bandwidth.");
  expect(typicalEarningsInSummaries([service])).toHaveLength(1);
});

test.each([
  "The rate is $0.10/GB.",
  "Shares bandwidth with average uptime per day reported in the dashboard.",
  "Nodes average 20 GB per day.",
])("keeps published rates and operational averages: %s", (text) => {
  const service = toService({ slug: "host", short_description: text, description: text });
  expect(typicalEarningsInSummaries([service])).toEqual([]);
  expect(pageDescription(service)).toBe(text);
});

test("the site does not import provider estimates from the catalog", () => {
  const data = { slug: "example", payment: { currency: "DPR" } };
  const estimate = { monthly_low: 5, monthly_high: 9, currency: "USD", per: "device" };
  expect(toService({ ...data, earnings: estimate })).toEqual(toService(data));
});
