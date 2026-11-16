// What the binder names a shortcut when the element has no text or aria-label
export const UNNAMED_LABEL = 'Unnamed Shortcut';

// Community packs are browsed by name, so a blank or default name tells nobody what a shortcut does
export function isUnnamed(label: string | null | undefined): boolean {
  const name = (label ?? '').trim();
  return !name || name.toLowerCase() === UNNAMED_LABEL.toLowerCase();
}
