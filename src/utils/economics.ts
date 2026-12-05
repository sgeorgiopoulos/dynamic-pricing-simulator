export interface SimulationParams {
  p0: number; // Current unit price (€)
  q0: number; // Current sales volume (units)
  vc0: number; // Current unit variable cost (€)
  fc: number; // Fixed costs (€)
  priceChangePct: number; // e.g., 5 for +5%
  elasticity: number; // e.g., -1.20
  costInflationPct: number; // e.g., 3 for +3%
}

export interface ScenarioResult {
  price: number;
  qty: number;
  vc: number;
  revenue: number;
  totalCost: number;
  profit: number;
  marginPct: number;
  contributionMargin: number;
  breakEvenUnits: number;
  breakEvenRev: number;
}

export interface OptimizationPoint extends ScenarioResult {
  priceChangePct: number;
}

export interface HeatmapData {
  priceChanges: number[]; // percentages e.g. -20 to +25
  elasticities: number[]; // e.g. -2.5 to -0.5
  matrix: number[][]; // rows = priceChanges, cols = elasticities
}

export interface SalesObservation {
  date: string;
  price: number;
  quantity: number;
}

export interface RegressionPoint {
  logP: number;
  logQ: number;
  price: number;
  quantity: number;
  date: string;
}

export interface RegressionResult {
  elasticity: number; // slope
  intercept: number;
  rSquared: number;
  pValue: number;
  tStat: number;
  standardError: number;
  n: number;
  points: RegressionPoint[];
}

export interface CsvParseResult {
  ok: boolean;
  rows: SalesObservation[];
  error?: string;
}

export const DEFAULT_SIMULATION_PARAMS: SimulationParams = {
  p0: 50,
  q0: 1000,
  vc0: 25,
  fc: 10000,
  priceChangePct: 5,
  elasticity: -1.2,
  costInflationPct: 3,
};

export interface ScenarioPreset {
  id: string;
  label: string;
  description: string;
  priceChangePct: number;
  elasticity: number;
  costInflationPct: number;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'baseline-plan',
    label: 'Modest Pass-Through',
    description: '+5% price increase under 3% variable cost inflation',
    priceChangePct: 5,
    elasticity: -1.2,
    costInflationPct: 3,
  },
  {
    id: 'inflation-shock',
    label: 'High Inflation Shock',
    description: '+12% cost inflation with +10% price pass-through',
    priceChangePct: 10,
    elasticity: -1.2,
    costInflationPct: 12,
  },
  {
    id: 'volume-promo',
    label: 'Volume Discount',
    description: '-15% promotional cut in an elastic market (ε = -2.1)',
    priceChangePct: -15,
    elasticity: -2.1,
    costInflationPct: 2,
  },
  {
    id: 'premium-inelastic',
    label: 'Inelastic Pricing Power',
    description: '+15% premium uplift with sticky demand (ε = -0.6)',
    priceChangePct: 15,
    elasticity: -0.6,
    costInflationPct: 4,
  },
];

/**
 * Computes scenario metrics using a Constant Elasticity Demand Function:
 * Q1 = Q0 * (P1 / P0) ^ elasticity
 */
export function simulateScenario(
  p0: number,
  q0: number,
  vc0: number,
  fc: number,
  priceChangeFrac: number,
  elasticity: number,
  costInflationFrac: number
): ScenarioResult {
  const safeP0 = Math.max(0.01, p0);
  const safeQ0 = Math.max(0, q0);
  const safeVc0 = Math.max(0, vc0);
  const safeFc = Math.max(0, fc);

  const p1 = Math.max(0.01, safeP0 * (1 + priceChangeFrac));
  const vc1 = safeVc0 * (1 + costInflationFrac);

  const q1 = safeQ0 * Math.pow(p1 / safeP0, elasticity);
  const revenue = p1 * q1;
  const totalCost = safeFc + vc1 * q1;
  const profit = revenue - totalCost;
  const marginPct = revenue > 0 ? (profit / revenue) * 100 : 0;

  const contributionMargin = p1 - vc1;
  const breakEvenUnits =
    contributionMargin > 0 ? safeFc / contributionMargin : Number.POSITIVE_INFINITY;
  const breakEvenRev = Number.isFinite(breakEvenUnits)
    ? breakEvenUnits * p1
    : Number.POSITIVE_INFINITY;

  return {
    price: p1,
    qty: q1,
    vc: vc1,
    revenue,
    totalCost,
    profit,
    marginPct,
    contributionMargin,
    breakEvenUnits,
    breakEvenRev,
  };
}

/**
 * Generates 61 scenario points from -30% to +30% price change in 1% increments.
 */
export function generateOptimizationCurve(
  p0: number,
  q0: number,
  vc0: number,
  fc: number,
  elasticity: number,
  costInflationFrac: number
): OptimizationPoint[] {
  const points: OptimizationPoint[] = [];
  for (let pct = -30; pct <= 30; pct += 1) {
    const res = simulateScenario(p0, q0, vc0, fc, pct / 100, elasticity, costInflationFrac);
    points.push({
      ...res,
      priceChangePct: pct,
    });
  }
  return points;
}

export function findOptimalPoint(curve: OptimizationPoint[]): OptimizationPoint {
  let best = curve[0];
  for (const pt of curve) {
    if (pt.profit > best.profit) {
      best = pt;
    }
  }
  return best;
}

/**
 * Generates a 10x9 Profit Sensitivity Matrix across Price Changes (-20% to +25%)
 * and Assumed Elasticities (-2.50 to -0.50).
 */
export function generateSensitivityHeatmap(
  p0: number,
  q0: number,
  vc0: number,
  fc: number,
  costInflationFrac: number
): HeatmapData {
  const priceChanges = [-20, -15, -10, -5, 0, 5, 10, 15, 20, 25];
  const elasticities = [-2.5, -2.25, -2.0, -1.75, -1.5, -1.25, -1.0, -0.75, -0.5];

  const matrix = priceChanges.map((pct) =>
    elasticities.map(
      (el) => simulateScenario(p0, q0, vc0, fc, pct / 100, el, costInflationFrac).profit
    )
  );

  return {
    priceChanges,
    elasticities,
    matrix,
  };
}

/**
 * Deterministic PRNG (Mulberry32) + Box-Muller normal sampler so sample data
 * is reproducible across browser and tests.
 */
function createSeededRng(seed: number) {
  let a = seed >>> 0;
  return function nextFloat(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleNormal(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Generates 104 weeks (2 years) of realistic weekly price & demand observations.
 */
export function generateSyntheticSalesData(
  p0: number,
  q0: number,
  trueElasticity = -1.35
): SalesObservation[] {
  const rng = createSeededRng(42);
  const rows: SalesObservation[] = [];
  const endDate = new Date('2026-11-29T00:00:00Z');
  const weekMs = 7 * 24 * 60 * 60 * 1000;

  for (let i = 103; i >= 0; i -= 1) {
    const dt = new Date(endDate.getTime() - i * weekMs);
    const dateStr = dt.toISOString().slice(0, 10);

    const rawPrice = p0 + sampleNormal(rng) * (p0 * 0.14);
    const price = Math.round(Math.min(p0 * 1.35, Math.max(p0 * 0.65, rawPrice)) * 100) / 100;
    const noise = sampleNormal(rng) * 0.045;
    const rawQty = q0 * Math.pow(price / p0, trueElasticity) * Math.exp(noise);
    const quantity = Math.max(1, Math.round(rawQty));

    rows.push({ date: dateStr, price, quantity });
  }

  return rows;
}

// Lanczos approximation for ln(Gamma(z))
function logGamma(z: number): number {
  const coeffs = [
    76.18009172947146,
    -86.50532032941677,
    24.01409824083091,
    -1.231739572450155,
    0.001208650973866179,
    -0.000005395239384953,
  ];
  let y = z;
  let tmp = z + 5.5;
  tmp -= (z + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < coeffs.length; j += 1) {
    y += 1;
    ser += coeffs[j] / y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / z);
}

// Continued fraction for incomplete beta I_x(a, b)
function betacf(a: number, b: number, x: number): number {
  const MAXIT = 200;
  const EPS = 3e-12;
  const FPMIN = 1e-30;

  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= MAXIT; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;

    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

function regularizedIncompleteBeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x)
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

function twoTailedStudentTPValue(absT: number, df: number): number {
  if (df <= 0 || !Number.isFinite(absT)) return 0;
  if (absT === 0) return 1;
  const x = df / (df + absT * absT);
  return regularizedIncompleteBeta(df / 2, 0.5, x);
}

/**
 * Estimates Price Elasticity of Demand via OLS Log-Log Regression:
 * ln(Q) = alpha + epsilon * ln(P) + u
 */
export function computeLogLogRegression(data: SalesObservation[]): RegressionResult {
  const valid = data.filter((d) => d.price > 0 && d.quantity > 0);
  const n = valid.length;
  if (n < 3) {
    throw new Error('At least 3 positive observations are required for OLS regression.');
  }

  const points: RegressionPoint[] = valid.map((d) => ({
    logP: Math.log(d.price),
    logQ: Math.log(d.quantity),
    price: d.price,
    quantity: d.quantity,
    date: d.date,
  }));

  const meanX = points.reduce((acc, pt) => acc + pt.logP, 0) / n;
  const meanY = points.reduce((acc, pt) => acc + pt.logQ, 0) / n;

  let sxx = 0;
  let syy = 0;
  let sxy = 0;

  for (const pt of points) {
    const dx = pt.logP - meanX;
    const dy = pt.logQ - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }

  if (sxx === 0) {
    throw new Error('Price variance is zero; cannot estimate demand elasticity.');
  }

  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const rSquared = syy > 0 ? Math.min(1, Math.max(0, (sxy * sxy) / (sxx * syy))) : 0;

  let sse = 0;
  for (const pt of points) {
    const resid = pt.logQ - (intercept + slope * pt.logP);
    sse += resid * resid;
  }

  const df = n - 2;
  const mse = df > 0 ? sse / df : 0;
  const standardError = Math.sqrt(mse / sxx);
  const tStat = standardError > 0 ? slope / standardError : 0;
  const pValue = standardError > 0 ? twoTailedStudentTPValue(Math.abs(tStat), df) : 0;

  return {
    elasticity: slope,
    intercept,
    rSquared,
    pValue,
    tStat,
    standardError,
    n,
    points,
  };
}

/**
 * Parses and validates user-uploaded sales CSV files containing 'price' and 'quantity' columns.
 */
export function parseSalesCsv(csvText: string): CsvParseResult {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      ok: false,
      rows: [],
      error: 'CSV file is empty or missing data rows.',
    };
  }

  const delimiter = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const headers = lines[0].split(delimiter).map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));

  const priceIdx = headers.indexOf('price');
  const qtyIdx = headers.indexOf('quantity');
  const dateIdx = headers.indexOf('date');

  if (priceIdx === -1 || qtyIdx === -1) {
    return {
      ok: false,
      rows: [],
      error: "CSV must include both 'price' and 'quantity' column headers.",
    };
  }

  const rows: SalesObservation[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    const price = Number(cols[priceIdx]);
    const quantity = Number(cols[qtyIdx]);
    if (Number.isFinite(price) && Number.isFinite(quantity) && price > 0 && quantity > 0) {
      rows.push({
        date: dateIdx !== -1 && cols[dateIdx] ? cols[dateIdx] : `Obs ${i}`,
        price,
        quantity,
      });
    }
  }

  if (rows.length < 5) {
    return {
      ok: false,
      rows,
      error: `Found only ${rows.length} valid positive rows. At least 5 valid observations are needed for OLS estimation.`,
    };
  }

  return { ok: true, rows };
}

export function buildOptimizationCsv(curve: OptimizationPoint[]): string {
  const header = [
    'price_change_pct',
    'new_price_eur',
    'projected_volume_units',
    'unit_variable_cost_eur',
    'projected_revenue_eur',
    'total_cost_eur',
    'net_profit_eur',
    'profit_margin_pct',
    'break_even_units',
  ].join(',');

  const body = curve.map((r) =>
    [
      r.priceChangePct.toFixed(0),
      r.price.toFixed(2),
      r.qty.toFixed(1),
      r.vc.toFixed(2),
      r.revenue.toFixed(2),
      r.totalCost.toFixed(2),
      r.profit.toFixed(2),
      r.marginPct.toFixed(2),
      Number.isFinite(r.breakEvenUnits) ? r.breakEvenUnits.toFixed(1) : 'Unreachable',
    ].join(',')
  );

  return [header, ...body].join('\n');
}

export function buildSalesCsv(rows: SalesObservation[]): string {
  const header = 'date,price,quantity';
  const body = rows.map((r) => `${r.date},${r.price.toFixed(2)},${r.quantity}`);
  return [header, ...body].join('\n');
}

export function formatEur(value: number, compact = false): string {
  if (!Number.isFinite(value)) return 'Unreachable';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (compact && abs >= 1000) {
    return `${sign}€${(abs / 1000).toFixed(1)}k`;
  }
  return `${sign}€${abs.toLocaleString('en-US', {
    maximumFractionDigits: 0,
  })}`;
}

export function formatEurExact(value: number): string {
  if (!Number.isFinite(value)) return 'Unreachable';
  const sign = value < 0 ? '-' : '';
  return `${sign}€${Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
