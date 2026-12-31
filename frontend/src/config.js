/** The name shown in the app. Changing it here changes it everywhere except index.html and the manifest. */
export const NAME = 'NutriSolver';

/** True in the single-file preview, where links, sharing and offline use can't work. */
export const PREVIEW = import.meta.env?.VITE_PREVIEW === '1';
