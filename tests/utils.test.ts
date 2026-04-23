import { describe, expect, it } from 'vitest';
import { cn } from '../packages/shared/src/lib/utils';

describe('cn', () => {
  it('merges class names and drops falsy values', () => {
    const maybeHidden = null;
    expect(cn('px-2', undefined, maybeHidden, 'py-1')).toBe('px-2 py-1');
  });

  it('resolves conflicting tailwind classes with last one winning', () => {
    expect(cn('text-sm', 'text-lg')).toBe('text-lg');
    expect(cn('bg-red-500', 'bg-blue-500')).toBe('bg-blue-500');
  });
});
