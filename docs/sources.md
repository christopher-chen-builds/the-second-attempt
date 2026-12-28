# Sources and rights

Reviewed 28 December 2026. No observational dataset or time series is used.

| Material | Origin and date | Use and limitations | Rights |
| --- | --- | --- | --- |
| Fictional model inputs | Christopher Chen, 28 December 2026, [scenario definition](../src/model.ts) | A single hypothetical batch. Inputs are tasks, cents per call, success percentages, retry count, dollars per hour and seconds. Percentages become probabilities, seconds become hours and cents become dollars. Edits and simulations stay in the browser. These values do not measure any product. | Original example |
| Question | Christopher Chen, [The Token Tax Is Over](https://www.christopherchen.info/writing/the-token-tax-is-over), 7 August 2026, accessed 28 December 2026 | Inspiration for comparing costs per finished task. No prices, text or results were imported. | Linked to the original essay |
| Calculations and images | [Exact model](../src/model.ts), [batch simulation](../src/sample.ts) and [browser captures](../tests/browser.mjs), 28 December 2026 | Calculated and simulated USD per batch. Screenshots use the original assumptions, seed 4217 and a 180-second fix. The opening dot grids illustrate first-pass percentages. | Original work by Christopher Chen |
| Type | [Fraunces](https://github.com/undercasetype/Fraunces) and [Public Sans](https://github.com/uswds/public-sans), packages retrieved 28 December 2026 | Unmodified Latin variable-weight WOFF2 files from the two version-locked font packages. | SIL Open Font License 1.1 |
| Runtime code | [Svelte](https://github.com/sveltejs/svelte) and [esm-env](https://github.com/benmccann/esm-env), retrieved 28 December 2026 | Compiled and minified locally. The [lockfile](../package-lock.json) records exact package versions and integrity digests. | MIT |

The build copies the full font and bundled code notices into `dist/notices.txt`. Development tools remain separate from the app. Original code, text, logo and images © 2026 Christopher Chen. All rights reserved unless otherwise indicated.
