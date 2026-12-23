export type Assumptions = {
  age: number
  retirementAge: number
  balance: number
  monthlyContribution: number
  annualSpending: number
  annualPartTimeIncome: number
  returnPct: number
  inflationPct: number
  withdrawalPct: number
}
export type Comparison = {
  months: number
  realReturnPct: number
  target: number
  monthlyGap: number
  needed: number | null
  coastMonth: number | null
  baristaMonth: number | null
  timeline: { month: number; saving: number; coast: number; barista: number }[]
}
export function comparePlans(input: Assumptions): Comparison
export function scenarioChanges(current: Comparison, pinned?: Comparison): Array<{
  label: string; unit: string; before: number | null; value: number | null; change: number | null
}>
