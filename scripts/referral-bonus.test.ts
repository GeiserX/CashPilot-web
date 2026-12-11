import { expect, test } from "bun:test";
import { hasBonus } from "../src/lib/earner-text";

test.each([
  null,
  " ",
  "Nothing extra; the bonus never reduces what the referee earns",
  "None published",
  " Nothing published; the current terms are shown in the account ",
  "No bonus, and the referral does not reduce your earnings",
])("does not advertise a bonus for %s", (bonusReferee) => {
  expect(hasBonus({ bonusReferee })).toBe(false);
});

test.each(["$3 sign-up bonus with this link", "No fee plus 10% bonus", "5% off with a coupon"])(
  "keeps a real benefit for %s",
  (bonusReferee) => {
    expect(hasBonus({ bonusReferee })).toBe(true);
  },
);
