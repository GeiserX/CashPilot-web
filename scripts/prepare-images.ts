// One-off: crop the product screenshots that the site shows. The sources are the
// screenshots in the CashPilot, CashPilot-Desktop and CashPilot-android repos.
// Usage: bun scripts/prepare-images.ts <CashPilot> <CashPilot-Desktop> <CashPilot-android>
//
// Two kinds of output in src/assets/shots/:
// - "<name>.png": the whole first screen (2880 px wide), linked from each crop.
// - "<name>-crop.png": the part of the screen a visitor needs to read, at 2x.
//   Crops stay about 1000 to 1760 px wide, so the text is still readable when
//   the page shows them at 600 px or less.
import sharp from "sharp";

const [web, desktop, android] = process.argv.slice(2);
if (!web || !desktop || !android) {
  console.error("usage: bun scripts/prepare-images.ts <CashPilot> <CashPilot-Desktop> <CashPilot-android>");
  process.exit(2);
}
const out = "src/assets/shots";
const shots = `${web}/docs/images/screenshots`;
type Box = { left: number; top: number; width: number; height: number };
const screen: Box = { left: 0, top: 0, width: 2880, height: 1800 };
// The Desktop screen ends below the "Earned per day" chart: at 1800 px the cut
// goes through the date fields under it.
const desktopScreen: Box = { left: 0, top: 0, width: 2880, height: 1500 };

const crops: [string, string, Box | null][] = [
  // Whole screens, the targets of the crop links.
  [`${shots}/fleet.png`, "fleet.png", screen],
  [`${shots}/catalog.png`, "catalog.png", screen],
  [`${shots}/payouts.png`, "payouts.png", screen],
  [`${desktop}/docs/images/screenshots/02-dashboard.png`, "desktop-dashboard.png", desktopScreen],
  [`${android}/app/src/test/screenshots/screens/home_healthy_dark.png`, "android-home.png", null],
  // Crops for the tour.
  // Boxes for the 2026-12-10 demo screens (three boxes, security layers shown).
  [`${shots}/fleet.png`, "fleet-crop.png", { left: 40, top: 410, width: 995, height: 914 }],
  [`${shots}/payouts.png`, "payouts-crop.png", { left: 43, top: 1310, width: 1498, height: 490 }],
  [`${desktop}/docs/images/screenshots/02-dashboard.png`, "desktop-crop.png", { left: 0, top: 0, width: 1760, height: 603 }],
  [`${android}/app/src/test/screenshots/screens/home_healthy_dark.png`, "android-crop.png", { left: 0, top: 0, width: 822, height: 1345 }],
  // The phone hero: the balance cards, without the "Needs attention" list.
  [`${shots}/dashboard-mobile.png`, "hero-mobile.png", { left: 0, top: 0, width: 780, height: 765 }],
];
for (const [src, name, box] of crops) {
  let img = sharp(src);
  if (box) img = img.extract(box);
  await img.png({ compressionLevel: 9 }).toFile(`${out}/${name}`);
  console.log("wrote", name);
}

// The desktop hero: the top of the dashboard (balance, today, this month) joined
// to the placement grid and the "Earned per day" chart. The "Needs attention"
// list between them is left out: a first visit should see the product working.
// The tour and the docs still show how CashPilot reports problems.
// The hero.png in the repo (2880x1300) was cut this way from the demo-seed
// dashboard of 2026-12-10. Measure these two boxes again before you run this
// on a new dashboard.png: the boxes below match the older, 1135 px tall cut.
const top: Box = { left: 0, top: 0, width: 2880, height: 482 };
const bottom: Box = { left: 0, top: 1037, width: 2880, height: 653 };
const [a, b] = await Promise.all([
  sharp(`${shots}/dashboard.png`).extract(top).png().toBuffer(),
  sharp(`${shots}/dashboard.png`).extract(bottom).png().toBuffer(),
]);
await sharp({ create: { width: 2880, height: top.height + bottom.height, channels: 4, background: "#000" } })
  .composite([
    { input: a, top: 0, left: 0 },
    { input: b, top: top.height, left: 0 },
  ])
  .png({ compressionLevel: 9 })
  .toFile(`${out}/hero.png`);
console.log("wrote hero.png");

// The catalog crop: the group filter joined to the services running in the
// fleet. The "Your custom services" line between them is left out, because it
// is too wide to read at the size the tour shows.
const tabs: Box = { left: 40, top: 205, width: 1330, height: 80 };
const table: Box = { left: 40, top: 462, width: 1330, height: 660 };
const [t1, t2] = await Promise.all([tabs, table].map((x) => sharp(`${shots}/catalog.png`).extract(x).png().toBuffer()));
await sharp({ create: { width: tabs.width, height: tabs.height + table.height, channels: 4, background: "#000" } })
  .composite([
    { input: t1, top: 0, left: 0 },
    { input: t2, top: tabs.height, left: 0 },
  ])
  .png({ compressionLevel: 9 })
  .toFile(`${out}/catalog-crop.png`);
console.log("wrote catalog-crop.png");
