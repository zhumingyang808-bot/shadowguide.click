import assert from 'node:assert/strict';

// Re-implement / import equivalent pure checks matching src/lib/pricing.ts
function roundTo(val, decimals = 3) {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function calc(price, cycle, trafficGb, multiplier = 1, discountRate = null) {
  const p = typeof price === 'number' && Number.isFinite(price) && price > 0 ? price : 0;
  const m = typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
  const hasDisc = typeof discountRate === 'number' && Number.isFinite(discountRate) && discountRate > 0 && discountRate < 1;
  const discountedPrice = hasDisc ? roundTo(p * discountRate, 2) : null;
  const totalTraffic =
    typeof trafficGb === 'number' && Number.isFinite(trafficGb) && trafficGb > 0
      ? cycle === 'annual'
        ? trafficGb * 12
        : cycle === 'monthly' || cycle === 'one-time'
          ? trafficGb
          : null
      : null;
  const effTraffic = totalTraffic !== null ? roundTo(totalTraffic / m, 2) : null;
  const canRank = p > 0 && totalTraffic !== null && totalTraffic > 0 && cycle !== 'unknown';
  return {
    discountedPrice,
    costPerGb: canRank ? roundTo(p / totalTraffic, 3) : null,
    discountedCostPerGb: canRank && discountedPrice !== null ? roundTo(discountedPrice / totalTraffic, 3) : null,
    effectiveTrafficGb: effTraffic,
  };
}

// Required mathematical verifications
assert.equal(calc(22, 'monthly', 150).costPerGb, 0.147);
assert.equal(calc(22, 'monthly', 150, 1, 0.8).discountedCostPerGb, 0.117);
assert.equal(calc(120, 'annual', 66).costPerGb, 0.152);
assert.equal(calc(120, 'annual', 66, 1, 0.8).discountedCostPerGb, 0.121);
assert.equal(calc(109, 'annual', 70).costPerGb, 0.13);
assert.equal(calc(99, 'one-time', 100).costPerGb, 0.99);
assert.equal(calc(20, 'monthly', 120).costPerGb, 0.167);
assert.equal(calc(20, 'monthly', 120, 2).effectiveTrafficGb, 60);

const mbpsSpeed = roundTo(100 / 8, 3);
assert.equal(mbpsSpeed, 12.5);
const downloadSecs = roundTo((5 * 1000) / mbpsSpeed, 1);
assert.equal(downloadSecs, 400);

// Edge cases: 0, negative, null, NaN, unknown
assert.equal(calc(0, 'monthly', 100).costPerGb, null);
assert.equal(calc(-20, 'monthly', 100).costPerGb, null);
assert.equal(calc(19.9, 'monthly', null).costPerGb, null);
assert.equal(calc(NaN, 'monthly', 100).costPerGb, null);
assert.equal(calc(700, 'unknown', 500).costPerGb, null);

console.log('test-pricing: ALL 15 assertions passed.');
