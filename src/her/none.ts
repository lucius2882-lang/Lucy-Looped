// The committed default: no look installed, so the app draws her bubble. Her real look stays private: on her own
// machine, and for this app in private/, which git never sees. `npm run her -- <her look>` puts it there;
// metro.config.js then points "@lucy/her" at private/her.ts instead of this file.
import type { HerLook } from "./types";

export const HER: HerLook | null = null;
