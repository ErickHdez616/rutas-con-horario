// An evidence register, independent of the route forecast.
// No photos, names, addresses, signatures or real delivery numbers are processed.
const allowed={
 load:['qty'],update:[],unload:['qty'],receipt:[],photo:[],return:['qty','damaged']
}
function shape(event){
 if(!event||typeof event.id!=='string'||!/^[A-Z0-9-]{2,25}$/.test(event.id)||
  typeof event.type!=='string'||!Object.hasOwn(allowed,event.type)||!Number.isInteger(event.time)||event.time<0||event.time>600)return false
 const fields=allowed[event.type]
 return Object.keys(event).every(k=>['id','type','time',...fields].includes(k))&&
  fields.every(k=>Number.isInteger(event[k])&&event[k]>=0&&event[k]<=999)
}
function content(event){
 return [event.type,event.time,event.qty??'',event.damaged??''].join('|')
}
export function reconcile(item,period=30){
 if(!item||typeof item.id!=='string'||!item.id.trim()||!Array.isArray(item.log)||!Number.isInteger(item.out)||!Number.isInteger(item.back)||
  item.out<1||item.back<0||item.out>999||item.back>999||!Number.isInteger(period)||period<=0)throw new TypeError('Invalid manifest')
 const flags=new Set(), byId=new Map(), conflicts=new Set()
 let duplicates=0
 for(const event of item.log){
  if(!shape(event)){flags.add('invalid');continue}
  if(byId.has(event.id)){
   if(content(event)!==content(byId.get(event.id))){flags.add('conflict');conflicts.add(event.id)}
   else duplicates++
  }else byId.set(event.id,event)
 }
 for(const id of conflicts)byId.delete(id)
 const events=[...byId.values()].sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id))
 const only=type=>{
  const group=events.filter(e=>e.type===type)
  if(group.length>1){flags.add('multiple');return null}
  return group[0]??null
 }
 const start=only('load'),end=only('unload'),receipt=only('receipt'),photo=only('photo'),back=only('return')
 if(!start||!end)flags.add('movement')
 if(start&&start.qty!==item.out||end&&end.qty!==item.out)flags.add('quantity')
 if(!events.some(e=>e.type==='receipt'))flags.add('receipt')
 if(!events.some(e=>e.type==='photo'))flags.add('photo')
 if(start&&end&&start.time>end.time)flags.add('sequence')
 if(end&&[receipt,photo,back].some(e=>e&&e.time<end.time))flags.add('sequence')
 if(item.back&&!back)flags.add('return')
 if(back&&back.qty!==item.back)flags.add('balance')
 if(back?.damaged)flags.add('damage')
 if(back&&back.damaged>back.qty)flags.add('invalid')
 const updates=events.filter(e=>e.type==='update')
 if(start&&end&&updates.some(e=>e.time<start.time||e.time>end.time))flags.add('sequence')
 let longest=null
 if(start&&end&&!flags.has('sequence')){
  const times=[start.time,...updates.map(x=>x.time),end.time]
  longest=0
  for(let i=1;i<times.length;i++)longest=Math.max(longest,times[i]-times[i-1])
  if(longest>period)flags.add('gap')
 }
 const blocked=[...flags]
 return {id:item.id,ready:flags.size===0,flags:blocked,duplicates,longest,
   missing:back?item.back-back.qty:item.back?null:0,received:back?.qty??null,
   damaged:back?.damaged??null,proof:{receipt:events.filter(e=>e.type==='receipt').length,photo:events.filter(e=>e.type==='photo').length},events}
}

export function summarize(items,period=30){
 const ids=new Set()
 for(const item of items){
  if(typeof item.id!=='string'||!item.id||ids.has(item.id))throw new TypeError('Unique manifest IDs')
  ids.add(item.id)
 }
 const rows=items.map(i=>reconcile(i,period))
 const ready=rows.filter(row=>row.ready).length
 return {manifests:items.length,ready,onHold:items.length-ready,
  duplicates:rows.reduce((n,r)=>n+r.duplicates,0),gaps:rows.filter(r=>r.flags.includes('gap')).length,rows}
}

export function examples(){
 const batch=Array.from({length:16},(_,i)=>{
   const id='V'+String(i+1).padStart(2,'0')
   const out=4+i%5,back=i%4+1
   const times=[0,30,60,70,72,74,112]
   const log=['load','update','update','unload','receipt','photo','return'].map((type,k)=>{
    const event={id:id+'-'+k,type,time:times[k]}
    if(type==='load'||type==='unload')event.qty=out
    if(type==='return'){event.qty=back;event.damaged=0}
    return event
   })
   return {id,out,back,log}
 })
 const log=n=>batch[n-1].log
 log(2).push({...log(2)[4]})
 log(3).splice(5,1)
 log(4).splice(4,1)
 log(5)[6].qty--
 log(6)[6].damaged=1
 log(7).splice(1,1)
 log(8)[4].time=69
 log(9).reverse()
 log(10).push({...log(10)[3],qty:2})
 log(11)[3].qty--
 log(12).pop()
 log(13).push({...log(13)[5],id:'V13-ALT'})
 log(14)[1].time=31
 log(15)[0].qty++
 log(16).push({...log(16)[6]})
 return batch
}
