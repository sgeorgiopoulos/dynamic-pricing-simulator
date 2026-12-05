import React, { useState } from 'react';
import {
  OptimizationPoint,
  ScenarioResult,
  HeatmapData,
  RegressionResult,
  formatEur,
  formatEurExact,
} from '../utils/economics';

/* --------------------------------------------------------------------------
 * 1. Price Optimization Curve (Revenue & Net Profit across -30% to +30%)
 * -------------------------------------------------------------------------- */
interface OptimizationCurveChartProps {
  curve: OptimizationPoint[];
  optimalPoint: OptimizationPoint;
  selectedPriceChangePct: number;
  selectedScenario: ScenarioResult;
}

export const OptimizationCurveChart: React.FC<OptimizationCurveChartProps> = ({
  curve,
  optimalPoint,
  selectedPriceChangePct,
  selectedScenario,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 620;
  const height = 310;
  const pad = { top: 24, right: 20, bottom: 44, left: 66 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allValues = curve.flatMap((d) => [d.revenue, d.profit]);
  const rawMin = Math.min(0, ...allValues);
  const rawMax = Math.max(1000, ...allValues);
  const yPad = (rawMax - rawMin) * 0.08 || 1000;
  const minY = rawMin - (rawMin < 0 ? yPad : 0);
  const maxY = rawMax + yPad;

  const xScale = (pct: number) => pad.left + ((pct + 30) / 60) * plotW;
  const yScale = (val: number) =>
    pad.top + (1 - (val - minY) / (maxY - minY || 1)) * plotH;

  const revPath = curve
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xScale(d.priceChangePct).toFixed(1)},${yScale(d.revenue).toFixed(1)}`)
    .join(' ');

  const profPath = curve
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xScale(d.priceChangePct).toFixed(1)},${yScale(d.profit).toFixed(1)}`)
    .join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minY + t * (maxY - minY));
  const xTicks = [-30, -15, 0, 15, 30];

  const hovered = hoverIdx !== null ? curve[hoverIdx] : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.min(pad.left + plotW, Math.max(pad.left, relX));
    const pct = Math.round(((clampedX - pad.left) / plotW) * 60 - 30);
    const idx = Math.min(curve.length - 1, Math.max(0, pct + 30));
    setHoverIdx(idx);
  };

  const optX = xScale(optimalPoint.priceChangePct);
  const optY = yScale(optimalPoint.profit);
  const selX = xScale(selectedPriceChangePct);
  const selY = yScale(selectedScenario.profit);

  return (
    <div className="flex flex-col gap-3">
      {/* Legend & Live Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-blue-600 inline-block" aria-hidden="true" />
            Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-600 inline-block" aria-hidden="true" />
            Net Profit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-slate-900 inline-block" aria-hidden="true" />
            Selected ({selectedPriceChangePct > 0 ? `+${selectedPriceChangePct}%` : `${selectedPriceChangePct}%`})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rotate-45 bg-red-600 inline-block" aria-hidden="true" />
            Optimal ({optimalPoint.priceChangePct > 0 ? `+${optimalPoint.priceChangePct}%` : `${optimalPoint.priceChangePct}%`})
          </span>
        </div>
        <div className="font-mono tabular-nums text-[11px] text-slate-600 min-h-[18px]">
          {hovered ? (
            <span>
              {hovered.priceChangePct > 0 ? `+${hovered.priceChangePct}%` : `${hovered.priceChangePct}%`} ({formatEurExact(hovered.price)}) · Rev {formatEur(hovered.revenue)} · Profit{' '}
              <strong className="text-slate-900">{formatEur(hovered.profit)}</strong>
            </span>
          ) : (
            <span>Hover curve to inspect price points</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none overflow-visible"
        role="img"
        aria-label="Price optimization curve showing revenue and net profit across price changes from minus 30 percent to plus 30 percent"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Grid lines & Y-axis ticks */}
        {yTicks.map((val, idx) => {
          const y = yScale(val);
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px] font-mono tabular-nums"
              >
                {formatEur(val, true)}
              </text>
            </g>
          );
        })}

        {/* Zero profit horizontal baseline */}
        {minY < 0 && maxY > 0 && (
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={yScale(0)}
            y2={yScale(0)}
            stroke="#94A3B8"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}

        {/* X-axis ticks */}
        {xTicks.map((pct) => {
          const x = xScale(pct);
          return (
            <g key={pct}>
              <line
                x1={x}
                x2={x}
                y1={pad.top}
                y2={height - pad.bottom}
                stroke="#F1F5F9"
                strokeWidth={1}
              />
              <text
                x={x}
                y={height - pad.bottom + 18}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-mono tabular-nums"
              >
                {pct > 0 ? `+${pct}%` : `${pct}%`}
              </text>
            </g>
          );
        })}

        <text
          x={pad.left + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          className="fill-slate-500 text-[11px]"
        >
          Price Change (%)
        </text>

        {/* Optimal vertical reference line */}
        <line
          x1={optX}
          x2={optX}
          y1={pad.top}
          y2={height - pad.bottom}
          stroke="#DC2626"
          strokeWidth={1.5}
          strokeDasharray="5 4"
          opacity={0.65}
        />

        {/* Revenue & Profit Curves */}
        <path d={revPath} fill="none" stroke="#2563EB" strokeWidth={2.5} strokeLinejoin="round" />
        <path d={profPath} fill="none" stroke="#16A34A" strokeWidth={3} strokeLinejoin="round" />

        {/* Hover crosshair */}
        {hovered && (
          <g>
            <line
              x1={xScale(hovered.priceChangePct)}
              x2={xScale(hovered.priceChangePct)}
              y1={pad.top}
              y2={height - pad.bottom}
              stroke="#64748B"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle
              cx={xScale(hovered.priceChangePct)}
              cy={yScale(hovered.revenue)}
              r={4}
              fill="#2563EB"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
            <circle
              cx={xScale(hovered.priceChangePct)}
              cy={yScale(hovered.profit)}
              r={4}
              fill="#16A34A"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
          </g>
        )}

        {/* Selected scenario marker */}
        <circle
          cx={selX}
          cy={selY}
          r={6}
          fill="#F59E0B"
          stroke="#0F172A"
          strokeWidth={1.5}
        />

        {/* Optimal profit diamond marker */}
        <polygon
          points={`${optX},${optY - 7} ${optX + 7},${optY} ${optX},${optY + 7} ${optX - 7},${optY}`}
          fill="#DC2626"
          stroke="#FFFFFF"
          strokeWidth={1.5}
        />
      </svg>
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 2. Break-Even Analysis Chart (Total Revenue vs Total Cost)
 * -------------------------------------------------------------------------- */
interface BreakEvenChartProps {
  q0: number;
  fc: number;
  scenario: ScenarioResult;
}

export const BreakEvenChart: React.FC<BreakEvenChartProps> = ({
  q0,
  fc,
  scenario,
}) => {
  const [hoverUnits, setHoverUnits] = useState<number | null>(null);

  const width = 620;
  const height = 310;
  const pad = { top: 24, right: 20, bottom: 44, left: 66 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const hasFiniteBreakEven = Number.isFinite(scenario.breakEvenUnits);
  const maxUnits = Math.max(
    100,
    q0 * 1.6,
    scenario.qty * 1.4,
    hasFiniteBreakEven ? scenario.breakEvenUnits * 1.4 : q0 * 1.8
  );

  const maxRev = scenario.price * maxUnits;
  const maxCost = fc + scenario.vc * maxUnits;
  const maxY = Math.max(1000, maxRev, maxCost) * 1.08;

  const xScale = (u: number) => pad.left + (u / maxUnits) * plotW;
  const yScale = (val: number) => pad.top + (1 - val / maxY) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * maxY);
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(t * maxUnits));

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.min(pad.left + plotW, Math.max(pad.left, relX));
    const u = Math.round(((clamped - pad.left) / plotW) * maxUnits);
    setHoverUnits(u);
  };

  const hoverRev = hoverUnits !== null ? scenario.price * hoverUnits : 0;
  const hoverCost = hoverUnits !== null ? fc + scenario.vc * hoverUnits : 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-600 inline-block" aria-hidden="true" />
            Total Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-red-600 inline-block" aria-hidden="true" />
            Total Cost
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 border-t border-dashed border-blue-600 inline-block" aria-hidden="true" />
            Projected ({Math.round(scenario.qty).toLocaleString()} u)
          </span>
        </div>
        <div className="font-mono tabular-nums text-[11px] text-slate-600 min-h-[18px]">
          {hoverUnits !== null ? (
            <span>
              {hoverUnits.toLocaleString()} units · Rev {formatEur(hoverRev)} · Cost {formatEur(hoverCost)} · Net{' '}
              <strong className={hoverRev - hoverCost >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                {formatEur(hoverRev - hoverCost)}
              </strong>
            </span>
          ) : (
            <span>Hover chart to inspect unit economics</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none overflow-visible"
        role="img"
        aria-label="Break-even analysis chart comparing total revenue and total cost across sales volume"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverUnits(null)}
      >
        {yTicks.map((val, idx) => {
          const y = yScale(val);
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px] font-mono tabular-nums"
              >
                {formatEur(val, true)}
              </text>
            </g>
          );
        })}

        {xTicks.map((u, idx) => {
          const x = xScale(u);
          return (
            <g key={idx}>
              <line
                x1={x}
                x2={x}
                y1={pad.top}
                y2={height - pad.bottom}
                stroke="#F1F5F9"
                strokeWidth={1}
              />
              <text
                x={x}
                y={height - pad.bottom + 18}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-mono tabular-nums"
              >
                {u.toLocaleString()}
              </text>
            </g>
          );
        })}

        <text
          x={pad.left + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          className="fill-slate-500 text-[11px]"
        >
          Sales Volume (Units)
        </text>

        {/* Fixed cost reference line */}
        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={yScale(fc)}
          y2={yScale(fc)}
          stroke="#94A3B8"
          strokeWidth={1.25}
          strokeDasharray="4 4"
        />

        {/* Projected volume vertical line */}
        <line
          x1={xScale(scenario.qty)}
          x2={xScale(scenario.qty)}
          y1={pad.top}
          y2={height - pad.bottom}
          stroke="#2563EB"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />

        {/* Total Revenue & Total Cost lines */}
        <line
          x1={xScale(0)}
          y1={yScale(0)}
          x2={xScale(maxUnits)}
          y2={yScale(maxRev)}
          stroke="#16A34A"
          strokeWidth={2.5}
        />
        <line
          x1={xScale(0)}
          y1={yScale(fc)}
          x2={xScale(maxUnits)}
          y2={yScale(maxCost)}
          stroke="#DC2626"
          strokeWidth={2.5}
        />

        {/* Break-Even Point Marker */}
        {hasFiniteBreakEven && scenario.breakEvenUnits <= maxUnits && (
          <g>
            <polygon
              points={`${xScale(scenario.breakEvenUnits)},${yScale(scenario.breakEvenRev) - 7} ${
                xScale(scenario.breakEvenUnits) + 7
              },${yScale(scenario.breakEvenRev)} ${xScale(scenario.breakEvenUnits)},${
                yScale(scenario.breakEvenRev) + 7
              } ${xScale(scenario.breakEvenUnits) - 7},${yScale(scenario.breakEvenRev)}`}
              fill="#0F172A"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
          </g>
        )}

        {/* Hover crosshair */}
        {hoverUnits !== null && (
          <g>
            <line
              x1={xScale(hoverUnits)}
              x2={xScale(hoverUnits)}
              y1={pad.top}
              y2={height - pad.bottom}
              stroke="#64748B"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle cx={xScale(hoverUnits)} cy={yScale(hoverRev)} r={4} fill="#16A34A" stroke="#fff" strokeWidth={1.5} />
            <circle cx={xScale(hoverUnits)} cy={yScale(hoverCost)} r={4} fill="#DC2626" stroke="#fff" strokeWidth={1.5} />
          </g>
        )}
      </svg>
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 3. Sensitivity Analysis Heatmap (Price Change % vs Assumed Elasticity)
 * -------------------------------------------------------------------------- */
interface SensitivityHeatmapProps {
  data: HeatmapData;
  currentPriceChangePct: number;
  currentElasticity: number;
}

export const SensitivityHeatmap: React.FC<SensitivityHeatmapProps> = ({
  data,
  currentPriceChangePct,
  currentElasticity,
}) => {
  const [hoveredCell, setHoveredCell] = useState<{
    rowIdx: number;
    colIdx: number;
  } | null>(null);

  const flat = data.matrix.flat();
  const minVal = Math.min(...flat);
  const maxVal = Math.max(...flat);

  // Find closest grid cell to current slider values
  let nearestRow = 0;
  let bestRowDist = Infinity;
  data.priceChanges.forEach((p, idx) => {
    const d = Math.abs(p - currentPriceChangePct);
    if (d < bestRowDist) {
      bestRowDist = d;
      nearestRow = idx;
    }
  });

  let nearestCol = 0;
  let bestColDist = Infinity;
  data.elasticities.forEach((e, idx) => {
    const d = Math.abs(e - currentElasticity);
    if (d < bestColDist) {
      bestColDist = d;
      nearestCol = idx;
    }
  });

  const getCellStyle = (val: number): { bg: string; text: string } => {
    if (val < 0) {
      const intensity = minVal < 0 ? Math.min(1, Math.abs(val) / Math.abs(minVal)) : 0.5;
      if (intensity > 0.6) return { bg: 'bg-red-100', text: 'text-red-900' };
      return { bg: 'bg-red-50', text: 'text-red-800' };
    }
    if (val === 0) {
      return { bg: 'bg-slate-100', text: 'text-slate-800' };
    }
    const intensity = maxVal > 0 ? Math.min(1, val / maxVal) : 0.5;
    if (intensity > 0.72) return { bg: 'bg-emerald-200/80', text: 'text-emerald-950' };
    if (intensity > 0.42) return { bg: 'bg-emerald-100', text: 'text-emerald-900' };
    return { bg: 'bg-emerald-50', text: 'text-emerald-800' };
  };

  const activeInfo = hoveredCell
    ? {
        p: data.priceChanges[hoveredCell.rowIdx],
        e: data.elasticities[hoveredCell.colIdx],
        profit: data.matrix[hoveredCell.rowIdx][hoveredCell.colIdx],
      }
    : {
        p: data.priceChanges[nearestRow],
        e: data.elasticities[nearestCol],
        profit: data.matrix[nearestRow][nearestCol],
      };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          Rows: Price Change (%) · Columns: Assumed Price Elasticity (ε) · Outlined cell marks nearest active scenario
        </span>
        <span className="font-mono tabular-nums text-slate-800">
          {activeInfo.p > 0 ? `+${activeInfo.p}%` : `${activeInfo.p}%`} · ε={activeInfo.e.toFixed(2)} · Net Profit{' '}
          <strong>{formatEur(activeInfo.profit)}</strong>
        </span>
      </div>

      <div className="overflow-x-auto">
        <table
          className="w-full border-collapse text-xs font-mono tabular-nums"
          aria-label="Profit sensitivity analysis matrix across price changes and demand elasticities"
        >
          <thead>
            <tr>
              <th className="p-2 text-left font-sans font-semibold text-slate-600 border-b border-slate-200 whitespace-nowrap">
                ΔP \ ε
              </th>
              {data.elasticities.map((el) => (
                <th
                  key={el}
                  scope="col"
                  className="p-2 text-right font-semibold text-slate-700 border-b border-slate-200 whitespace-nowrap"
                >
                  {el.toFixed(2)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.priceChanges.map((pch, rIdx) => (
              <tr key={pch}>
                <th
                  scope="row"
                  className="p-2 text-left font-semibold text-slate-700 border-b border-slate-100 whitespace-nowrap bg-slate-50"
                >
                  {pch > 0 ? `+${pch}%` : `${pch}%`}
                </th>
                {data.elasticities.map((el, cIdx) => {
                  const val = data.matrix[rIdx][cIdx];
                  const { bg, text } = getCellStyle(val);
                  const isNearest = rIdx === nearestRow && cIdx === nearestCol;
                  return (
                    <td
                      key={el}
                      onMouseEnter={() => setHoveredCell({ rowIdx: rIdx, colIdx: cIdx })}
                      onMouseLeave={() => setHoveredCell(null)}
                      className={`p-2 text-right border border-white transition-colors whitespace-nowrap ${bg} ${text} ${
                        isNearest ? 'ring-2 ring-inset ring-slate-900 font-semibold' : ''
                      }`}
                    >
                      {formatEur(val, true)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 4. Log-Log Regression Scatter & OLS Fit Line
 * -------------------------------------------------------------------------- */
interface RegressionScatterChartProps {
  regression: RegressionResult;
}

export const RegressionScatterChart: React.FC<RegressionScatterChartProps> = ({
  regression,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 880;
  const height = 270;
  const pad = { top: 18, right: 20, bottom: 42, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const xs = regression.points.map((p) => p.logP);
  const ys = regression.points.map((p) => p.logQ);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const xMargin = (maxX - minX) * 0.08 || 0.1;
  const yMargin = (maxY - minY) * 0.08 || 0.1;
  const x0 = minX - xMargin;
  const x1 = maxX + xMargin;
  const y0 = minY - yMargin;
  const y1 = maxY + yMargin;

  const xScale = (val: number) => pad.left + ((val - x0) / (x1 - x0 || 1)) * plotW;
  const yScale = (val: number) => pad.top + (1 - (val - y0) / (y1 - y0 || 1)) * plotH;

  const lineStartY = regression.intercept + regression.elasticity * minX;
  const lineEndY = regression.intercept + regression.elasticity * maxX;

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => x0 + t * (x1 - x0));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => y0 + t * (y1 - y0));

  const hovered = hoverIndex !== null ? regression.points[hoverIndex] : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600/80 inline-block" aria-hidden="true" />
            Weekly Observations (n = {regression.n})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-red-600 inline-block" aria-hidden="true" />
            OLS Fit (ε = {regression.elasticity.toFixed(3)})
          </span>
        </div>
        <div className="font-mono tabular-nums text-[11px] text-slate-600 min-h-[18px]">
          {hovered ? (
            <span>
              {hovered.date} · Price {formatEurExact(hovered.price)} · Volume {hovered.quantity.toLocaleString()} u · ln(P)={hovered.logP.toFixed(2)}, ln(Q)={hovered.logQ.toFixed(2)}
            </span>
          ) : (
            <span>Hover an observation point to inspect weekly price &amp; volume</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-h-[300px] h-auto select-none overflow-visible"
        role="img"
        aria-label="Log-Log demand regression scatter plot of natural log of quantity versus natural log of price"
      >
        {yTicks.map((val, idx) => {
          const y = yScale(val);
          return (
            <g key={idx}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#E2E8F0" strokeWidth={1} />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[11px] font-mono tabular-nums">
                {val.toFixed(2)}
              </text>
            </g>
          );
        })}

        {xTicks.map((val, idx) => {
          const x = xScale(val);
          return (
            <g key={idx}>
              <line x1={x} x2={x} y1={pad.top} y2={height - pad.bottom} stroke="#F1F5F9" strokeWidth={1} />
              <text x={x} y={height - pad.bottom + 18} textAnchor="middle" className="fill-slate-500 text-[11px] font-mono tabular-nums">
                {val.toFixed(2)}
              </text>
            </g>
          );
        })}

        <text x={pad.left + plotW / 2} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[11px]">
          ln(Price)
        </text>
        <text
          x={14}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
          className="fill-slate-500 text-[11px]"
        >
          ln(Quantity)
        </text>

        {/* Observation points */}
        {regression.points.map((pt, idx) => (
          <circle
            key={idx}
            cx={xScale(pt.logP)}
            cy={yScale(pt.logQ)}
            r={hoverIndex === idx ? 6 : 4.2}
            fill={hoverIndex === idx ? '#0F172A' : '#2563EB'}
            fillOpacity={hoverIndex === idx ? 1 : 0.72}
            stroke="#FFFFFF"
            strokeWidth={1}
            className="cursor-pointer transition-all"
            onMouseEnter={() => setHoverIndex(idx)}
            onMouseLeave={() => setHoverIndex(null)}
          />
        ))}

        {/* OLS Regression Line */}
        <line
          x1={xScale(minX)}
          y1={yScale(lineStartY)}
          x2={xScale(maxX)}
          y2={yScale(lineEndY)}
          stroke="#DC2626"
          strokeWidth={2.5}
        />
      </svg>
    </div>
  );
};
