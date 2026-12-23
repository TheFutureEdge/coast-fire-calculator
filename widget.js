import { scenarioChanges, comparePlans } from './index.js'

export const sample = Object.freeze({
  age: 35, retirementAge: 65, balance: 150000, monthlyContribution: 1250, annualSpending: 42000,
  annualPartTimeIncome: 30000, returnPct: 7, inflationPct: 2.5, withdrawalPct: 4
})
const fields = [
  ['age','Age today',18,100], ['retirementAge','Retire at',18,100],
  ['balance','Invested today',0,1e10,'$'], ['monthlyContribution','Monthly savings',0,1e7,'$'],
  ['annualSpending','Yearly spending',1,1e8,'$'], ['annualPartTimeIncome','Part-time pay per year',0,1e8,'$'],
  ['returnPct','Investment return',-15,25,'%'], ['inflationPct','Inflation',-5,25,'%'],
  ['withdrawalPct','Withdrawal rate',0.1,20,'%']
]
const full = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const compact = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:2})
const money = n => (Math.abs(n)>=1e8 ? compact : full).format(n)
const ageAt = (age,n) => n===null?'Beyond plan':n===0?'Today':'Age '+(age+Math.floor(n/12))+(n%12?' + '+n%12+' mo':'')
const modeLabel = key => key==='coast'?'Coast FIRE':'Barista FIRE'
const keyFor = mode => mode==='barista'?'barista':'coast'

function plot(input, data, key) {
  const {timeline, months} = data
  const chosen = data[key+'Month']
  const top = Math.max(...timeline.map(row=>Math.max(row.saving,row[key]))) * 1.08
  const x = i => 79 + 528 * i/Math.max(1,months)
  const y = value => 220 - 202 * value/top
  const path = metric => timeline.map(r=>(r.month?'L':'M')+x(r.month).toFixed(2)+' '+y(r[metric]).toFixed(2)).join(' ')
  const ticks = [0,1,2,3,4].map(i=>top*i/4)
  const years = Math.min(5,months/12)
  const xTicks = Array.from({length:years+1},(_,i)=>Math.round(months/12*i/Math.max(1,years)))
  const svg = [
    '<svg viewBox="0 0 636 275" role="img" aria-label="Projected balance versus the amount needed to switch. The yearly figures are in the table below.">',
    ...ticks.map(v=>'<line x1="79" x2="608" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#dfe6e2"/><text x="68" y="'+(y(v)+5)+'" text-anchor="end">'+compact.format(v)+'</text>'),
    ...xTicks.map(v=>'<text x="'+x(v*12)+'" y="250" text-anchor="middle">'+(input.age+v)+'</text>'),
    '<path d="'+path('saving')+' L'+x(months)+' 220 L79 220 Z" fill="#128169" opacity=".09"/>',
    '<path d="'+path(key)+'" fill="none" stroke="#a94d21" stroke-width="3.5" stroke-dasharray="8 6"/>',
    '<path d="'+path('saving')+'" fill="none" stroke="#08745d" stroke-width="4"/>'
  ]
  if(chosen!==null){
    const cx=x(chosen),cy=y(timeline[chosen].saving)
    svg.push('<path d="M'+cx+' '+cy+' V220" stroke="#08745d" stroke-width="1.5" stroke-dasharray="3 4"/>',
      '<circle cx="'+cx+'" cy="'+cy+'" r="7" fill="#fcce6f" stroke="#173d37" stroke-width="3"/>')
  }
  if(!months)svg.push('<circle cx="79" cy="'+y(timeline[0][key])+'" r="5" fill="#a94d21"/>',
    '<circle cx="79" cy="'+y(timeline[0].saving)+'" r="4" fill="#08745d"/>')
  return svg.join('')+'</svg>'
}

function results(input, mode, data = comparePlans(input)) {
  const key = keyFor(mode), initial = data.timeline[0][key]
  const when = data[key+'Month'], gap = initial - input.balance
  const timeline = data.timeline.filter(row=>row.month%12===0)
  const downside = input.returnPct>=-14 ? comparePlans({...input,returnPct:input.returnPct-1}) : null
  const scenario = key==='coast' ? 'Earnings cover spending until retirement. Your savings grow without new deposits.'
    : 'You stop saving and use your portfolio to cover '+money(data.monthlyGap)+' a month until retirement.'
  const span = when===null?'' : [[Math.floor(when/12),'year'],[when%12,'month']].filter(([n])=>n>0)
    .map(([n,label])=>n+' '+label+(n===1?'':'s')).join(' and ')
  const note = when===null ? 'The projected balance falls short by retirement.' :
    when===0 ? 'Your current balance meets the model’s threshold.' :
    'Keep saving '+money(input.monthlyContribution)+' a month for '+span+'.'
  return '<section class="cf-snapshot"><div class="cf-lead"><div><small>First feasible switch</small><strong>'+ageAt(input.age,when)+'</strong></div>'+
    '<div class="cf-label">'+modeLabel(key)+'</div></div><p>'+note+'</p>'+
    '<div class="cf-totals"><div><small>Needed today</small><b>'+money(initial)+'</b></div>'+
    '<div><small>'+(gap>=0?'Gap today':'Above target')+'</small><b>'+money(Math.abs(gap))+'</b></div>'+
    '<div><small>At retirement</small><b>'+money(data.target)+'</b></div></div></section>'+
    '<div class="cf-plot"><div class="cf-caption"><b>The path to age '+input.retirementAge+'</b><span>Today’s USD</span></div>'+
    '<p>'+scenario+'</p><div class="cf-legend"><span>Saving as planned</span><span>Needed to switch</span></div>'+
    plot(input,data,key)+'<div class="cf-note"><span>Real annual return <b>'+data.realReturnPct.toFixed(2)+'%</b></span>'+
    '<span>Monthly savings to reach retirement target <b>'+(data.needed===null?'No time left':money(Math.ceil(data.needed)))+'</b></span></div>'+
    (downside?'<p class="cf-risk">If returns fall by one percentage point, the model gives <b>'+ageAt(input.age,downside[key+'Month']).toLowerCase()+'</b>.</p>':'')+
    '</div><details class="cf-data"><summary>Year-by-year amounts</summary><div tabindex="0" role="region" aria-label="Yearly amounts"><table><thead><tr><th>Age</th><th>Balance</th><th>Coast target</th><th>Barista target</th></tr></thead><tbody>'+
    timeline.map(r=>'<tr><th scope="row">'+(input.age+r.month/12)+'</th><td>'+money(r.saving)+'</td><td>'+money(r.coast)+'</td><td>'+money(r.barista)+'</td></tr>').join('')+
    '</tbody></table></div></details>'
}

export function renderPlanner() {
  return '<div class="cf-widget"><div class="cf-form"><div class="cf-caption"><b>Your plan</b><button type="button" data-reset>Reset example</button></div>'+
    '<p>Use today’s dollars and take-home pay.</p><div class="cf-grid">'+
    fields.map(([k,label,min,max,unit])=>'<label>'+label+'<span>'+(unit==='$'?'$':'')+
      '<input name="'+k+'" type="number" step="'+(unit?'any':1)+'" min="'+min+'" max="'+max+'" required value="'+sample[k]+'" />'+(unit==='%'?'%':'')+'</span></label>').join('')+
    '</div><p class="cf-fine">Annual rates are assumptions. Enter a return after fees, before inflation. Inputs stay in this tab.</p>'+
    '<button type="button" data-export>Download monthly CSV <span aria-hidden="true">↓</span></button></div>'+
    '<div class="cf-work"><div class="cf-modes" role="group" aria-label="Choose a work scenario">'+
    '<button type="button" data-mode="coast" aria-pressed="true">Coast FIRE</button><button type="button" data-mode="barista" aria-pressed="false">Barista FIRE</button></div>'+
    '<div class="cf-update" role="status"></div><div data-results>'+results(sample,'coast')+'</div></div></div>'
}

export function planCsv(input) {
  const {timeline} = comparePlans(input)
  const keys=fields.map(f=>f[0])
  const amounts = new Intl.NumberFormat('en-US', {useGrouping:false, maximumFractionDigits:2}).format
  const assumptions = fields.map(([key,,,,unit]) => unit === '$' ? amounts(Number(input[key])) : Number(input[key]))
  return [['month','projectedBalance','coastTarget','baristaTarget',...keys],
    ...timeline.map(r=>[r.month,r.saving.toFixed(2),r.coast.toFixed(2),r.barista.toFixed(2),...assumptions])]
    .map(row=>row.join(',')).join('\r\n')+'\r\n'
}

export function mountPlanner(root) {
  const compare = createComparison()
  const inputs = Array.from(root.querySelectorAll('input'))
  const modes = Array.from(root.querySelectorAll('[data-mode]'))
  const target = root.querySelector('[data-results]'), status = root.querySelector('[role=status]')
  const download = root.querySelector('[data-export]')
  const release = new AbortController()
  const opts = {signal:release.signal}
  const values = () => Object.fromEntries(inputs.map(el=>[el.name,el.valueAsNumber]))
  let mode='coast'
  function update(){
    const open = target.querySelector('details')?.open
    const input=values()
    const invalid=inputs.find(el=>!el.validity.valid || (el.name==='retirementAge' && input.retirementAge<input.age))
    for(const el of inputs)el.setAttribute('aria-invalid',String(invalid===el))
    status.className=invalid?'cf-warning':'cf-update'
    target.hidden=download.disabled=Boolean(invalid)
    if(invalid){
      const name=fields.find(f=>f[0]===invalid.name)[1]
      status.textContent=invalid.name==='retirementAge' && input.retirementAge<input.age ? 'Retirement age must be at least your age today.' :
        name+' needs a value between '+invalid.min+' and '+invalid.max+(invalid.step==='1'?' in whole years.':'.')
      return
    }
    const projections=comparePlans(input)
    target.innerHTML=results(input,mode,projections)
    compare(target, projections)
    if(open)target.querySelector('details').open=true
    status.textContent=modeLabel(mode)+' first switch, '+target.querySelector('strong').textContent+'.'
  }
  for(const el of inputs)el.addEventListener('input',update,opts)
  for(const btn of modes)btn.addEventListener('click',()=>{
    mode=keyFor(btn.dataset.mode)
    modes.forEach(other=>other.setAttribute('aria-pressed',String(other===btn)))
    update()
  },opts)
  root.querySelector('[data-reset]').addEventListener('click',()=>{
    inputs.forEach(el=>{el.value=String(sample[el.name])})
    modes[0].click()
  },opts)
  download.addEventListener('click',()=>{
    const url=URL.createObjectURL(new Blob([planCsv(values())],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a')
    a.href=url
    a.download='retirement-path.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),5000)
  },opts)
  update()
  return ()=>release.abort()
}

// Scoped to one mount. Only model results are retained, never raw fields or storage.
function createComparison() {
  let pinned
  const format = (value, unit) => {
    if (value === null) return 'Not reached'
    const n = Math.abs(value) < 0.005 ? 0 : value
    return unit === '$' ? n.toLocaleString('en-US', {style:'currency', currency:'USD'})
      : n.toLocaleString('en-US',{maximumFractionDigits:2}) + (unit === '%' ? '%' : ' ' + unit)
  }
  return function show(container, current, context = '') {
    const slot = document.createElement('section')
    slot.className = 'plan-compare'
    slot.setAttribute('aria-label','Compare scenarios')
    function draw() {
      const rows = scenarioChanges(current, pinned?.result)
      slot.replaceChildren()
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = pinned ? 'Clear comparison' : 'Pin these results'
      button.onclick = event => {
        event.stopPropagation()
        pinned = pinned ? undefined : { result:current, context }
        draw()
        slot.querySelector('button').focus({preventScroll:true})
      }
      slot.append(button)
      const note = document.createElement('p')
      note.textContent = pinned ? 'Change the inputs to compare against the pinned results in this tab.' : 'Change part-time pay or contributions to see when each work schedule becomes possible.'
      slot.append(note)
      if (!pinned) return
      const grid = document.createElement('div')
      grid.className = 'plan-values'
      function cell(value, tag = 'span') {
        const el = document.createElement(tag)
        el.textContent = value
        grid.append(el)
      }
      cell('Measure','b')
      cell('Pinned' + (pinned.context ? ' · '+pinned.context : ''),'b')
      cell('Now' + (context ? ' · '+context : ''),'b')
      for (const row of rows) {
        cell(row.label)
        cell(format(row.before,row.unit))
        const delta = row.change
        const label = delta === null ? '' : (delta >= 0.005 ? '+' : '') + format(delta, row.unit === '%' ? 'pp' : row.unit)
        cell(format(row.value,row.unit),'b')
        if (label) {
          const change = document.createElement('small')
          change.textContent = label
          grid.lastChild.append(change)
        }
      }
      slot.append(grid)
      note.textContent = 'Changes below each current value are relative to pinned results.' +
        (rows.some(row=>row.unit === '%' || row.unit === 'pp') ? ' pp means percentage points.' : '')
    }
    draw()
    const first = container.firstElementChild
    if (first) first.after(slot)
    else container.append(slot)
  }
}
