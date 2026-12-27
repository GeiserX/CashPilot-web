// The whole screens behind "A look inside" on the home page. Each one has its
// own page, /screens/<key>/, which the crop on the home page links to.
import fleet from "../assets/shots/fleet.png";
import catalog from "../assets/shots/catalog.png";
import payouts from "../assets/shots/payouts.png";
import desktop from "../assets/shots/desktop-dashboard.png";
import android from "../assets/shots/android-home.png";

export const TOUR_SCREENS = { fleet, catalog, payouts, desktop, android } as const;
export type TourScreen = keyof typeof TOUR_SCREENS;
