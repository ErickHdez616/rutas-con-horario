import test from 'node:test'
import assert from 'node:assert/strict'
import {base} from '../docs/base.js'
import {formatTime,hub,minutes,nearest,replay,solve,recovery,validate} from '../docs/route.js'
import {reconcile,summarize,examples} from '../docs/ledger.js'
const config=change=>({...structuredClone(base),...change})
const one=()=>examples()[0]
const log=n=>examples()[n-1]

test('base matrix is complete',()=>{
 const {counts,best,ties}=solve(base)
 assert.equal(counts.all,720)
 assert.equal(counts.ok,3)
 assert.equal(ties,2)
 assert.equal(best.order,'BCDFEA')
 assert.equal(best.road,110)
 assert.equal(best.end,162)
})
test('every stop appears once',()=>{
 for(const order of ['BBCDEA','ABCDEF0','AA','ABCDEZ','',[],undefined])assert.throws(()=>replay(base,order))
})
test('output independent of source order',()=>{
 const c=config({})
 c.stops.reverse()
 assert.deepEqual(solve(c),solve(base))
})
test('ties use lexical order',()=>{
 const first=replay(base,'BCDFEA'),second=replay(base,'BDCFEA')
 assert.equal(first.road,second.road)
 assert.equal(first.end,second.end)
 assert.equal(solve(base).best.order,first.order)
})
test('a late arrival can fail even with an open door',()=>{
 const p=replay(config({delay:4}),'BCDFEA')
 assert.ok(p.rows[2].arrive<75)
 assert.ok(p.late.includes('D'))
})
test('closed end allows work that finishes exactly then',()=>{
 const r=replay(config({delay:3}),'BCDFEA')
 assert.equal(r.rows[2].slack,0)
 assert.ok(r.feasible)
})
test('the last trip home counts',()=>{
 assert.equal(solve(config({shift:161})).best,null)
 assert.ok(solve(config({shift:162})).best)
})
test('do not silently drop a stop',()=>{
 const {best,counts}=solve(config({minutesPerBlock:5}))
 assert.equal(best,null)
 assert.equal(counts.window,720)
})
test('departure must fit before the first delivery',()=>{
 const impossible=solve(config({capacity:23}))
 assert.equal(impossible.counts.load,720)
 assert.equal(impossible.best,null)
})
test('capacity after an empty return matters',()=>{
 const n=nearest(base)
 assert.equal(n.initial,24)
 assert.equal(n.peak,29)
 assert.deepEqual(n.over,['A'])
})
test('sum of returned packages',()=>{
 const {best}=solve(base)
 assert.equal(best.returned,19)
 assert.equal(best.service+best.waiting+best.road+base.delay,best.end)
})
test('nearest can have the same drive time and be infeasible',()=>{
 const {best,nearest:n}=solve(base)
 assert.equal(n.road,best.road)
 assert.equal(n.feasible,false)
 assert.equal(n.rows.find(r=>r.id==='D').slack,-16)
})
test('waiting for a window',()=>assert.equal(nearest(base).rows[0].wait,9))
test('early departure changes which choice is possible',()=>{
 const late=solve(config({delay:5}))
 assert.equal(late.best.order,'BDCFEA')
 assert.equal(late.counts.ok,1)
})
test('minimum capacity found independently',()=>assert.deepEqual(recovery(config({capacity:22})),[{attribute:'capacity',value:24,order:'BCDFEA',end:162}]))
test('a timing example does not recommend accelerating',()=>assert.deepEqual(recovery(config({minutesPerBlock:5})),[]))
test('compare earliest change rather than guarantee a driver is available',()=>{
 const r=recovery(config({delay:15}))
 assert.equal(r[0].value,9)
 assert.equal(r[0].attribute,'delay')
})
test('no recovery requested when feasible',()=>assert.deepEqual(recovery(base),[]))
test('one delivery one return',()=>{
 const r=solve(config({capacity:7,stops:[base.stops[0]]}))
 assert.equal(r.counts.all,1)
 assert.equal(r.best.peak,7)
})
test('two minutes per movement even in a shared block',()=>assert.equal(minutes(hub,hub,4),2))
test('reject unbounded exact problem',()=>{
 assert.throws(()=>solve(config({stops:[]})))
 assert.throws(()=>solve(config({stops:Array(8).fill(base.stops[0])})))
})
test('no fractional or negative units',()=>{
 for(const [key,val] of [['take',-1],['drop',.5],['service',0],['open',500],['x',-1]]){
   const c=config({})
   c.stops[0][key]=val
   assert.throws(()=>validate(c))
 }
})
test('distinct IDs',()=>{
 const c=config({})
 c.stops[3].id=c.stops[1].id
 assert.throws(()=>solve(c))
})
test('invalid speed, time and capacity',()=>{
 for(const change of [{minutesPerBlock:0},{shift:-20},{delay:NaN},{capacity:'26'}])assert.throws(()=>solve(config(change)))
})
test('time labels start at 9 and carry day boundary',()=>{
 assert.equal(formatTime(0),'09:00')
 assert.equal(formatTime(162),'11:42')
 assert.equal(formatTime(900),'00:00 +1')
 assert.throws(()=>formatTime(-1))
})
test('manifest controls count unique entries',()=>{
 const a=summarize(examples())
 assert.deepEqual([a.manifests,a.ready,a.onHold,a.duplicates,a.gaps],[16,4,12,2,2])
})
test('duplicate event does not duplicate returns',()=>{
 const d=reconcile(log(16))
 assert.ok(d.ready)
 assert.equal(d.duplicates,1)
 assert.equal(d.received,log(16).back)
})
test('competing payloads invalidate a single key',()=>{
 const bad=log(10)
 const first=reconcile(bad)
 assert.ok(first.flags.includes('conflict'))
 assert.equal(first.ready,false)
 bad.log.reverse()
 assert.deepEqual(reconcile(bad),first)
})
test('photo and receipt are separate',()=>{
 assert.deepEqual(reconcile(log(3)).flags,['photo'])
 assert.deepEqual(reconcile(log(4)).flags,['receipt'])
})
test('a missing handoff is distinct from zero empties',()=>{
 assert.equal(reconcile(log(12)).missing,null)
 const first=one()
 first.log.at(-1).qty=0
 assert.equal(reconcile(first).missing,1)
})
test('no return expected can close without an event',()=>{
 const item=log(12)
 item.back=0
 assert.ok(reconcile(item).ready)
})
test('damage does not imply missing quantity',()=>{
 const x=reconcile(log(6))
 assert.equal(x.missing,0)
 assert.ok(x.flags.includes('damage'))
})
test('impossible damage count',()=>{
 const a=one()
 a.log.at(-1).damaged=9
 assert.ok(reconcile(a).flags.includes('invalid'))
})
test('a gap is an operational exception at 31 but not 30',()=>{
 assert.equal(reconcile(log(14)).longest,31)
 assert.ok(reconcile(log(14),31).ready)
 assert.ok(reconcile(one()).ready)
})
test('missing update can coexist with a receipt',()=>{
 const x=reconcile(log(7))
 assert.equal(x.proof.receipt,1)
 assert.equal(x.longest,60)
 assert.deepEqual(x.flags,['gap'])
})
test('receipt before unloading',()=>assert.ok(reconcile(log(8)).flags.includes('sequence')))
test('multiple receipts differ from a missing receipt',()=>{
 const x=reconcile(log(13))
 assert.equal(x.proof.photo,2)
 assert.deepEqual(x.flags,['multiple'])
})
test('arrival order does not replace event time',()=>{
 const x=one(),a=reconcile(x)
 x.log.reverse()
 assert.deepEqual(reconcile(x),a)
})
test('invalid fields do not enter the replay',()=>{
 const x=one()
 x.log[2].unknown=true
 assert.ok(reconcile(x).flags.includes('invalid'))
})
test('same manifest cannot count twice',()=>{
 assert.throws(()=>summarize([one(),one()]))
 assert.throws(()=>reconcile(one(),0))
})
test('a list is not an event type',()=>{
 const item=one()
 item.log.push({id:'Z9',time:6,type:['update']})
 assert.deepEqual(reconcile(item).flags,['invalid'])
})
test('a standalone manifest needs its own reference',()=>{
 const item=one()
 item.id=' '
 assert.throws(()=>reconcile(item))
})
