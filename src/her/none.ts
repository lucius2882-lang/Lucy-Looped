// The committed default: no clip, so the app draws her bubble. Her real look stays private: on her own machine,
// and for this app in private/, which git never sees. `npm run her -- <her clip>` puts it there;
// metro.config.js then points "@lucy/her" at private/her.ts instead of this file.
export const HER_CLIP: number | null = null;
