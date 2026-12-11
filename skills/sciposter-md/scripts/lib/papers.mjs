// Poster sizes in millimetres. The size id carries the orientation.

const INCH = 25.4;

export const SIZES = {
  a0: { w: 841, h: 1189, label: 'A0 portrait' },
  'a0-landscape': { w: 1189, h: 841, label: 'A0 landscape' },
  a1: { w: 594, h: 841, label: 'A1 portrait' },
  'a1-landscape': { w: 841, h: 594, label: 'A1 landscape' },
  '36x48': { w: 36 * INCH, h: 48 * INCH, label: '36 x 48 in portrait' },
  '48x36': { w: 48 * INCH, h: 36 * INCH, label: '48 x 36 in landscape' },
};
export const SIZE_IDS = Object.keys(SIZES);
export const DEFAULT_SIZE = 'a0';

export const COLUMNS = [2, 3, 4];

/** The handout is always A4 portrait, in two columns. */
export const HANDOUT = { w: 210, h: 297, label: 'A4 handout' };

// Body text limits in points at A0. Other sizes scale by their short side.
export const BODY_PT = { min: 24, max: 46 };
// The handout is read in the hand, so it has its own limits.
export const HANDOUT_PT = { min: 7, max: 11 };

/** Scale factor against A0: the short side over 841 mm. */
export const scaleOf = (paper) => Math.min(paper.w, paper.h) / 841;

/** Columns when the author did not choose: 3 on portrait, 4 on landscape. */
export const defaultColumns = (paper) => (paper.w > paper.h ? 4 : 3);

export const HANDOUT_COLUMNS = 2;
