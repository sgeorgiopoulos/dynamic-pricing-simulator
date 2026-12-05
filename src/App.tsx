import { useState } from 'react';
import { Download, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_SIMULATION_PARAMS,
  SCENARIO_PRESETS,
  ScenarioPreset,
  SimulationParams,
  buildOptimizationCsv,
  generateOptimizationCurve,
} from './utils/economics';
import { SidebarControls } from './components/SidebarControls';
import { ExecutiveSimulator } from './components/ExecutiveSimulator';
import { ElasticityEstimator } from './components/ElasticityEstimator';
import { OfflineIndicator } from './components/PWAInstallButton';

type ActiveTab = 'simulator' | 'estimator';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [params, setParams] = useState<SimulationParams>(DEFAULT_SIMULATION_PARAMS);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  const matchingPreset = SCENARIO_PRESETS.find(
    (p) =>
      p.priceChangePct === params.priceChangePct &&
      Math.abs(p.elasticity - params.elasticity) < 0.001 &&
      p.costInflationPct === params.costInflationPct
  );

  const handleApplyPreset = (preset: ScenarioPreset) => {
    setParams((prev) => ({
      ...prev,
      priceChangePct: preset.priceChangePct,
      elasticity: preset.elasticity,
      costInflationPct: preset.costInflationPct,
    }));
  };

  const handleReset = () => {
    setParams(DEFAULT_SIMULATION_PARAMS);
  };

  const handleApplyEstimatedElasticity = (
    estimatedElasticity: number,
    switchToSimulator: boolean
  ) => {
    setParams((prev) => ({
      ...prev,
      elasticity: estimatedElasticity,
    }));
    if (switchToSimulator) {
      setActiveTab('simulator');
    }
  };

  const handleExportScenarioCsv = () => {
    const curve = generateOptimizationCurve(
      params.p0,
      params.q0,
      params.vc0,
      params.fc,
      params.elasticity,
      params.costInflationPct / 100
    );
    const csv = buildOptimizationCsv(curve);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pricing_optimization_scenario.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Navigation Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-3 sm:gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('simulator');
          }}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-[var(--font-display)]"
        >
          MarginScope
        </a>

        <nav
          aria-label="Primary Workspace Views"
          role="tablist"
          className="flex items-center gap-3.5 sm:gap-6 h-full min-w-0"
        >
          <button
            type="button"
            role="tab"
            id="tab-simulator"
            aria-selected={activeTab === 'simulator'}
            aria-controls="panel-simulator"
            onClick={() => setActiveTab('simulator')}
            className={`h-full inline-flex items-center text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
              activeTab === 'simulator'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Executive Simulator
          </button>

          <button
            type="button"
            role="tab"
            id="tab-estimator"
            aria-selected={activeTab === 'estimator'}
            aria-controls="panel-estimator"
            onClick={() => setActiveTab('estimator')}
            className={`h-full inline-flex items-center text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
              activeTab === 'estimator'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Econometric Estimator
          </button>
        </nav>

        <div className="hidden sm:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportScenarioCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </header>

      {/* Main Workspace Split */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Mobile Controls Toggle Bar */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-3">
          <button
            type="button"
            aria-expanded={mobileControlsOpen}
            onClick={() => setMobileControlsOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
          >
            {mobileControlsOpen ? (
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {mobileControlsOpen ? 'Hide Parameters' : 'Adjust Parameters'}
          </button>
          <span className="text-xs font-mono tabular-nums text-slate-600 truncate">
            ΔP {params.priceChangePct > 0 ? `+${params.priceChangePct}%` : `${params.priceChangePct}%`} · ε {params.elasticity.toFixed(2)} · Inf +{params.costInflationPct}%
          </span>
        </div>

        {/* Sidebar Controls (Always visible on lg+, toggleable on mobile) */}
        <div className={`${mobileControlsOpen ? 'block' : 'hidden'} lg:block`}>
          <SidebarControls
            params={params}
            onChange={setParams}
            onReset={handleReset}
            activePresetId={matchingPreset?.id ?? null}
            onApplyPreset={handleApplyPreset}
          />
        </div>

        {/* Main Content Viewport */}
        <main id="top" className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1280px]">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                {activeTab === 'simulator'
                  ? 'Dynamic Pricing & Price Elasticity Simulator'
                  : 'Econometric Price Elasticity Estimator'}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {activeTab === 'simulator'
                  ? 'Evaluate revenue, net margin, and break-even volume shifts across pricing strategies and cost inflation.'
                  : 'Calibrate demand elasticity from historical price and sales volume data via Log-Log OLS regression.'}
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
              Baseline €{params.p0.toFixed(0)} · {params.q0.toLocaleString('en-US')} units · VC €{params.vc0.toFixed(0)}
            </div>
          </div>

          {activeTab === 'simulator' ? (
            <div
              role="tabpanel"
              id="panel-simulator"
              aria-labelledby="tab-simulator"
            >
              <ExecutiveSimulator params={params} />
            </div>
          ) : (
            <div
              role="tabpanel"
              id="panel-estimator"
              aria-labelledby="tab-estimator"
            >
              <ElasticityEstimator
                p0={params.p0}
                q0={params.q0}
                currentElasticity={params.elasticity}
                onApplyElasticity={handleApplyEstimatedElasticity}
              />
            </div>
          )}
        </main>
      </div>
      <OfflineIndicator />
    </div>
  );
}
