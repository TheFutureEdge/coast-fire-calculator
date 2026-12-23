/** Amounts are in today's currency units. Percentages use 5 for 5%. */
export function comparePlans(input) {
  if (!input || typeof input !== 'object') throw new TypeError('Supply the planning assumptions.')
  const read = (key, min, max, whole = false) => {
    const value = input[key]
    if (!Number.isFinite(value) || value < min || value > max || (whole && !Number.isInteger(value))) {
      throw new RangeError(key + ' must be ' + (whole ? 'a whole number ' : '') + 'between ' + min + ' and ' + max + '.')
    }
    return value
  }
  const age = read('age', 18, 100, true)
  const retirementAge = read('retirementAge', age, 100, true)
  const balance = read('balance', 0, 1e10)
  const monthlyContribution = read('monthlyContribution', 0, 1e7)
  const annualSpending = read('annualSpending', 1, 1e8)
  const annualPartTimeIncome = read('annualPartTimeIncome', 0, 1e8)
  const nominal = read('returnPct', -15, 25)
  const inflation = read('inflationPct', -5, 25)
  const withdrawal = read('withdrawalPct', 0.1, 20)
  const months = 12 * (retirementAge - age)
  const logRate = (Math.log1p(nominal / 100) - Math.log1p(inflation / 100)) / 12
  const rate = Math.expm1(logRate)
  const growth = n => Math.exp(n * logRate)
  const annuity = n => rate === 0 ? n : Math.expm1(n * logRate) / rate
  const target = annualSpending / (withdrawal / 100)
  // Part-time earnings offset spending. Surplus income is not invested.
  const monthlyGap = Math.max(0, annualSpending - annualPartTimeIncome) / 12
  const needed = months ? Math.max(0, (target - balance * growth(months)) / annuity(months)) : balance >= target ? 0 : null
  const timeline = []
  let coastMonth = null
  let baristaMonth = null
  for (let month = 0; month <= months; month++) {
    const remaining = months - month
    const saving = balance * growth(month) + monthlyContribution * annuity(month)
    const coast = target / growth(remaining)
    const barista = coast + monthlyGap * -annuity(-remaining)
    const covers = amount => saving + 8 * Number.EPSILON * Math.max(saving, amount) >= amount
    if (coastMonth === null && covers(coast)) coastMonth = month
    if (baristaMonth === null && covers(barista)) baristaMonth = month
    timeline.push({ month, saving, coast, barista })
  }
  return { months, realReturnPct: Math.expm1(logRate * 12) * 100, target, monthlyGap, needed,
    coastMonth, baristaMonth, timeline }
}
// Turn the exact model output into comparable metrics without parsing display text.
export function scenarioChanges(current, pinned) {
  function values(r) {
    return [
      ['Target balance', r.target, '$'],
      ['Monthly income gap', r.monthlyGap, '$'],
      ['Months to Coast', r.coastMonth, 'mo'],
      ['Months to Barista', r.baristaMonth, 'mo']
    ]
  }
  const saved = pinned ? values(pinned) : []
  return values(current).map(([label, value, unit], i) => {
    const before = saved[i]?.[1] ?? null
    const change = before === null || value === null ? null : value - before
    return { label, unit, before, value, change }
  })
}
