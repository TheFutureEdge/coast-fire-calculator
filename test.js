import assert from 'node:assert/strict'
import test from 'node:test'
import {comparePlans} from './index.js'
const example = {age: 35, retirementAge: 65, balance: 150000, monthlyContribution: 1250,
  annualSpending: 42000, annualPartTimeIncome: 30000, returnPct: 7, inflationPct: 2.5, withdrawalPct: 4}
const run = updates => comparePlans({...example,...updates})
const close = (x,y) => assert.ok(Math.abs(x-y) < Math.max(1,Math.abs(y))*1e-10)

test('exact real rate and discounted target',()=>{
  const m = run({})
  close(m.realReturnPct,(1.07/1.025-1)*100)
  close(m.target,1050000)
  close(m.timeline[0].coast,1050000*(1.025/1.07)**30)
  close(m.timeline.at(-1).barista,m.target)
  assert.equal(m.timeline.length,361)
})

test('zero real return and monthly cash shortfalls',()=>{
  const m = run({returnPct:2.5,balance:900000})
  assert.equal(m.monthlyGap,1000)
  assert.equal(m.coastMonth,120)
  assert.equal(m.timeline[0].barista,1410000)
  assert.equal(m.baristaMonth,227)
  close(m.needed,150000/360)
})

test('a month-end simulation independently funds the target in each mode',()=>{
  for(const pct of [-2,2.5,2.5000000001,7,12]){
    const m=run({returnPct:pct})
    const factor=((1+pct/100)/1.025)**(1/12)
    for(const key of ['coast','barista']){
      let sum=m.timeline[0][key]
      for(let i=0;i<m.months;i++)sum=sum*factor-(key==='coast'?0:m.monthlyGap)
      close(sum,m.target)
    }
    let saved=example.balance
    for(let i=0;i<m.months;i++)saved=saved*factor+m.needed
    if(example.balance*factor**m.months>=m.target){
      assert.equal(m.needed,0)
      assert.ok(saved>=m.target)
    }else close(saved,m.target)
  }
})

test('transition is the first feasible month and never earlier with a gap',()=>{
  const m=run({})
  for(const k of ['coast','barista']){
    const n=m[k+'Month']
    assert.ok(n>0)
    assert.ok(m.timeline[n].saving>=m.timeline[n][k])
    assert.ok(m.timeline[n-1].saving<m.timeline[n-1][k])
  }
  assert.ok(m.baristaMonth>=m.coastMonth)
})

test('surplus earnings are not reinvested',()=>{
  const m=run({annualPartTimeIncome:60000})
  assert.equal(m.monthlyGap,0)
  assert.equal(m.coastMonth,m.baristaMonth)
  assert.ok(m.timeline.every(r=>r.coast===r.barista))
})

test('retirement now, already funded and not reached are distinct outcomes',()=>{
  assert.equal(run({balance:2000000}).coastMonth,0)
  assert.equal(run({balance:0,monthlyContribution:0}).coastMonth,null)
  assert.equal(run({retirementAge:35}).needed,null)
  const m=run({balance:1050000,retirementAge:35})
  assert.equal(m.baristaMonth,0)
  assert.equal(m.needed,0)
})

test('reject missing values, non-numbers and inverted ages',()=>{
  for(const value of [null,NaN,Infinity,'5',undefined])assert.throws(()=>run({balance:value}),RangeError)
  for(const update of [{withdrawalPct:0},{retirementAge:34},{age:19.5},{balance:-1},{returnPct:-100}])assert.throws(()=>run(update),RangeError)
  assert.throws(()=>comparePlans(),TypeError)
})
test('CSV preserves monthly assumptions including month zero and both paths',async()=>{
  const {planCsv,renderPlanner}=await import('./widget.js')
  const rows=planCsv(example).trim().split('\r\n')
  assert.equal(rows.length,362)
  assert.equal(rows[1].split(',')[1],'150000.00')
  assert.equal(rows.at(-1).split(',')[3],'1050000.00')
  assert.equal(rows[1].split(',').length,rows[0].split(',').length)
  assert.match(renderPlanner(),/Year-by-year amounts/)
  assert.throws(()=>planCsv({...example,age:'=1+2'}),RangeError)
})
import { scenarioChanges } from './index.js'
test('compare raw model results with a pinned scenario without changing either', () => {
  const current = comparePlans(example)
  const original = JSON.stringify(current)
  assert.equal(scenarioChanges(current).length, 4)
  for (const r of scenarioChanges(current)) {
    assert.equal(r.change, null)
    assert.ok(r.value === null || Number.isFinite(r.value))
  }
  for (const r of scenarioChanges(current, current)) assert.equal(r.change, r.value === null ? null : 0)
  assert.equal(JSON.stringify(current), original)
})

import { planCsv } from './widget.js'
test('CSV rounds currency inputs without rounding rates', () => {
  const [keys, first] = planCsv({...example,monthlyContribution:123.4567,returnPct:6.4321}).split('\r\n').map(line=>line.split(','))
  assert.equal(first[keys.indexOf('monthlyContribution')], '123.46')
  assert.equal(first[keys.indexOf('returnPct')], '6.4321')
})
