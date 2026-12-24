/** A single depot, one vehicle and one trip. All times are integer minutes. */
export const hub=Object.freeze({id:'0',name:'Base',x:0,y:0})
const integer=(n,min,max)=>Number.isSafeInteger(n)&&min<=n&&n<=max
const maxStops=7

export function validate(cfg) {
  if(!cfg||!Array.isArray(cfg.stops)||cfg.stops.length===0||cfg.stops.length>maxStops)
    throw new RangeError('Use between one and seven stops')
  const ids=new Set()
  for(const item of cfg.stops) {
    if(!item||typeof item.id!=='string'||!/^[A-Z]$/.test(item.id)||ids.has(item.id))throw new TypeError('Unique stop IDs')
    ids.add(item.id)
    for(const key of ['x','y'])if(!integer(item[key],0,30))throw new RangeError(key)
    for(const key of ['drop','take'])if(!integer(item[key],0,99))throw new RangeError(key)
    for(const key of ['open','close'])if(!integer(item[key],0,600))throw new RangeError(key)
    if(!integer(item.service,1,120)||item.close<item.open)throw new RangeError('Service window')
  }
  for(const [key,lo,hi] of [['capacity',1,150],['shift',1,600],['delay',0,240],['minutesPerBlock',1,10]])
    if(!integer(cfg[key],lo,hi))throw new RangeError(key)
  return true
}

export function minutes(a,b,speed) {
  return (Math.abs(a.x-b.x)+Math.abs(a.y-b.y))*speed + 2
}

/** Validate first, unload before loading empties, finish service inside the window. */
function walk(cfg,stops) {
  const initial=stops.reduce((n,s)=>n+s.drop,0)
  let load=initial,peak=initial,time=cfg.delay,road=0,waiting=0,previous=hub
  const rows=[],late=[],over=initial>cfg.capacity?[hub.id]:[]
  for(const next of stops){
    const move=minutes(previous,next,cfg.minutesPerBlock)
    const arrive=time+move
    const start=Math.max(arrive,next.open)
    const finish=start+next.service
    const slack=next.close-finish
    const before=load
    load=load-next.drop+next.take
    if(slack<0)late.push(next.id)
    if(load>cfg.capacity)over.push(next.id)
    peak=Math.max(peak,load)
    rows.push({id:next.id,arrive,start,finish,wait:start-arrive,drive:move,
       before,load,slack,room:cfg.capacity-load,drop:next.drop,take:next.take})
    previous=next
    waiting+=start-arrive
    road+=move
    time=finish
  }
  const home=minutes(previous,hub,cfg.minutesPerBlock)
  const end=time+home
  return {
    order:stops.map(s=>s.id).join(''), feasible:!late.length&&!over.length&&end<=cfg.shift,
    initial,returned:load,peak,rows,late,over,extra:Math.max(0,end-cfg.shift),end,
    waiting,home,road:road+home,service:time-cfg.delay-road-waiting
  }
}

export function replay(cfg,order) {
  validate(cfg)
  const by=new Map(cfg.stops.map(s=>[s.id,s]))
  if(typeof order!=='string'||order.length!==by.size||new Set(order).size!==by.size||
    [...order].some(id=>!by.has(id)))throw new TypeError('Every stop exactly once')
  return walk(cfg,[...order].map(id=>by.get(id)))
}

export function nearest(cfg) {
  validate(cfg)
  const route=[],pool=cfg.stops.slice()
  let last=hub
  while(pool.length){
    pool.sort((a,b)=>minutes(last,a,cfg.minutesPerBlock)-minutes(last,b,cfg.minutesPerBlock)||
       (a.id<b.id?-1:1))
    last=pool.shift()
    route.push(last)
  }
  return walk(cfg,route)
}

/** Exhaustive reference, bounded deliberately. No penalty can turn a violation into a plan. */
export function solve(cfg) {
  validate(cfg)
  const counts={all:0,ok:0,load:0,window:0,shift:0}
  let best=null,ties=0
  const visit=(visited,left)=>{
    if(left.length){
      for(let i=0;i<left.length;i++)visit([...visited,left[i]],left.filter((_,j)=>j!==i))
      return
    }
    const plan=walk(cfg,visited)
    counts.all++
    if(plan.over.length)counts.load++
    if(plan.late.length)counts.window++
    if(plan.extra)counts.shift++
    if(!plan.feasible)return
    counts.ok++
    if(!best||plan.road<best.road||plan.road===best.road&&plan.end<best.end){
      best=plan
      ties=1
    }else if(plan.road===best.road&&plan.end===best.end){
      ties++
      if(plan.order<best.order)best=plan
    }
  }
  visit([],cfg.stops.slice())
  return {counts,best,ties,nearest:nearest(cfg)}
}

export function recovery(cfg) {
  validate(cfg)
  const solutions=[]
  if(solve(cfg).best)return solutions
  for(const [attribute,values] of [
    ['delay',Array.from({length:cfg.delay},(_,i)=>cfg.delay-i-1)],
    ['capacity',Array.from({length:Math.min(10,150-cfg.capacity)},(_,i)=>cfg.capacity+i+1)]
  ]){
    for(const value of values){
      const trial=solve({...cfg,[attribute]:value}).best
      if(trial){solutions.push({attribute,value,order:trial.order,end:trial.end});break}
    }
  }
  return solutions
}

export function formatTime(minute){
  if(!integer(minute,0,5399))throw new RangeError('Minute')
  const elapsed=540+minute
  const days=Math.floor(elapsed/1440)
  return String(Math.floor(elapsed/60)%24).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0')+(days?' +'+days:'')
}
