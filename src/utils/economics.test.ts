import test from 'node:test';
import assert from 'node:assert/strict';
import {
  simulateScenario,
  generateOptimizationCurve,
  findOptimalPoint,
  generateSensitivityHeatmap,
  generateSyntheticSalesData,
  computeLogLogRegression,
  parseSalesCsv,
  buildOptimizationCsv,
} from './economics';

test('simulateScenario computes constant elasticity demand and profit accurately', () => {
  // P0=50, Q0=1000, VC0=25, FC=10000, +10% price, e=-1.2, 0% inflation
  const res = simulateScenario(50, 1000, 25, 10000, 0.1, -1.2, 0);
  const expectedQty = 1000 * Math.pow(55 / 50, -1.2); // ~891.96
  assert.ok(Math.abs(res.price - 55) < 1e-6);
  assert.ok(Math.abs(res.qty - expectedQty) < 1e-6);
  assert.ok(Math.abs(res.revenue - 55 * expectedQty) < 1e-6);
  assert.ok(Math.abs(res.totalCost - (10000 + 25 * expectedQty)) < 1e-6);
  assert.ok(Math.abs(res.profit - (res.revenue - res.totalCost)) < 1e-6);
  assert.ok(Math.abs(res.breakEvenUnits - 10000 / 30) < 1e-6);
});

test('simulateScenario handles negative contribution margin cleanly', () => {
  // Price drops below variable cost (P1 = 20, VC1 = 25)
  const res = simulateScenario(50, 1000, 25, 10000, -0.6, -1.2, 0);
  assert.ok(res.contributionMargin < 0);
  assert.equal(res.breakEvenUnits, Number.POSITIVE_INFINITY);
  assert.equal(res.breakEvenRev, Number.POSITIVE_INFINITY);
});

test('generateOptimizationCurve spans -30% to +30% and finds optimal profit point', () => {
  const curve = generateOptimizationCurve(50, 1000, 25, 10000, -1.5, 0.03);
  assert.equal(curve.length, 61);
  assert.equal(curve[0].priceChangePct, -30);
  assert.equal(curve[60].priceChangePct, 30);

  const optimal = findOptimalPoint(curve);
  const maxProfit = Math.max(...curve.map((p) => p.profit));
  assert.equal(optimal.profit, maxProfit);
});

test('generateSensitivityHeatmap produces 10x9 profit matrix', () => {
  const heatmap = generateSensitivityHeatmap(50, 1000, 25, 10000, 0.03);
  assert.equal(heatmap.priceChanges.length, 10);
  assert.equal(heatmap.elasticities.length, 9);
  assert.equal(heatmap.matrix.length, 10);
  assert.equal(heatmap.matrix[0].length, 9);
});

test('computeLogLogRegression recovers synthetic elasticity accurately', () => {
  const data = generateSyntheticSalesData(50, 1000, -1.35);
  assert.equal(data.length, 104);

  const reg = computeLogLogRegression(data);
  assert.equal(reg.n, 104);
  // Slope should be close to -1.35 within realistic noise bounds
  assert.ok(reg.elasticity < -1.15 && reg.elasticity > -1.55, `Unexpected elasticity: ${reg.elasticity}`);
  assert.ok(reg.rSquared > 0.85, `Expected strong R^2, got ${reg.rSquared}`);
  assert.ok(reg.pValue < 1e-10, `Expected highly significant p-value, got ${reg.pValue}`);
});

test('parseSalesCsv validates headers and filters invalid rows', () => {
  const validCsv = [
    'date,price,quantity',
    '2026-01-01,45,1120',
    '2026-01-08,48,1040',
    '2026-01-15,50,1000',
    '2026-01-22,52,940',
    '2026-01-29,55,880',
  ].join('\n');

  const okRes = parseSalesCsv(validCsv);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.rows.length, 5);

  const badHeaderCsv = 'cost,units\n25,100\n';
  const badRes = parseSalesCsv(badHeaderCsv);
  assert.equal(badRes.ok, false);
  assert.ok(badRes.error?.includes('price'));

  const tooShortCsv = 'price,quantity\n50,100\n52,95\n';
  const shortRes = parseSalesCsv(tooShortCsv);
  assert.equal(shortRes.ok, false);
  assert.ok(shortRes.error?.includes('At least 5'));
});

test('buildOptimizationCsv produces valid CSV with 62 lines', () => {
  const curve = generateOptimizationCurve(50, 1000, 25, 10000, -1.2, 0.03);
  const csv = buildOptimizationCsv(curve);
  const lines = csv.split('\n');
  assert.equal(lines.length, 62);
  assert.ok(lines[0].startsWith('price_change_pct,new_price_eur'));
});
