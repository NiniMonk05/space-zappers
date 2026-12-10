import { afterEach, describe, expect, it } from 'vitest';
import { arrowDirection, moveFocus, navScope, pickNext } from './spatialNav';

const box = (left: number, top: number, width = 100, height = 40) => ({ left, top, width, height });

describe('pickNext', () => {
  // Game-over layout:  [PLAY AGAIN] [TRY FREE]
  //                    [SAVE]       [LEADERBOARD]
  const playAgain = box(0, 0);
  const others = [box(120, 0), box(0, 60), box(120, 60)];

  it('moves along the row and the column', () => {
    expect(pickNext(playAgain, others, 'right')).toBe(0);
    expect(pickNext(playAgain, others, 'down')).toBe(1);
    expect(pickNext(others[0], [playAgain, others[1], others[2]], 'down')).toBe(2);
  });

  it('finds nothing past the edge', () => {
    expect(pickNext(playAgain, others, 'left')).toBe(-1);
    expect(pickNext(playAgain, others, 'up')).toBe(-1);
  });

  it('prefers the control straight ahead over a nearer one off to the side', () => {
    const from = box(100, 0);
    const straightBelow = box(100, 100);
    const nearButAside = box(300, 50);
    expect(pickNext(from, [nearButAside, straightBelow], 'down')).toBe(1);
  });
});

describe('arrowDirection', () => {
  it('maps the arrow keys only', () => {
    expect(arrowDirection('ArrowUp')).toBe('up');
    expect(arrowDirection('ArrowRight')).toBe('right');
    expect(arrowDirection('Enter')).toBeNull();
  });
});

describe('navScope', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('is the page, the open dialog, or nothing while a menu is open', () => {
    expect(navScope()).toBe(document.body);
    document.body.innerHTML = '<div role="dialog" data-state="open" id="d"></div>';
    expect(navScope()).toBe(document.getElementById('d'));
    document.body.innerHTML = '<div role="dialog" data-state="closed"></div>';
    expect(navScope()).toBe(document.body);
    document.body.innerHTML = '<div role="menu" data-state="open"></div>';
    expect(navScope()).toBeNull();
  });
});

describe('moveFocus', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('with nothing focused, focuses the main button first', () => {
    document.body.innerHTML = '<button id="a">Free</button><button id="b" data-primary>Pay</button>';
    // jsdom does no layout: give the buttons a size so they count as visible
    for (const el of document.querySelectorAll('button')) {
      el.getBoundingClientRect = () => ({ ...box(0, 0), right: 100, bottom: 40, x: 0, y: 0, toJSON: () => ({}) });
    }
    expect(moveFocus('down', document.body)).toBe(true);
    expect(document.activeElement?.id).toBe('b');
  });
});
