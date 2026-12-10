import { describe, expect, it } from 'vitest';
import { generationSchema, usernameSchema, derivePersonality } from '@/lib/validation';
describe('untrusted generation input', () => {
  it('accepts any valid developer and normalizes surrounding whitespace', () => {
    expect(generationSchema.parse({ username: ' other-developer ', year: 2023 }).username).toBe(
      'other-developer',
    );
  });
  it.each([
    '@octocat',
    '../etc/passwd',
    'name--name',
    '-name',
    'name-',
    'https://github.com/user',
    'a'.repeat(40),
  ])('rejects invalid username %s', (value) =>
    expect(usernameSchema.safeParse(value).success).toBe(false),
  );
  it('rejects future and pre-GitHub years', () => {
    expect(
      generationSchema.safeParse({ username: 'octocat', year: new Date().getUTCFullYear() + 1 })
        .success,
    ).toBe(false);
    expect(generationSchema.safeParse({ username: 'octocat', year: 2007 }).success).toBe(false);
  });
  it('does not invent a personality from missing or zero activity', () => {
    expect(derivePersonality(null, 100)).toBeNull();
    expect(derivePersonality(0, 0)).toBeNull();
  });
});
