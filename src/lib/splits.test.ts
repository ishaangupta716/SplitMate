import { describe, expect, it } from 'vitest';
import { equalSplit, initialPercentages, percentageAmounts, validateSplit } from './splits';

describe('split calculations', () => {
  it('splits equal amounts by user id and allocates remaining paise deterministically', () => {
    expect(equalSplit(10, [3, 1, 2])).toEqual([
      { userId: 1, value: 3.34, amount: 3.34 },
      { userId: 2, value: 3.33, amount: 3.33 },
      { userId: 3, value: 3.33, amount: 3.33 },
    ]);
  });

  it('assigns percentage rounding remainder to the last listed member', () => {
    const percentages = { 8: '33.33', 2: '33.33', 5: '33.34' };
    const result = percentageAmounts(100, percentages, [8, 2, 5]);
    expect(result.map((item) => item.amount)).toEqual([33.33, 33.33, 33.34]);
    expect(result.reduce((sum, item) => sum + item.amount, 0)).toBe(100);
  });

  it('creates percentages that total exactly 100', () => {
    const values = initialPercentages([1, 2, 3]);
    expect(Object.values(values).reduce((sum, value) => sum + Number(value), 0)).toBe(100);
  });

  it('rejects exact amounts that do not equal the expense total', () => {
    expect(validateSplit('EXACT', 100, { 1: '50', 2: '49.99' }, [1, 2])).toContain('add up');
  });

  it('accepts exact amounts that equal the expense total to the paise', () => {
    expect(validateSplit('EXACT', 100, { 1: '50.01', 2: '49.99' }, [1, 2])).toBeNull();
  });

  it('requires percentages to equal 100', () => {
    expect(validateSplit('PERCENTAGE', 200, { 1: '40', 2: '50' }, [1, 2])).toContain('100%');
    expect(validateSplit('PERCENTAGE', 200, { 1: '40', 2: '60' }, [1, 2])).toBeNull();
  });
});
