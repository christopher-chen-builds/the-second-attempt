# The Second Attempt

A personal experiment by Christopher Chen. Pick one of two fictional models, then change the time it takes a person to fix a mistake. The cheaper call can lead to the more expensive batch.

![At three minutes per fix, Model B saves $408 across 10,000 tasks. Its dashed cost line crosses Model A’s solid line near 118 seconds.](docs/desktop.png)

[Mobile view](docs/mobile.png) · [Share image](docs/share.png) · [Sources and licenses](docs/sources.md) · [The Token Tax Is Over](https://www.christopherchen.info/writing/the-token-tax-is-over)

## Run locally

Use Node.js 24 or newer and npm. Python 3 runs the independent check. The browser test uses an installed Chrome.

```sh
npm ci --ignore-scripts
npm run build
npm run preview
```

Open the loopback address printed by the preview server. It chooses a free port and serves the static `dist/` directory under `/the-second-attempt/`. Assets, fonts and the worker are local. No keys or runtime services are needed.

## Reproduce the reversal

Pick A. Keep 10,000 tasks, one retry and $60/hour. A costs 2¢ per call with 80% first-pass and 80% conditional retry success. B costs 10¢ with 98% for both. Choose **3 min** or append `#v1/A/10000/60/180/1/4217/2/80/80/10/98/98` to the preview URL.

| Expected result | A | B |
| --- | ---: | ---: |
| Paid calls | 12,000 | 10,200 |
| Manual fixes | 400 | 4 |
| Total at 60 seconds | $640 | $1,024 |
| Total at 180 seconds | $1,440 | $1,032 |
| Per completed task at 180 seconds | 14.4¢ | 10.32¢ |

B spends $780 more on calls but avoids 396 fixes. At $1 per minute, the break-even time is 60 × 780 ÷ 396 ≈ 118.1818 seconds. At three minutes B saves $408.

## When repeat failures change the answer

At one minute, A can spend its $780 call-fee advantage on 780 more fixes than B. B needs four, so A ties at 784 fixes. That requires 1,216 successes among A’s 2,000 retries, or **60.8% conditional success**.

Try **Independent retries** at **1 min**. In **Edit assumptions**, leave both first-pass rates and B’s retry rate alone. Set A’s retry success to 61% and A saves $4. Lower it to 60% and B saves $16. The inputs use whole percentages, so these two settings bracket the tie.

Choose **Repeated failures** to make both retry rates zero. A now pays $240 for calls and $2,000 for fixes. B pays $1,020 and $200. B saves $1,020 and the lines cross at 26 seconds. Turning retries off in this example saves $40 on A and $20 on B because none of the extra calls would resolve a task.

## How it works

For N tasks let c be the dollar price of an attempt, p the first-pass probability, q the retry probability **given a failure**, and b either zero or one retry. Harder tasks can be overrepresented among failures, so q is independently editable.

```text
calls = N × (1 + b × (1 − p))
fixes = N × (1 − p) × (1 − b × q)
cost  = c × calls + fixes × seconds × hourly pay / 3600
```

The comparison uses integer line coefficients before display rounding. All mistakes are detected and fixed successfully. It omits silent defects, waiting time and overhead. All prices and outcomes are hypothetical.

**Copy link** records the version, pick, task count, pay, seconds, retry switch, seed and both price/first/retry triples in the URL fragment. All fields are bounded whole numbers. Limits are 50,000 tasks, $500/hour, 240 seconds, 1,000¢ per call and 0–100% success. Reset returns to the blind choice.

**Seeded batches** runs 200 batches per model in a worker using Mulberry32 with a 32-bit seed. B uses the seed XOR 0x9e3779b9. Each attempt is a Bernoulli draw. Edits cancel pending work. The range discards the lowest and highest ten totals. It reflects batch variation with fixed probabilities. At seed 4217 the three-minute means round to $1,442.81 and $1,032.36.

## Verify

```sh
npm run check
npm test
npm run build
npm run browser
```

Tests include rational path enumeration in Python, exact edge cases, a five-standard-error check from the three possible task costs, deterministic replay, browser interactions, automated accessibility rules, layout and network checks. Use `npm run browser -- --capture` to refresh the three images from the production build.
