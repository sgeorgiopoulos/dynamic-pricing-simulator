import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import {
  SimulationParams,
  simulateScenario,
  generateOptimizationCurve,
  findOptimalPoint,
  generateSensitivityHeatmap,
  formatEur,
  formatEurExact,
} from '../utils/economics';
import {
  OptimizationCurveChart,
  BreakEvenChart,
  SensitivityHeatmap,
} from './Charts';

interface ExecutiveSimulatorProps {
  params: SimulationParams;
}

export const ExecutiveSimulator: React.FC<ExecutiveSimulatorProps> = ({
  params,
}) => {
  const [showMethodology, setShowMethodology] = useState(false);

  const base = simulateScenario(
    params.p0,
    params.q0,
    params.vc0,
    params.fc,
    0,
    params.elasticity,
    0
  );

  const curr = simulateScenario(
    params.p0,
    params.q0,
    params.vc0,
    params.fc,
    params.priceChangePct / 100,
    params.elasticity,
    params.costInflationPct / 100
  );

  const curve = generateOptimizationCurve(
    params.p0,
    params.q0,
    params.vc0,
    params.fc,
    params.elasticity,
    params.costInflationPct / 100
  );
  const optimal = findOptimalPoint(curve);
  const heatmap = generateSensitivityHeatmap(
    params.p0,
    params.q0,
    params.vc0,
    params.fc,
    params.costInflationPct / 100
  );

  const revDeltaPct =
    base.revenue > 0 ? ((curr.revenue - base.revenue) / base.revenue) * 100 : 0;
  const profDeltaEur = curr.profit - base.profit;
  const qtyDeltaPct =
    base.qty > 0 ? ((curr.qty - base.qty) / base.qty) * 100 : 0;
  const marginDeltaPp = curr.marginPct - base.marginPct;

  const breakEvenLabel = Number.isFinite(curr.breakEvenUnits)
    ? `${Math.round(curr.breakEvenUnits).toLocaleString('en-US')} units`
    : 'Unreachable';

  const kpis = [
    {
      label: 'Projected Revenue',
      value: formatEur(curr.revenue),
      deltaText: `${revDeltaPct >= 0 ? '+' : ''}${revDeltaPct.toFixed(1)}% vs baseline`,
      positive: revDeltaPct >= 0,
      subtext: `New price ${formatEurExact(curr.price)}`,
    },
    {
      label: 'Projected Net Profit',
      value: formatEur(curr.profit),
      deltaText: `${profDeltaEur >= 0 ? '+' : ''}${formatEur(profDeltaEur)} vs baseline`,
      positive: profDeltaEur >= 0,
      subtext: `Total cost ${formatEur(curr.totalCost)}`,
    },
    {
      label: 'Projected Volume',
      value: `${Math.round(curr.qty).toLocaleString('en-US')} units`,
      deltaText: `${qtyDeltaPct >= 0 ? '+' : ''}${qtyDeltaPct.toFixed(1)}% vs baseline`,
      positive: qtyDeltaPct >= 0,
      subtext: `Baseline ${params.q0.toLocaleString('en-US')} units`,
    },
    {
      label: 'Net Profit Margin',
      value: `${curr.marginPct.toFixed(1)}%`,
      deltaText: `${marginDeltaPp >= 0 ? '+' : ''}${marginDeltaPp.toFixed(1)} pp vs baseline`,
      positive: marginDeltaPp >= 0,
      subtext: `Break-even: ${breakEvenLabel}`,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Negative Contribution Margin Warning */}
      {curr.contributionMargin <= 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900"
        >
          <AlertTriangle
            className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-sm leading-relaxed">
            <strong className="font-semibold">Negative Contribution Margin:</strong>{' '}
            At a unit price of{' '}
            <span className="font-mono tabular-nums font-medium">
              {formatEurExact(curr.price)}
            </span>{' '}
            and inflated variable cost of{' '}
            <span className="font-mono tabular-nums font-medium">
              {formatEurExact(curr.vc)}
            </span>
            , each unit sold loses{' '}
            <span className="font-mono tabular-nums font-medium">
              {formatEurExact(Math.abs(curr.contributionMargin))}
            </span>
            . Break-even is mathematically unreachable under these assumptions.
          </div>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <section aria-label="Projected Financial KPIs">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-2"
            >
              <div className="text-xs font-medium text-slate-500">
                {kpi.label}
              </div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 tracking-tight">
                {kpi.value}
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium font-mono tabular-nums ${
                    kpi.positive ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {kpi.positive ? (
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  {kpi.deltaText}
                </span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                {kpi.subtext}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Executive Summary Banner */}
      <section
        aria-label="Executive Strategy Insight"
        className="bg-white border border-slate-200 rounded-lg px-4 py-3.5 flex items-start gap-3"
      >
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-sm text-slate-700 leading-relaxed">
          <strong className="font-semibold text-slate-900">Executive Insight:</strong>{' '}
          With price elasticity{' '}
          <span className="font-mono tabular-nums font-semibold text-slate-900">
            ε = {params.elasticity.toFixed(2)}
          </span>{' '}
          and{' '}
          <span className="font-mono tabular-nums font-semibold text-slate-900">
            +{params.costInflationPct}%
          </span>{' '}
          variable cost inflation, the profit-maximizing price adjustment in the tested range is{' '}
          <span className="font-mono tabular-nums font-semibold text-slate-900">
            {optimal.priceChangePct > 0
              ? `+${optimal.priceChangePct}%`
              : `${optimal.priceChangePct}%`}{' '}
            ({formatEurExact(optimal.price)})
          </span>
          , delivering peak net profit of{' '}
          <span className="font-mono tabular-nums font-semibold text-emerald-700">
            {formatEur(optimal.profit)}
          </span>
          . Under your active scenario (
          <span className="font-mono tabular-nums">
            {params.priceChangePct > 0
              ? `+${params.priceChangePct}%`
              : `${params.priceChangePct}%`}
          </span>
          ), the Break-Even threshold is{' '}
          <span className="font-mono tabular-nums font-semibold text-slate-900">
            {breakEvenLabel}
          </span>
          .
        </p>
      </section>

      {/* Primary 2-Column Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section
          aria-labelledby="opt-chart-title"
          className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-3"
        >
          <div>
            <h3
              id="opt-chart-title"
              className="text-base font-semibold text-slate-900 tracking-tight"
            >
              01. Price Optimization Curve
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Revenue and net profit trajectory across -30% to +30% price changes
            </p>
          </div>
          <OptimizationCurveChart
            curve={curve}
            optimalPoint={optimal}
            selectedPriceChangePct={params.priceChangePct}
            selectedScenario={curr}
          />
        </section>

        <section
          aria-labelledby="be-chart-title"
          className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-3"
        >
          <div>
            <h3
              id="be-chart-title"
              className="text-base font-semibold text-slate-900 tracking-tight"
            >
              02. Break-Even Volume Dynamics
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Total revenue vs. total cost intersection under new price and inflated unit cost
            </p>
          </div>
          <BreakEvenChart q0={params.q0} fc={params.fc} scenario={curr} />
        </section>
      </div>

      {/* Sensitivity Analysis Matrix */}
      <section
        aria-labelledby="heatmap-title"
        className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-3"
      >
        <div>
          <h3
            id="heatmap-title"
            className="text-base font-semibold text-slate-900 tracking-tight"
          >
            03. Sensitivity Analysis Matrix: Net Profit (€)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Stress-test profit resilience if actual market elasticity diverges from your baseline estimate
          </p>
        </div>
        <SensitivityHeatmap
          data={heatmap}
          currentPriceChangePct={params.priceChangePct}
          currentElasticity={params.elasticity}
        />
      </section>

      {/* Economic Methodology Disclosure */}
      <section className="bg-white border border-slate-200 rounded-lg">
        <button
          type="button"
          aria-expanded={showMethodology}
          onClick={() => setShowMethodology((prev) => !prev)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left text-sm font-semibold text-slate-900 hover:bg-slate-50 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <span>Economic Methodology &amp; Model Limitations</span>
          {showMethodology ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          )}
        </button>

        {showMethodology && (
          <div className="px-5 pb-5 pt-2 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-700 leading-relaxed">
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Core Formulas</h4>
              <ul className="space-y-1.5 text-xs font-mono text-slate-700">
                <li>Constant Elasticity Demand: Q₁ = Q₀ × (P₁ / P₀)^ε</li>
                <li>Total Revenue: TR = P₁ × Q₁</li>
                <li>Total Cost: TC = FC + (VC₀ × (1 + inflation) × Q₁)</li>
                <li>Break-Even Units: Q_BE = FC / (P₁ − VC₁)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Consulting Limitations</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                This constant-elasticity model assumes isoelastic consumer preferences across the simulated range and isolates own-price effects. In real-world pricing decisions, complement this output with competitive response modeling (game theory) and cross-price elasticity checks to account for SKU cannibalization.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
