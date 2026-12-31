/** The name shown in the app. Changing it here changes it everywhere except index.html and the manifest. */
export const NAME = 'NutriSolver';

/** True in the single-file preview, where links, sharing and offline use can't work. */
export const PREVIEW = import.meta.env?.VITE_PREVIEW === '1';

/** Why and how to add the app on an iPhone. The steps are from Apple's guide for iOS 26 and 27. Without the last switch, the icon is only a bookmark. */
export const HOME_SCREEN = 'Safari clears a site’s data after 7 days without a visit. The Home Screen version isn’t affected, but it starts its own list, so add it early: tap Share (it may be under the three-dot button), then Add to Home Screen, and turn on Open as Web App.';
