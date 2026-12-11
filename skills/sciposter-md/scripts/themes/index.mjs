// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import cobalt from './cobalt.mjs';
import journal from './journal.mjs';
import midnight from './midnight.mjs';
import field from './field.mjs';
import press from './press.mjs';

export const THEMES = Object.fromEntries([cobalt, journal, midnight, field, press].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'cobalt';
