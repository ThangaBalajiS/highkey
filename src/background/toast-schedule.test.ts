import { describe, expect, it } from 'vitest';
import { recordToast, shouldShowToast } from './toast-schedule';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe('community toast schedule', () => {
  it('shows the toast the first time a site with packs is opened', () => {
    expect(shouldShowToast(undefined, 0)).toBe(true);
  });

  it('waits a day after the first toast', () => {
    const shown = recordToast(undefined, 0);

    expect(shouldShowToast(shown, 23 * HOUR)).toBe(false);
    expect(shouldShowToast(shown, DAY)).toBe(true);
  });

  it('doubles the wait each time, up to once a week', () => {
    let history = recordToast(undefined, 0);
    let now = 0;
    const waits: number[] = [];

    for (let i = 0; i < 6; i++) {
      let wait = 0;
      while (!shouldShowToast(history, now + wait)) wait += HOUR;
      waits.push(wait / DAY);
      now += wait;
      history = recordToast(history, now);
    }

    expect(waits).toEqual([1, 2, 4, 7, 7, 7]);
  });
});
