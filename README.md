# HeatMap Wheat

A browser-based React app for exploring wheat field trial observations, visualizing spatial variation and comparing breeding lines with check varieties.

**All included observations are synthetic.** Site names, trial names, genotype names, identifiers, field layouts and measurements are generated from scratch for demonstration. They do not represent actual breeding materials or field trials.

## Open the app

Download `index.html` and open it in a modern browser. The single-file app includes React, the Excel reader, Montserrat and the demonstration dataset, so it works offline. No account or server is required.

You may also serve this repository as a static website. Uploading code to GitHub does not by itself enable GitHub Pages.

## Features

- Select a site, trial and trait to inspect a spatial heatmap.
- Row numbers increase from bottom to top by default; use **Flip row direction** when needed.
- Strong red–yellow–green colors show poor-to-good performance. **Lower values are better** reverses the color mapping for the selected trait.
- Zoom from 100% to 600%, type a percentage, or adjust it in 10-point steps.
- Use **Check on map** to highlight all checks, one check, or none. The options reflect the plotted site and trial. This does not filter plots or change the ranking reference. Check genotypes are identified by names containing `TBIO` or `BIOTRIGO`.
- Inspect genotype, trial name, field coordinates, block and plot observations.
- **Show block boundaries** traces the perimeter of blocks using the imported Block field. Touching blocks share a dashed boundary. Blank Block values are not assigned to a block. Hiding lost plots does not change known block boundaries. Select one trial if field coordinates overlap.
- With one trial selected, **Spatial trend** shows a descriptive fit of the selected trait to row and column jointly. Slopes use raw source units per coordinate step. The panel explains the direction as drawn; flipping the map changes the direction text, not the coefficients. The panel excludes lost and missing values, needs at least six valid plots, and does not adjust for genotypes, blocks or spatial dependence. R² describes the fitted linear plane, not a significance test or evidence against localized patterns.
- Compare breeding lines against check means or an individual check variety.
- Plot details and the hover tooltip compare the selected genotype's mean with each check's mean within that exact site, trial and block. One line is shown per check genotype; 100% equals its mean. Lost and missing plots are excluded, and an unavailable or zero check mean is shown as a dash. This is separate from the trial-wide ranking.
- Select one trial and use **Find genotype** to highlight matching visible plots and jump to them. An exact name takes precedence over a partial match.
- Explore relative performance and observed variability across trial environments.
- Export genotype rankings as an Excel workbook.

## Import field trial observations

In PhenomeOne, use **Template HeatMap app** in the **Observations** tab at folder level. Choose **Import Excel**, select the workbook, choose a worksheet and select **Load selected sheet**.

The included `examples/synthetic-wheat-demo.xlsx` demonstrates the expected format using only synthetic records.

| PhenomeOne column | Used as |
| --- | --- |
| `Entity name` | Trial |
| `Location` | Site |
| `Name` | Genotype / breeding line |
| `Plot name` | Plot identifier |
| `Row`, `Column` | Integer field coordinates |
| `Block` | Block identifier |
| `DISC` or `DISC (Lost)` | Lost-plot flag |
| Columns after `DISC` | Traits, including traits with no observations yet |

The original format with `Trial`, `Location`, `Genotype`, `Plot`, `Row`, `Column` and `Lost` is also accepted. Duplicate `FEID` headers exported by the template are supported. Duplicate coordinates within the same site and trial are rejected to prevent overlapping observations.

Missing observations remain missing; zero is treated as an observed value. Lost plots (`1`, `true`, `yes`, or legacy `sim`) are always excluded from ranking calculations. They can be shown or hidden on the heatmap.

## Comparison methodology

A trial environment is a site × trial combination. Within each environment, each genotype mean is divided by the mean of the chosen check plots. Relative performance is the average of those ratios minus one, with equal weight per available environment. Environments with no valid or nonzero check reference do not contribute to the ratio.

The trait mean in ranking tables also assigns equal weight to each observed environment. Summary cards show pooled valid plot means. N is the number of valid plots; Env. counts environments with valid check references. Variability is the population standard deviation of the ratios across environments, expressed in percentage points.

These comparisons are descriptive. They do not adjust for experimental design or spatial effects and do not establish statistical significance or genetic stability. Compare testing coverage as well as performance. Higher values rank first; the color reversal control changes the heatmap only. Traits for which lower values are desirable require agronomic interpretation.

Units and trait codes follow the imported source. The app does not infer whether a yield observation is expressed per plot or per hectare.

## Data handling

Imported workbooks are processed locally in browser memory. The app has no upload endpoint, analytics or remote data storage. Importing a workbook replaces the in-memory dataset. Reloading the page restores the synthetic demonstration data.

Only the app, its dependencies and synthetic examples are included in this repository. Do not commit real trial workbooks, identifiers or observations.

## Rebuild and verify

With Node.js installed, run:

```sh
node app/build.cjs
node app/check-public.cjs
```

The build creates `index.html` and a copy in `outputs/HeatMap-Wheat-GDM.html`. JSX is compiled using the vendored Babel standalone package. No dependency installation or real workbook is required. The demo is generated deterministically by `app/synthetic-data.cjs`.

## Branding and dependencies

The interface uses GDM branding and the Montserrat font. GDM marks remain the property of their respective owner; this repository does not grant trademark rights.

Third-party components: React / React DOM 18.3.1 (MIT), Babel standalone 7.26.9 (MIT), SheetJS Community Edition 0.20.3 (Apache-2.0) and Montserrat (SIL Open Font License). Notices are retained in the bundled scripts; license texts are in `third-party-licenses/`.
