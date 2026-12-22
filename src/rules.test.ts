import { describe, expect, it } from 'vitest';
import { check, checkAll } from './rules';
const at = (s: string, strict = false) => check(s, 1, strict, 2026);
describe('rules', () => {
  it('accepts a CIN with spaces and lowercase', () => expect(at(' u72900 mh2015ptc123456 ').status).toBe('valid'));
  it('accepts an LLPIN without a hyphen', () => expect(at('aab1234').id).toBe('AAB-1234'));
  it('reports length', () => expect(at('U72900MH2015PTC12345').errors[0]).toBe('Length is 20, expected 21.'));
  it('rejects a future year', () => expect(at('U72900MH2029PTC123456').errors[0]).toContain('2029'));
  it('warns or rejects unknown codes', () => {
    expect(at('U72900XX2015PTC123456').status).toBe('warning');
    expect(at('U72900XX2015PTC123456', true).status).toBe('invalid');
  });
  it('flags repeats and skips blanks', () => expect(checkAll('AAB-1234\n\naab1234')[1].duplicateOf).toBe(1));
});
