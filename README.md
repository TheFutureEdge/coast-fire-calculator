# Coast FIRE calculator

[Use the calculator on iPulse AI](https://ipulseai.com/tools/coast-fire-calculator)

Compare two ways to reduce work before retirement. Model a date when earnings
could cover expenses with no further contributions, or a date when investments
could also cover a gap in part-time pay. Change assumptions and compare both
thresholds on a monthly schedule expressed in today's dollars.

[Download the offline calculator](https://github.com/TheFutureEdge/coast-fire-calculator/releases/download/v1.1.1/demo.html)
and open it in a browser. The [source](demo.html) is a complete offline file.
The example has a chart, an accessible yearly table, a one-point return
sensitivity and CSV export. No sign-in, analytics or network calls are required.
Keep exported files private if you use personal figures.

## Compare two scenarios

Select **Pin these results** and edit your assumptions. Change part-time pay or contributions to see when each work schedule becomes possible.
The comparison stays in memory until you clear it or leave the calculator.
The download still describes the current plan. The module also exports
`scenarioChanges(current, pinned)` for comparing two calculation results.
It returns the value, the previous figure and the signed change. A missing
checkpoint has no numeric change. Dollar amounts use dollars even when
the underlying model represents a value in cents.

## Try the model

Use the ES module directly from this checkout, or install the archive from
[release 1.1.1](https://github.com/TheFutureEdge/coast-fire-calculator/releases/tag/v1.1.1)
with `npm install ./thefutureedge-coast-fire-calculator-1.1.1.tgz`. No runtime dependencies.

```js
import {comparePlans} from './index.js'

const result = comparePlans({
  age: 35, retirementAge: 65, balance: 150000,
  monthlyContribution: 1250, annualSpending: 42000,
  annualPartTimeIncome: 30000, returnPct: 7, inflationPct: 2.5, withdrawalPct: 4
})
console.log(result.coastMonth, result.baristaMonth) // 143, 220
```

For this fictional household the modeled target at 65 is $1,050,000.
They could stop adding money once investments reach the moving Coast FIRE
threshold. In this example that first happens after 143 months. If earnings
instead cover $30,000 of the $42,000 spending assumption, the portfolio has
to cover $1,000 per month. That moves the first feasible switch to month 220.
A month of zero means today. A null month means the threshold is never
reached by retirement under those assumptions.

## Accounting conventions

All fields are required finite numbers. Ages are whole years from 18 to 100.
Enter annual percentages as percentage points. Contributions are monthly.
Balance, spending, contributions and take-home pay use the same currency in
today's purchasing power. The example displays USD. Supply a nominal return
after fees. The library accepts negative real returns and handles zero rates,
zero saving and retirement today. See [the input bounds](index.js).

1. Divide annual retirement spending by the assumed withdrawal fraction to
   get the target. It is a planning assumption, with no success guarantee.
2. Use the monthly real growth factor
   `g = ((1 + nominal) / (1 + inflation))^(1/12)` with fractional rates.
3. At each month, discount the target by `g^remainingMonths`. This is the
   Coast threshold. Earnings cover expenses until retirement.
4. For the Barista threshold add the present value of the monthly shortfall
   between spending and take-home pay for the remaining months. Payments
   are month-end. Surplus pay is ignored. A zero real rate uses the sum of
   those payments directly.
5. Compare each threshold to the balance if full saving continues until
   that month. Return the first crossing for each path. The green path is a
   comparison baseline. It does not simulate continued deposits after a switch.

`needed` is the constant monthly contribution to hit the retirement target
when saving through retirement. It is null if no time remains and funding is
short. Computation uses floating point without rounding each month.
The CSV rounds outputs to cents. The display rounds required monthly savings
up to whole dollars.

Actual returns vary. The model does not simulate sequence risk, pensions,
tax changes, volatility, longevity or withdrawals after retirement. It
provides hypothetical illustrations and cannot determine when a person
should leave a job or retire.

## Embed the widget

```js
import {renderPlanner, mountPlanner} from './widget.js'
import './widget.css' // for bundlers, or link the stylesheet in HTML

const root = document.querySelector('#planner')
root.innerHTML = renderPlanner()
const dispose = mountPlanner(root)
// Call dispose() on unmount.
```

Use a dedicated container. The renderer returns an initial example for
server rendering. The enhancement reads only the labeled numeric fields.
Rebuild the self-contained version with `npm run build`. Run `npm test`
and `npm pack --dry-run` on Node 24 before publishing changes. Tests include
independent month-by-month cash-flow checks and a demo consistency check.

Maintained by Future Edge Group for [iPulse AI](https://ipulseai.com/open-source).
See [security and maintenance](SECURITY.md). MIT licensed.

## Display precision

Monetary results and exported dollar amounts use at most two decimal places. The model retains calculation precision internally.
