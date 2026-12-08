import assert from 'node:assert/strict';
import test from 'node:test';
import { sumBy } from './stats.js';

test('sumBy aggregates numeric metric fields', () => {
  assert.deepEqual(sumBy([
    { reach: 10, impressions: 20, engagement: 3, clicks: 4, conversions: 1, sales: 50, expenses: 12 },
    { reach: 5, impressions: 10, engagement: 2, clicks: 1, conversions: 0, sales: 20, expenses: 5 },
  ]), {
    reach: 15, impressions: 30, engagement: 5, clicks: 5, conversions: 1, sales: 70, expenses: 17,
  });
});

test('sumBy handles empty or malformed values without NaN', () => {
  const totals = sumBy([{ clicks: 'bad', sales: null }, {}]);
  assert.equal(totals.clicks, 0);
  assert.equal(totals.sales, 0);
  assert.ok(Object.values(sumBy([])).every(Number.isFinite));
});
