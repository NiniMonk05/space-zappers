/** Keyboard rules shared by the game screen. */

const CONTROLS = 'button, a, input, textarea, select, summary, [role="button"], [role="menuitem"], [role="option"], [contenteditable="true"]';
const TYPING = 'input, textarea, select, [contenteditable="true"]';
/**
 * Radix renders dialogs, dropdown menus and select lists with these roles, marked
 * data-state="open" while open. Asking for the mark means an overlay that is fading out
 * (data-state="closed") no longer holds the keys, and a stray element with one of these roles
 * (a browser extension's, say) cannot switch the game's keys off.
 */
const OVERLAYS = ['dialog', 'alertdialog', 'menu', 'listbox'].map((role) => `[role="${role}"][data-state="open"]`).join(', ');

/**
 * Key presses that began while a dialog or menu was open. Back (Escape) closes the dialog before
 * the game's own listener runs, so by then the dialog is gone: without this, the Escape that
 * closed the leaderboard over the pause screen would also resume the game. A capture listener on
 * the window runs before everything else, so it sees the dialog still open.
 */
const startedInOverlay = new WeakSet<Event>();
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (document.querySelector(OVERLAYS)) startedInOverlay.add(e);
  }, { capture: true });
}

const targetOf = (e: KeyboardEvent) => (e.target instanceof Element ? e.target : null);

/**
 * Fire / start: the Space bar, or Enter. Enter is what a TV remote's OK button sends, so the
 * game is playable from a sofa. Enter keeps its normal job while a button, link or text field
 * has focus (pressing a focused button, submitting a form), so it only fires from the game.
 */
export function isFireKey(e: KeyboardEvent): boolean {
  if (e.key === ' ') return true;
  if (e.key !== 'Enter') return false;
  return !targetOf(e)?.closest(CONTROLS);
}

/**
 * The key is not for the game: the player is typing in a field, or a dialog or menu is open.
 * The game must then leave the key alone: no move, no shot, no unpause, and no preventDefault
 * (so Tab, Enter on a Close button, and the letters a and d in a text field all work).
 */
export function keyBelongsElsewhere(e: KeyboardEvent, root: ParentNode = document): boolean {
  if (targetOf(e)?.closest(TYPING)) return true;
  return startedInOverlay.has(e) || root.querySelector(OVERLAYS) !== null;
}

/** The key was pressed on a button, link, menu item or field, which handles Enter and Space itself. */
export function isOnControl(e: KeyboardEvent): boolean {
  return targetOf(e)?.closest(CONTROLS) != null;
}

/** The player is typing in a field: arrows move the text cursor there, not the focus. */
export function isTyping(e: KeyboardEvent): boolean {
  return targetOf(e)?.closest(TYPING) != null;
}
