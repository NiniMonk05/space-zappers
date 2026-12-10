/**
 * TV mode: the game on a television, played from the sofa with a remote control
 * (https://spacezappers.com/?tv=1). The remote sends one key at a time, so the cannon fires by
 * itself, and the UI is sized to be read from about 3 m. The desktop site is unchanged.
 */
export const TV_MODE = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tv') === '1';

/**
 * How much to enlarge page chrome (header, footer, dialogs) on the TV: 1.8 at a 1080 px high
 * window, growing with the window so text keeps the same share of the screen at any resolution
 * (body text about 1/25 of the screen height, readable from the sofa).
 */
export function tvZoom(): number {
  if (!TV_MODE) return 1;
  return Math.min(4, Math.max(1, window.innerHeight / 600));
}
