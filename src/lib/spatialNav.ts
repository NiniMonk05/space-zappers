/**
 * Arrow-key focus movement between buttons, for players with a TV remote (no mouse, no Tab):
 * Up/Down/Left/Right moves focus to the nearest control in that direction.
 */

export type Direction = 'up' | 'down' | 'left' | 'right';

interface Box { left: number; top: number; width: number; height: number }

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [role="button"], [tabindex]:not([tabindex="-1"])';
/** Radix marks open dropdown menus and select lists this way; they move focus with arrows themselves. */
const OPEN_MENU = '[role="menu"][data-state="open"], [role="listbox"][data-state="open"]';
const OPEN_DIALOG = '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]';

const DIRECTIONS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

export function arrowDirection(key: string): Direction | null {
  return DIRECTIONS[key] ?? null;
}

/**
 * Where arrow keys move focus: inside the open dialog, else the whole page.
 * Null while a dropdown menu or select list is open, which handles its own arrows.
 */
export function navScope(doc: Document = document): Element | null {
  if (doc.querySelector(OPEN_MENU)) return null;
  const dialogs = doc.querySelectorAll(OPEN_DIALOG);
  return dialogs.length > 0 ? dialogs[dialogs.length - 1] : doc.body;
}

/**
 * The candidate nearest to `from` in direction `dir`, or -1. Distance along the direction counts
 * once and sideways offset counts double, so the pick stays in the same row or column when it can.
 */
export function pickNext(from: Box, candidates: Box[], dir: Direction): number {
  const fx = from.left + from.width / 2;
  const fy = from.top + from.height / 2;
  let best = -1;
  let bestScore = Infinity;
  candidates.forEach((box, i) => {
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const along = dir === 'right' ? cx - fx : dir === 'left' ? fx - cx : dir === 'down' ? cy - fy : fy - cy;
    if (along <= 1) return;
    const sideways = dir === 'left' || dir === 'right' ? Math.abs(cy - fy) : Math.abs(cx - fx);
    const score = along + 2 * sideways;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

function isVisible(el: HTMLElement): boolean {
  const box = el.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return false;
  if (el.closest('[aria-hidden="true"], [inert]')) return false;
  return getComputedStyle(el).visibility !== 'hidden';
}

function scrollableIn(scope: Element, from: Element | null): HTMLElement | null {
  const canScroll = (el: Element): el is HTMLElement =>
    el instanceof HTMLElement && el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY);
  for (let el = from; el && scope.contains(el); el = el.parentElement) {
    if (canScroll(el)) return el;
  }
  return Array.from(scope.querySelectorAll('*')).find(canScroll) ?? null;
}

/**
 * Move focus one step in `dir` within `scope`. With nothing focused yet, focus the scope's main
 * control ([data-primary]) or its first one. With no control that way, Up/Down scroll a list
 * instead (the leaderboard). Returns whether anything happened, so the caller can preventDefault.
 */
export function moveFocus(dir: Direction, scope: Element): boolean {
  const controls = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isVisible);
  const active = document.activeElement instanceof HTMLElement && scope.contains(document.activeElement) && document.activeElement !== scope
    ? document.activeElement
    : null;

  if (!active) {
    const first = controls.find((el) => el.hasAttribute('data-primary')) ?? controls[0];
    if (!first) return false;
    first.focus();
    return true;
  }

  const others = controls.filter((el) => el !== active && !active.contains(el));
  const next = pickNext(active.getBoundingClientRect(), others.map((el) => el.getBoundingClientRect()), dir);
  if (next >= 0) {
    others[next].focus();
    others[next].scrollIntoView?.({ block: 'nearest' });
    return true;
  }

  if (dir === 'up' || dir === 'down') {
    const list = scrollableIn(scope, active);
    if (list) {
      list.scrollBy({ top: (dir === 'down' ? 1 : -1) * list.clientHeight * 0.6, behavior: 'smooth' });
      return true;
    }
  }
  return false;
}
