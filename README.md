# MarginScope

**A desktop decision-support tool for pricing strategy, cost pass-through, and price elasticity of demand.**

MarginScope combines an isoelastic pricing simulator with a log-log ordinary least squares (OLS) estimator. The application is designed to make the assumptions behind scenario calculations visible and to let analysts connect estimated demand sensitivity to forward-looking price scenarios.

> **Application mode:** `npm run dev` opens MarginScope in its own Electron desktop window. It does not open a browser. Vite runs locally in the background to provide hot reloading during development.

## Abstract

Pricing decisions depend on the interaction between price, demand, variable costs, and fixed costs. MarginScope provides an interactive interface for exploring these relationships under a constant-elasticity demand model. Users can inspect revenue, projected quantity, net profit, margin, and break-even volume; compare a discrete price-change grid; and examine profit sensitivity across alternative elasticity assumptions. A separate estimator fits a log-log OLS model to historical price and quantity observations and reports the estimated elasticity with conventional regression diagnostics. The estimator can apply its slope directly to the simulator. All calculations run locally in the desktop application; no API key or remote service is required.

**Keywords:** price elasticity; pricing; contribution margin; break-even analysis; ordinary least squares; decision support; desktop software.

## Application overview

### Executive simulator

The simulator accepts a baseline unit price, sales quantity, variable unit cost, and fixed costs. Scenario controls vary the percentage price change, assumed price elasticity, and variable-cost inflation. Preset scenarios provide starting points for common pricing questions.

The dashboard reports projected revenue, net profit, quantity, and net profit margin. It also includes an executive summary, a price optimization curve, a break-even chart, and a profit sensitivity matrix. The CSV export contains the full 61-point price-change grid.

<figure>
  <img src="docs/screenshots/executive-simulator.png" alt="MarginScope executive simulator showing pricing controls, key financial outcomes, optimization and break-even charts." width="100%" />
  <figcaption><strong>Figure 1.</strong> Executive simulator at the default baseline with a 5% price increase, elasticity of −1.20, and 3% variable-cost inflation. The displayed outcomes are model projections, not observed results.</figcaption>
</figure>

### Elasticity estimator

The estimator can use the built-in synthetic panel or a user-supplied CSV. It presents the fitted elasticity, coefficient standard error, t statistic, R², two-sided p value, a log-log scatter plot with the fitted OLS line, and a preview of the input observations. An estimated elasticity can be applied to the simulator, where it is rounded to two decimal places and constrained to the simulator's supported range.

<figure>
  <img src="docs/screenshots/elasticity-estimator.png" alt="MarginScope elasticity estimator showing the fitted elasticity, model fit, p value, and log-log regression plot." width="100%" />
  <figcaption><strong>Figure 2.</strong> Log-log OLS estimator using the deterministic, built-in 104-week synthetic panel. Synthetic observations are included to demonstrate the workflow and should not be interpreted as empirical market evidence.</figcaption>
</figure>

### Profit sensitivity

The sensitivity matrix evaluates profit at ten price changes (−20% to +25%) and nine assumed elasticities (−2.50 to −0.50). It highlights the cell closest to the active scenario, making it possible to see how conclusions change when demand sensitivity differs from the baseline estimate.

<figure>
  <img src="docs/screenshots/profit-sensitivity.png" alt="Profit sensitivity heatmap across price changes and assumed price elasticities." width="100%" />
  <figcaption><strong>Figure 3.</strong> Sensitivity matrix for the active simulator assumptions. Color intensity encodes net profit; values are scenario calculations.</figcaption>
</figure>

The responsive interface also supports narrow screens:

<figure>
  <img src="docs/screenshots/mobile-estimator.png" alt="Narrow-screen view of the MarginScope elasticity estimator." width="390" />
  <figcaption><strong>Figure 4.</strong> Elasticity estimator in a narrow-screen layout.</figcaption>
</figure>

## Methods

### Constant-elasticity scenario model

Let \(P_0\), \(Q_0\), \(VC_0\), and \(FC\) denote baseline price, quantity, variable unit cost, and fixed costs. For a price change \(g_P\), variable-cost inflation \(g_{VC}\), and assumed price elasticity \(\varepsilon\), the application calculates:

\[
P_1 = P_0(1+g_P), \qquad VC_1 = VC_0(1+g_{VC})
\]

\[
Q_1 = Q_0\left(\frac{P_1}{P_0}\right)^{\varepsilon}
\]

\[
R_1 = P_1Q_1, \qquad C_1 = FC + VC_1Q_1, \qquad \Pi_1 = R_1-C_1
\]

The displayed net profit margin is \(100\Pi_1/R_1\). When unit contribution \(P_1-VC_1\) is positive, break-even quantity is

\[
Q_{BE}=\frac{FC}{P_1-VC_1}.
\]

Break-even is reported as unreachable when the scenario price does not exceed variable unit cost. The simulator evaluates 61 price changes from −30% to +30% in one-percentage-point increments. Its reported “optimal” point is the highest-profit point **within this grid**; it is not a continuous optimizer and does not imply a global optimum outside the tested interval.

### Log-log OLS estimator

For each valid observation \(i\), the estimator transforms positive price and quantity to natural logarithms and fits

\[
\ln(Q_i)=\alpha+\varepsilon\ln(P_i)+u_i.
\]

The OLS slope \(\hat{\varepsilon}\) is reported as the constant price elasticity estimate. The implementation also calculates the intercept, R², conventional coefficient standard error, t statistic, and two-sided Student's t p value with \(n-2\) degrees of freedom. The p value is evaluated locally using a regularized incomplete-beta calculation.

The estimator requires price variation and at least five valid positive observations for uploaded files. The regression utility itself accepts three or more valid observations; the stricter upload threshold is an input-validation rule.

## Data and reproducibility

The built-in example contains 104 weekly synthetic observations. It uses a fixed random seed, an underlying elasticity of −1.35, and multiplicative log-normal demand noise. The sample is generated relative to the simulator's current baseline price and quantity, so changing those baseline values regenerates the sample. The data are illustrative and are not measurements from a company, product, or market.

To estimate elasticity from a file, upload a comma- or semicolon-delimited CSV with these headers:

| Column | Required | Definition |
| --- | :---: | --- |
| `price` | Yes | Positive unit price, represented as a number using a decimal point. |
| `quantity` | Yes | Positive sales quantity, represented as a number. |
| `date` | No | Observation label or date; if omitted, rows receive generated labels. |

Rows with missing, non-numeric, zero, or negative price/quantity values are ignored. At least five valid rows must remain. The application reads the selected CSV in the renderer; no upload endpoint or backend is configured.

The **Export CSV** action in the header downloads the 61-point optimization curve with price change, price, projected quantity, variable cost, revenue, total cost, net profit, margin, and break-even quantity. The estimator can also download its built-in sample as a CSV template.

## Installation and use

### Requirements

- Node.js 20.19+ or 22.12+
- npm
- Windows, macOS, or Linux desktop environment supported by Electron

### Development desktop application

```bash
npm install
npm run dev
```

`npm run dev` starts a local Vite server on an available loopback port and opens the Electron window. The development server is stopped when the desktop window closes. Vite hot reloading remains active inside that window; no browser is launched.

### Production desktop window

```bash
npm run desktop
```

This command builds the frontend and opens the built application in an Electron window. The Electron window uses context isolation and does not enable Node integration in the renderer.

### Build and type-check

```bash
npm run build
npm run lint
```

The build output is written to `dist/`. `npm run lint` runs the TypeScript compiler without emitting files. The application has no required environment variables, API keys, database, or network service; internet access is only needed to install npm dependencies and to retrieve externally hosted fonts when online.

## Assumptions and limitations

- The scenario model assumes a constant own-price elasticity over each simulated price change and holds other demand drivers fixed.
- Price and quantity movements are modeled as a deterministic demand response in the simulator. Forecast uncertainty and parameter uncertainty are not propagated to projected financial outcomes.
- The simulator does not model competitor reactions, cross-price effects, product substitution, capacity constraints, taxes, discounts, or changing fixed costs.
- The OLS estimator is an association-based calculation. Price endogeneity, seasonality, promotions, stockouts, autocorrelation, heteroskedasticity, structural breaks, and other confounders are not controlled for; the reported conventional p value does not correct for these issues.
- A high R² or statistically significant coefficient does not establish a causal demand response or validate an out-of-sample forecast.
- Scenario inputs and uploaded rows are held in application memory and are not persisted to a server.

MarginScope is intended for transparent scenario exploration and preliminary analysis. Its outputs should be interpreted alongside market context and an appropriate empirical research design.

## Software and project structure

- **UI:** React 19 and TypeScript
- **Desktop shell:** Electron
- **Build tooling:** Vite, Tailwind CSS, and `vite-plugin-pwa`
- **Core calculations:** `src/utils/economics.ts`
- **Scenario interface:** `src/components/ExecutiveSimulator.tsx`
- **Regression interface:** `src/components/ElasticityEstimator.tsx`
- **Desktop launchers:** `electron/dev.cjs`, `electron/launch.cjs`, and `electron/main.cjs`
- **Figures:** `docs/screenshots/` (selected from the source images retained under `photos/`)

## License and attribution

No license file or publication DOI is currently included in this repository. Add the authorship, institutional affiliations, software license, and persistent archive identifier before submitting or redistributing the project as a citable research software release.
