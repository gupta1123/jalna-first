import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptSports, formatAmount, rosterLabel } from '../src/carnival/public-data.ts';

const sport = overrides => ({ name: 'A new sport', icon: 'custom', categories: [], ...overrides });
const category = overrides => ({ event: 'A new sport|Youth', name: 'Youth', ...overrides });

test('missing and empty sports responses never produce a fallback catalogue', () => {
  for (const payload of [null, undefined, {}, []]) assert.deepEqual(adaptSports(payload), []);
});

test('uses changed roster, prices, formats and rule text from the API', () => {
  const [result] = adaptSports([sport({
    formats: ['Organiser-defined format'],
    categories: [category({ fee: 825, feeCurrency: 'USD', feeUnit: 'pair', rosterMin: 3, rosterMax: 5, maxAge: 14, rulesText: 'Published rules\nSecond line', prizes: [900, 400], approved: true })],
  })]);
  assert.deepEqual(result.format, ['Organiser-defined format']);
  assert.equal(result.categoryDetails[0].fee, 825);
  assert.equal(result.categoryDetails[0].feeUnit, 'pair');
  assert.equal(rosterLabel(result.categoryDetails[0]), '3–5');
  assert.equal(result.categoryDetails[0].rulesText, 'Published rules\nSecond line');
  assert.deepEqual(result.categoryDetails[0].prizes, [900, 400]);
  assert.equal(result.categoryDetails[0].approved, true);
});

test('distinguishes missing fees, explicit free entry and fees awaiting publication', () => {
  const [result] = adaptSports([sport({ categories: [category({ fee: 0 }), category({ fee: 800, feePending: true }), category({})] })]);
  assert.deepEqual(result.categoryDetails.map(item => item.fee), [0, null, null]);
});

test('does not invent format, roster, prize or approval information', () => {
  const [result] = adaptSports([sport({ categories: [category({})] })]);
  assert.deepEqual(result.format, []);
  assert.deepEqual(result.slots, []);
  assert.equal(rosterLabel(result.categoryDetails[0]), '');
  assert.deepEqual(result.categoryDetails[0].prizes, []);
  assert.equal(result.categoryDetails[0].approved, null);
  assert.equal(result.categoryDetails[0].rulesText, '');
});

test('uses the supplied currency and does not turn an unknown fee into zero', () => {
  assert.equal(formatAmount(null, 'INR', 'en-IN'), '');
  assert.equal(formatAmount(0, 'INR', 'en-IN'), '₹0');
  assert.equal(formatAmount(12, 'USD', 'en-US'), '$12');
});
