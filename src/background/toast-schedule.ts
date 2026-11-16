const DAY = 24 * 60 * 60 * 1000;

// Waits between "community shortcuts available" toasts on one site: a day, then
// two, then four, then at most weekly, so new packs still get mentioned
const WAITS = [DAY, 2 * DAY, 4 * DAY, 7 * DAY];

export interface ToastHistory {
  lastShownAt: number;
  timesShown: number;
}

export function shouldShowToast(history: ToastHistory | undefined, now: number): boolean {
  if (!history) return true;
  const wait = WAITS[Math.min(history.timesShown, WAITS.length) - 1];
  return now - history.lastShownAt >= wait;
}

export function recordToast(history: ToastHistory | undefined, now: number): ToastHistory {
  return { lastShownAt: now, timesShown: (history?.timesShown ?? 0) + 1 };
}
