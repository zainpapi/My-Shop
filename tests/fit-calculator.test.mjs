import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBraSize } from '../assets/fit-calculator.js';

test('returns band, cup and sister sizes for inch measurements', () => {
  assert.deepEqual(calculateBraSize({ underbust: 32, bust: 36, unit: 'in' }), {
    ok: true,
    band: 32,
    cup: 'D',
    size: '32D',
    sisters: ['30DD/E', '34C'],
  });
});

test('rounds the underbust to the nearest even band and maps each cup step', () => {
  assert.equal(calculateBraSize({ underbust: 29, bust: 32, unit: 'in' }).size, '30B');
  assert.equal(calculateBraSize({ underbust: 30, bust: 36, unit: 'in' }).size, '30F');
  assert.equal(calculateBraSize({ underbust: 34, bust: 41.5, unit: 'in' }).cup, 'G');
});

test('converts centimetres before calculating', () => {
  const result = calculateBraSize({ underbust: 81.28, bust: 91.44, unit: 'cm' });
  assert.equal(result.ok, true);
  assert.equal(result.size, '32D');
});

test('omits sister sizes that fall outside the cup range', () => {
  const result = calculateBraSize({ underbust: 32, bust: 32.5, unit: 'in' });
  assert.deepEqual(result.sisters, ['30A']);
});

test('rejects missing, out-of-range and inverted measurements', () => {
  assert.equal(calculateBraSize({ underbust: '', bust: 36, unit: 'in' }).ok, false);
  assert.equal(calculateBraSize({ underbust: 20, bust: 36, unit: 'in' }).ok, false);
  assert.equal(calculateBraSize({ underbust: 36, bust: 34, unit: 'in' }).ok, false);
  assert.equal(calculateBraSize({ underbust: 36, bust: 36, unit: 'in' }).ok, false);
});
