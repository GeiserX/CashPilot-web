import { expect, test } from "bun:test";
import { toService } from "../src/data/fetch";
import { oneLine, typicalEarningsInSummaries, withoutTypicalEarnings } from "../src/lib/earner-text";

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

test("the site does not import provider estimates from the catalog", () => {
  const data = { slug: "example", payment: { currency: "DPR" } };
  const estimate = { monthly_low: 5, monthly_high: 9, currency: "USD", per: "device" };
  expect(toService({ ...data, earnings: estimate })).toEqual(toService(data));
});
