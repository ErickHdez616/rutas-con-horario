/** Verify that every recovery offered by the planner can be tried in the UI. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {base} from './docs/base.js'
import {recovery,solve} from './docs/route.js'

const html=fs.readFileSync(new URL('./docs/index.html',import.meta.url),'utf8')
function options(id){
 const select=html.split('<select id="'+id+'">')[1].split('</select>')[0]
 const values=Array.from(select.matchAll(/<option value="([0-9]+)"/g),m=>Number(m[1]))
 assert.ok(values.length)
 assert.equal(new Set(values).size,values.length)
 return values
}
const choices={delay:options('delay'),capacity:options('capacity'),minutesPerBlock:options('block')}
let scenarios=0,suggestions=0,near=0,feasible=0
const repairs={}
for(const delay of choices.delay)for(const capacity of choices.capacity)for(const minutesPerBlock of choices.minutesPerBlock){
 const cfg={...base,delay,capacity,minutesPerBlock}
 scenarios++
 const result=solve(cfg)
 if(result.best)feasible++
 if(result.nearest.feasible)near++
 for(const r of recovery(cfg)){
  const key=r.attribute+'='+r.value
  assert.ok(choices[r.attribute].includes(r.value),key+' cannot be selected')
  const trial=solve({...cfg,[r.attribute]:r.value}).best
  assert.equal(trial?.order,r.order)
  assert.equal(trial?.end,r.end)
  suggestions++
  repairs[key]=(repairs[key]??0)+1
 }
}
console.log(JSON.stringify({scenarios,feasible,near,suggestions,repairs}))
