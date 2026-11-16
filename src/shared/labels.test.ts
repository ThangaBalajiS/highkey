import { describe, expect, it } from 'vitest';
import { isUnnamed } from './labels';

describe('isUnnamed', () => {
  it.each([undefined, null, '', '   ', 'Unnamed Shortcut', ' unnamed shortcut '])('treats %j as unnamed', (label) => {
    expect(isUnnamed(label)).toBe(true);
  });

  it.each(['Compose', 'New issue', 'Unnamed Shortcut 2'])('treats %j as named', (label) => {
    expect(isUnnamed(label)).toBe(false);
  });
});
