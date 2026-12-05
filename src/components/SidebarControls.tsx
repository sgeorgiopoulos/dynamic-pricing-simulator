import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  SimulationParams,
  SCENARIO_PRESETS,
  ScenarioPreset,
} from '../utils/economics';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarControlsProps {
  params: SimulationParams;
  onChange: (updater: (prev: SimulationParams) => SimulationParams) => void;
  onReset: () => void;
  activePresetId: string | null;
  onApplyPreset: (preset: ScenarioPreset) => void;
}

export const SidebarControls: React.FC<SidebarControlsProps> = ({
  params,
  onChange,
  onReset,
  activePresetId,
  onApplyPreset,
}) => {
  const handleNumberInput = (
    field: keyof Pick<SimulationParams, 'p0' | 'q0' | 'vc0' | 'fc'>,
    rawValue: string,
    min: number,
    max: number
  ) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(max, Math.max(min, parsed));
    onChange((prev) => ({ ...prev, [field]: clamped }));
  };

  return (
    <aside
      aria-label="Simulation Parameters"
      className="w-full lg:w-[292px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-4 flex flex-col gap-4"
    >
      {/* Baseline Parameters */}
      <section aria-labelledby="baseline-heading">
        <div className="flex items-center justify-between mb-2.5">
          <h2
            id="baseline-heading"
            className="text-sm font-semibold text-slate-900 tracking-tight"
          >
            Baseline Parameters
          </h2>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
          <div>
            <label
              htmlFor="input-p0"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Current Unit Price (€)
            </label>
            <input
              id="input-p0"
              type="number"
              min={1}
              max={10000}
              step={1}
              value={params.p0}
              onChange={(e) => handleNumberInput('p0', e.target.value, 1, 10000)}
              className="w-full h-8 px-2.5 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="input-q0"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Current Sales Volume (units)
            </label>
            <input
              id="input-q0"
              type="number"
              min={10}
              max={1000000}
              step={50}
              value={params.q0}
              onChange={(e) => handleNumberInput('q0', e.target.value, 10, 1000000)}
              className="w-full h-8 px-2.5 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="input-vc0"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Unit Variable Cost (€)
            </label>
            <input
              id="input-vc0"
              type="number"
              min={0}
              max={10000}
              step={1}
              value={params.vc0}
              onChange={(e) => handleNumberInput('vc0', e.target.value, 0, 10000)}
              className="w-full h-8 px-2.5 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="input-fc"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Fixed Costs (€)
            </label>
            <input
              id="input-fc"
              type="number"
              min={0}
              max={10000000}
              step={500}
              value={params.fc}
              onChange={(e) => handleNumberInput('fc', e.target.value, 0, 10000000)}
              className="w-full h-8 px-2.5 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-colors"
            />
          </div>
        </div>
      </section>

      <div className="border-t border-slate-200" />

      {/* What-If Scenario Sliders */}
      <section aria-labelledby="whatif-heading" className="flex flex-col gap-3">
        <h2
          id="whatif-heading"
          className="text-sm font-semibold text-slate-900 tracking-tight"
        >
          What-If Scenario
        </h2>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="slider-price-change"
              className="text-xs font-medium text-slate-700"
            >
              Price Change
            </label>
            <span className="text-xs font-mono font-semibold tabular-nums text-slate-900">
              {params.priceChangePct > 0 ? `+${params.priceChangePct}%` : `${params.priceChangePct}%`}
            </span>
          </div>
          <input
            id="slider-price-change"
            type="range"
            min={-30}
            max={30}
            step={1}
            value={params.priceChangePct}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                priceChangePct: Number(e.target.value),
              }))
            }
            className="econ-slider"
          />
          <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400 mt-1">
            <span>-30%</span>
            <span>0%</span>
            <span>+30%</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="slider-elasticity"
              className="text-xs font-medium text-slate-700"
            >
              Price Elasticity (ε)
            </label>
            <span className="text-xs font-mono font-semibold tabular-nums text-slate-900">
              {params.elasticity.toFixed(2)}
            </span>
          </div>
          <input
            id="slider-elasticity"
            type="range"
            min={-3.5}
            max={-0.05}
            step={0.05}
            value={params.elasticity}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                elasticity: Number(e.target.value),
              }))
            }
            className="econ-slider"
          />
          <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400 mt-1">
            <span>-3.50 (Elastic)</span>
            <span>-0.05 (Inelastic)</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="slider-cost-inflation"
              className="text-xs font-medium text-slate-700"
            >
              Variable Cost Inflation
            </label>
            <span className="text-xs font-mono font-semibold tabular-nums text-slate-900">
              +{params.costInflationPct}%
            </span>
          </div>
          <input
            id="slider-cost-inflation"
            type="range"
            min={0}
            max={25}
            step={1}
            value={params.costInflationPct}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                costInflationPct: Number(e.target.value),
              }))
            }
            className="econ-slider"
          />
          <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400 mt-1">
            <span>0%</span>
            <span>+12%</span>
            <span>+25%</span>
          </div>
        </div>
      </section>

      <div className="border-t border-slate-200" />

      {/* Scenario Presets */}
      <section aria-labelledby="presets-heading">
        <h2
          id="presets-heading"
          className="text-sm font-semibold text-slate-900 tracking-tight mb-2.5"
        >
          Consulting Scenarios
        </h2>
        <div className="flex flex-col gap-1.5">
          {SCENARIO_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className={`text-left px-3 py-2 rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-semibold leading-tight whitespace-nowrap truncate">
                  {preset.label}
                </div>
                <div
                  className={`text-[11px] mt-0.5 leading-snug ${
                    isActive ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {preset.description}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-auto pt-2 border-t border-slate-200">
        <PWAInstallButton />
      </div>
    </aside>
  );
};
