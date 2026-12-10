import { describe, expect, test } from 'vitest';

import { formatNumber } from '../formatNumber';

describe('formatNumber', () => {
  test.each([
    ['-1.5', false, true, '-1'],
    ['1.5', false, true, '1'],
    ['-1.5', true, true, '-1.5'],
    ['-1.5', false, false, '1'],
    ['-1.5', true, false, '1.5'],
    ['-1.2.3', true, true, '-1.23'],
    ['-1.2.3', true, false, '1.23'],
    ['-1.2.3', false, true, '-1'],
    ['--1.5', true, true, '-1.5'],
    ['1.2.3', true, true, '1.23'],
    ['--1', false, false, '1'],
    ['.5', true, true, '.5'],
    ['-', true, true, '-'],
    ['', true, true, ''],
  ])('formats %s with allowDecimal=%s and allowNegative=%s', (value, allowDecimal, allowNegative, expected) => {
    expect(formatNumber(value, allowDecimal, allowNegative)).toBe(expected);
  });

  test('allows decimals and negative values by default', () => {
    expect(formatNumber('-1.5')).toBe('-1.5');
  });
});
