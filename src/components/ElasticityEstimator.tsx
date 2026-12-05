import React, { useMemo, useRef, useState } from 'react';
import { Check, Download, Upload, ArrowRight, AlertCircle } from 'lucide-react';
import {
  SalesObservation,
  buildSalesCsv,
  computeLogLogRegression,
  formatEurExact,
  generateSyntheticSalesData,
  parseSalesCsv,
} from '../utils/economics';
import { RegressionScatterChart } from './Charts';

interface ElasticityEstimatorProps {
  p0: number;
  q0: number;
  currentElasticity: number;
  onApplyElasticity: (estimatedElasticity: number, switchToSimulator: boolean) => void;
}

export const ElasticityEstimator: React.FC<ElasticityEstimatorProps> = ({
  p0,
  q0,
  currentElasticity,
  onApplyElasticity,
}) => {
  const [sourceMode, setSourceMode] = useState<'sample' | 'custom'>('sample');
  const [customRows, setCustomRows] = useState<SalesObservation[] | null>(null);
  const [customFileName, setCustomFileName] = useState<string | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sampleRows = useMemo(
    () => generateSyntheticSalesData(p0, q0, -1.35),
    [p0, q0]
  );

  const activeRows = sourceMode === 'sample' ? sampleRows : customRows;

  const regression = useMemo(() => {
    if (!activeRows || activeRows.length < 3) return null;
    try {
      return computeLogLogRegression(activeRows);
    } catch (err) {
      return err instanceof Error ? err.message : 'Unable to compute regression.';
    }
  }, [activeRows]);

  const handleDownloadSample = () => {
    const csv = buildSalesCsv(sampleRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sample_sales_104w.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseSalesCsv(text);
      if (!parsed.ok) {
        setCsvError(parsed.error ?? 'Invalid CSV format.');
        setCustomRows(null);
      } else {
        setCsvError(null);
        setCustomRows(parsed.rows);
      }
    };
    reader.onerror = () => {
      setCsvError('Failed to read the selected file.');
      setCustomRows(null);
    };
    reader.readAsText(file);
  };

  const handleApply = (switchToSimulator: boolean) => {
    if (!regression || typeof regression === 'string') return;
    const clamped = Math.round(Math.min(-0.05, Math.max(-3.5, regression.elasticity)) * 100) / 100;
    setAppliedBanner(clamped);
    onApplyElasticity(clamped, switchToSimulator);
  };

  const regObj = regression && typeof regression !== 'string' ? regression : null;
  const regError = typeof regression === 'string' ? regression : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Data Source Selector */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              Econometric Elasticity Estimator (Log-Log OLS)
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-2xl">
              Estimate historical price elasticity directly from weekly transaction data using Ordinary Least Squares:{' '}
              <span className="font-mono text-slate-800">ln(Q) = α + ε · ln(P) + u</span>, where slope{' '}
              <span className="font-mono text-slate-800">ε</span> captures demand sensitivity.
            </p>
          </div>

          <div
            role="group"
            aria-label="Data Source Selection"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start shrink-0"
          >
            <button
              type="button"
              onClick={() => {
                setSourceMode('sample');
                setAppliedBanner(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                sourceMode === 'sample'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sample Dataset (104 weeks)
            </button>
            <button
              type="button"
              onClick={() => {
                setSourceMode('custom');
                setAppliedBanner(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                sourceMode === 'custom'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Upload Custom CSV
            </button>
          </div>
        </div>

        {/* Source Action Row */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          {sourceMode === 'sample' ? (
            <>
              <div className="text-xs text-slate-600">
                Synthetic 2-year weekly panel anchored around your baseline price (
                <span className="font-mono tabular-nums">{formatEurExact(p0)}</span>) and volume (
                <span className="font-mono tabular-nums">{q0.toLocaleString('en-US')}</span> units).
              </div>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download Sample CSV
              </button>
            </>
          ) : (
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                Upload a CSV file containing{' '}
                <span className="font-mono text-slate-800">price</span> and{' '}
                <span className="font-mono text-slate-800">quantity</span> columns (optional{' '}
                <span className="font-mono text-slate-800">date</span> column).
                {customFileName && (
                  <span className="ml-2 font-medium text-slate-900">
                    Selected: {customFileName}
                  </span>
                )}
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  id="csv-upload-input"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
                <label
                  htmlFor="csv-upload-input"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Choose CSV File
                </label>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Error / Empty states for custom CSV */}
      {sourceMode === 'custom' && csvError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="font-semibold">CSV Validation Error:</strong> {csvError}
          </div>
        </div>
      )}

      {sourceMode === 'custom' && !customRows && !csvError && (
        <div className="bg-white border border-dashed border-slate-300 rounded-lg p-8 text-center flex flex-col items-center gap-3">
          <Upload className="w-6 h-6 text-slate-400" aria-hidden="true" />
          <div className="text-sm font-medium text-slate-900">
            No custom dataset uploaded yet
          </div>
          <p className="text-xs text-slate-500 max-w-md">
            Select a CSV file with historical weekly or daily price and quantity observations, or download the built-in sample dataset as a formatting template.
          </p>
          <div className="flex items-center gap-3 mt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Upload CSV File
            </button>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              Download Template
            </button>
          </div>
        </div>
      )}

      {regError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{regError}</span>
        </div>
      )}

      {/* Regression Output */}
      {regObj && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">
                Estimated Elasticity (ε)
              </div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {regObj.elasticity.toFixed(3)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-1">
                SE: ±{regObj.standardError.toFixed(3)} · t = {regObj.tStat.toFixed(2)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">
                Model Fit (R²)
              </div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {regObj.rSquared.toFixed(3)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {(regObj.rSquared * 100).toFixed(1)}% log-demand variance explained
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">
                Statistical p-value
              </div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {regObj.pValue < 0.0001
                  ? regObj.pValue.toExponential(2)
                  : regObj.pValue.toFixed(4)}
              </div>
              <div
                className={`text-[11px] font-medium mt-1 ${
                  regObj.pValue < 0.05 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {regObj.pValue < 0.05
                  ? 'Statistically significant (p < 0.05)'
                  : 'Weak significance (p ≥ 0.05)'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  Sync with Simulator
                </div>
                <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                  Current ε: {currentElasticity.toFixed(2)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleApply(false)}
                className="w-full px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                Apply ε = {Math.min(-0.05, Math.max(-3.5, regObj.elasticity)).toFixed(2)} to Simulator
              </button>
            </div>
          </div>

          {appliedBanner !== null && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-emerald-950">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>
                  Simulator elasticity updated to{' '}
                  <strong className="font-mono tabular-nums">ε = {appliedBanner.toFixed(2)}</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleApply(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:text-emerald-700 underline underline-offset-2 whitespace-nowrap"
              >
                View Executive Simulator
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Scatter & OLS Regression Chart */}
          <section
            aria-labelledby="ols-chart-title"
            className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-3"
          >
            <div>
              <h3
                id="ols-chart-title"
                className="text-base font-semibold text-slate-900 tracking-tight"
              >
                Log-Log Demand Regression: ln(Quantity) vs. ln(Price)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                OLS regression slope equals the constant price elasticity of demand across {regObj.n} observations
              </p>
            </div>
            <RegressionScatterChart regression={regObj} />
          </section>

          {/* Historical Dataset Preview Table */}
          <section
            aria-labelledby="dataset-preview-title"
            className="bg-white border border-slate-200 rounded-lg overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3
                  id="dataset-preview-title"
                  className="text-sm font-semibold text-slate-900"
                >
                  Historical Observations Preview
                </h3>
                <p className="text-xs text-slate-500">
                  Showing first 15 of {activeRows?.length ?? 0} valid observations
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th scope="col" className="py-2.5 px-5 font-semibold">
                      Period / Date
                    </th>
                    <th scope="col" className="py-2.5 px-5 font-semibold text-right">
                      Unit Price (€)
                    </th>
                    <th scope="col" className="py-2.5 px-5 font-semibold text-right">
                      Quantity (Units)
                    </th>
                    <th scope="col" className="py-2.5 px-5 font-semibold text-right">
                      ln(Price)
                    </th>
                    <th scope="col" className="py-2.5 px-5 font-semibold text-right">
                      ln(Quantity)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {regObj.points.slice(0, 15).map((pt, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors h-9">
                      <td className="px-5 text-slate-700 font-mono tabular-nums whitespace-nowrap">
                        {pt.date}
                      </td>
                      <td className="px-5 text-right text-slate-900 font-mono tabular-nums whitespace-nowrap">
                        {formatEurExact(pt.price)}
                      </td>
                      <td className="px-5 text-right text-slate-900 font-mono tabular-nums whitespace-nowrap">
                        {pt.quantity.toLocaleString('en-US')}
                      </td>
                      <td className="px-5 text-right text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {pt.logP.toFixed(4)}
                      </td>
                      <td className="px-5 text-right text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {pt.logQ.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
