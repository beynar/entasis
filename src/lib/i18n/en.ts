import * as messages from './en.messages.js';

type Widen<T> = T extends string ? string : T;

/** Every message, by key. Derived from the English catalog, so every locale supplies the same keys. */
export type Messages = { [Key in keyof typeof messages]: Widen<(typeof messages)[Key]> };

/** The whole English catalog. Components never import it: see `en.messages.ts`. */
export const en: Messages = { ...messages };
