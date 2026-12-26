import {base} from './base.js'
import {solve,recovery,formatTime,hub} from './route.js'
import {summarize,examples} from './ledger.js'
const by=id=>document.getElementById(id)
const show=(id,value)=>{by(id).textContent=value}
const el=(tag,value,cls='')=>{const n=document.createElement(tag);n.textContent=value;n.className=cls;return n}
const stop=id=>id==='0'?hub:base.stops.find(s=>s.id===id)
const drawNode=(tag,attrs,text='')=>{
 const x=document.createElementNS('http://www.w3.org/2000/svg',tag)
 for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v)
 if(text)x.textContent=text
 return x
}
let useNear=false,active='D',selected='V07',state,config
const point=s=>({x:71+s.x*78,y:363-s.y*64})
function plot(plan,overview){
 const group=by(overview?'pins':'stops')
 const roads=by(overview?'legs':'roads')
 const attr=overview?'data-map-stop':'data-stop'
 const pts=plan?plan.order.split('').map(stop):base.stops
 group.replaceChildren()
 roads.replaceChildren()
 const stops=[hub,...pts]
 const positions=stops.map(point)
 show(overview?'plainDesc':'desc',plan?'Base, '+plan.order.split('').map(i=>stop(i).name).join(', ')+', base.':'No hay ruta viable. Se muestran solo los puntos.')
 if(plan){
  positions.push(positions[0])
  const casing=drawNode('g',{fill:'none',stroke:'#041622','stroke-linejoin':'round','stroke-linecap':'round','stroke-width':13})
  const line=drawNode('g',{fill:'none','stroke-linejoin':'round','stroke-linecap':'round'})
  const arrows=drawNode('g',{})
  const segments=[],activeSegments=[]
  for(let i=0;i<positions.length-1;i++){
   const a=positions[i],b=positions[i+1]
   const to=stops[i+1]?.id
   const highlight=to===active
   const color=plan.feasible?(highlight?'#fcff82':'#63f5c3'):(highlight?'#ffcb88':'#ff855f')
   const verticalFirst=i===0&&to!=='A'||i%2===1
   const corner=verticalFirst?{x:a.x,y:b.y}:{x:b.x,y:a.y}
   const d=`M ${a.x} ${a.y} L ${corner.x} ${corner.y} L ${b.x} ${b.y}`
   casing.append(drawNode('path',{d}))
   const path=drawNode('path',{d,stroke:color,'stroke-width':highlight?8:6,
      'stroke-dasharray':i===stops.length-1?'7 10':'none'})
   ;(highlight?activeSegments:segments).push(path)
   if(i<stops.length-1){
    for(const [start,end] of [[a,corner],[corner,b]]){
     let dx=end.x-start.x,dy=end.y-start.y
     if(Math.abs(dx)+Math.abs(dy)<64)continue
     arrows.append(drawNode('path',{d:'M-4-4 2 0-4 4',stroke:'#062832','stroke-width':2.3,fill:'none','stroke-linejoin':'round',
       transform:`translate(${start.x+dx*.5} ${start.y+dy*.5}) rotate(${Math.atan2(dy,dx)*180/Math.PI})`}))
    }
   }
  }
  line.append(...segments,...activeSegments)
  roads.append(casing,line,arrows)
 }
 stops.forEach((s,index)=>{
   const p=point(s)
   const g=drawNode('g',{transform:`translate(${p.x} ${p.y})`,class:overview?'angled':'flat'})
   const issue=plan&&(plan.late.includes(s.id)||plan.over.includes(s.id))
   const chosen=plan&&s.id===active
   const color=issue?'#ff9268':chosen?'#fbff83':'#f5ffff'
   if(s!==hub&&plan){
     g.setAttribute('tabindex','0')
     g.setAttribute('role','button')
     g.setAttribute(attr,s.id)
     g.setAttribute('aria-pressed',String(active===s.id))
     g.setAttribute('aria-label',s.name+', parada '+index+'. Cierre '+formatTime(s.close))
     const pick=focus=>{
       active=s.id
       selectRow(plan)
       if(focus)group.querySelector('['+attr+'="'+active+'"]').focus({preventScroll:true})
     }
     g.onclick=()=>pick(false)
     g.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();pick(true)}}
   }
   const face=drawNode('g',{class:'face'})
   if(chosen)face.append(drawNode('circle',{r:31,fill:color,'fill-opacity':'.22',stroke:color,'stroke-width':1.2}))
   if(s===hub){
     face.append(drawNode('rect',{x:-20,y:-20,width:40,height:40,rx:12,fill:'#0b1e2b',stroke:'#8affd1','stroke-width':2.7}))
     face.append(drawNode('path',{d:'M-11-5 0-11 11-5V10H6V-2H-6V10h-5ZM-4 0H4V4H-4ZM-4 6H4v4H-4Z',fill:'#8affd1'}))
   }else{
     face.append(drawNode('circle',{r:chosen?23:19,fill:color,stroke:'#091e2b','stroke-width':3}))
     face.append(drawNode('text',{x:0,y:6,class:'place','text-anchor':'middle',fill:'#09202d'},s.id))
     if(plan&&!overview){
       face.append(drawNode('circle',{cx:16,cy:-15,r:10,fill:'#102d38',stroke:color,'stroke-width':1.5}))
       face.append(drawNode('text',{x:16,y:-11,class:'number','text-anchor':'middle',fill:'white'},String(index)))
     }
   }
   g.append(face)
   group.append(g)
 })
}
function draw(plan){
 plot(plan,true)
 plot(plan,false)
 const stopRow=plan?.rows.find(r=>r.id===active)
 by('visit').hidden=!stopRow
 if(stopRow){
  show('sign',active)
  show('stopName',stop(active).name)
  show('arrival','Llegada '+formatTime(stopRow.arrive))
  show('slack',' · '+(stopRow.slack<0?'Retraso ':'Margen ')+Math.abs(stopRow.slack)+' min')
  by('visit').classList.toggle('late',stopRow.slack<0||stopRow.room<0)
 }
}
function selectRow(plan){
 draw(plan)
 const row=plan?.rows.find(r=>r.id===active)
 for(const x of document.querySelectorAll('[data-place]')){
  if(x.tagName==='BUTTON')x.setAttribute('aria-pressed',String(active===x.dataset.place))
  else x.classList.toggle('active',active===x.dataset.place)
 }
 if(row){
  const s=stop(row.id)
  const status=row.slack<0?'Retraso':'Margen'
  const details=by('inspect')
  const n=el('div','',row.slack<0||row.room<0?'stopLine late':'stopLine')
  n.append(el('strong',s.id+' · '+s.name),el('span',status+' de '+Math.abs(row.slack)+' min'))
  const times=el('p',`Llegada ${formatTime(row.arrive)}. Recibe de ${formatTime(s.open)} a ${formatTime(s.close)}. Espera de ${row.wait} min y servicio de ${s.service} min.`)
  const load=el('div','',row.room<0?'load bad':'load')
  const meter=document.createElement('progress')
  meter.max=Math.max(config.capacity,row.load)
  meter.value=row.load
  meter.setAttribute('aria-label','Espacios ocupados al salir de '+s.name)
  load.append(meter,el('span',row.load+' / '+config.capacity+' ocupados'))
  details.replaceChildren(n,times,load)
 }else show('inspect','Revisa el recorrido por cercanía para localizar los retrasos o el exceso de carga.')
}
function render(){
 const {best,counts,ties,nearest}=state
 const plan=useNear?nearest:best
 const margin=plan?config.shift-plan.end:0
 show('eta',plan?formatTime(plan.end):'—')
 show('pilot',plan?'Regreso a la base':'Sin ruta viable')
 by('eta').classList.toggle('late',!plan?.feasible)
 const passed=plan?.feasible
 const late=plan?.late.length||0
 const summary=!plan?'Ningún recorrido cumple este horario.':
    passed?'Seis entregas a tiempo. '+(margin?'Quedan '+margin+' min de turno.':'Justo al cierre.'):
    (late?(late===1?'Una parada fuera de horario.':late+' paradas fuera de horario. '):'')+
    (plan.over.length?' Exceso de carga.':'')+(plan.extra?' Regreso con '+plan.extra+' min de retraso.':'')
 show('verdict',summary.trim().replace(' min','\u00a0min'))
 show('switchCopy',useNear?(best?'Volver a la ruta viable':'Ver restricciones'):'Comparar por cercanía')
 show('viable',counts.ok)
 show('pathLabel',counts.ok===1?'ruta viable':'rutas viables')
 by('best').setAttribute('aria-pressed',String(!useNear))
 by('near').setAttribute('aria-pressed',String(useNear))
 by('alert').hidden=!!best
 if(!best){
  const repairs=recovery(config)
  const choices=repairs.map(r=>r.attribute==='capacity'?`usar una unidad con ${r.value} espacios`:`salir a las ${formatTime(r.value)}`)
  show('alert','Ninguna ruta cumple las condiciones. '+(choices.length?'Con los demás supuestos iguales, se podría '+choices.join(' o ')+'.':'Hace falta replantear el turno, las ventanas o el número de viajes.'))
 }
 show('feasible',!plan?'Sin ruta':plan.feasible?'Cumple':'No cumple')
 by('feasible').classList.toggle('bad',!plan?.feasible)
 show('end',plan?formatTime(plan.end):'—')
 show('drive',plan?plan.road+' min':'—')
 show('peak',plan?plan.peak+' / '+config.capacity:'—')
 show('mapTitle',useNear?'Por cercanía':plan?'Ruta propuesta':'Puntos pendientes')
 const notice=[]
 if(!plan)notice.push('No hay una ruta compatible.')
 else if(plan.feasible)notice.push(`Salida con ${plan.initial} llenos. Vuelta con ${plan.returned} vacíos.`)
 else{
  if(plan.over.length)notice.push(`La carga máxima excede la capacidad por ${plan.peak-config.capacity} ${plan.peak-config.capacity===1?'envase':'envases'}.`)
  if(plan.late.length)notice.push('Fuera de horario en '+plan.late.join(', ')+'.')
  if(plan.extra)notice.push(`El regreso excede el turno por ${plan.extra} min.`)
 }
 show('instructions',notice.join(' '))
 by('tableWrap').hidden=!plan
 const sequence=by('sequence')
 sequence.replaceChildren()
 by('schedule').replaceChildren()
 if(plan){
  sequence.append(el('span','Base'))
  plan.rows.forEach((r,i)=>{
   const s=stop(r.id)
   const btn=el('button',r.id)
   btn.dataset.place=r.id
   btn.setAttribute('aria-label',`Parada ${i+1} · ${s.name}`)
   btn.onclick=()=>{active=r.id;selectRow(plan)}
   const tr=el('tr','')
   tr.dataset.place=r.id
   const th=el('th','')
   const jump=el('button',s.id+' · '+s.name)
   jump.dataset.place=r.id
   jump.onclick=btn.onclick
   th.append(jump)
   th.scope='row'
   tr.append(th,...[formatTime(r.finish),formatTime(s.close),r.drop,r.take,r.load].map((n,j)=>{const c=el('td',n);c.dataset.label=['Termina','Cierra','Entrega','Recoge','Carga'][j];return c}))
   if(r.slack<0||r.room<0){tr.classList.add('bad');btn.classList.add('problem')}
   sequence.append(btn)
   by('schedule').append(tr)
  })
  sequence.append(el('span','Base'))
 }else sequence.append(el('strong','Sin recorrido propuesto'))
 selectRow(plan)
 show('compare',counts.ok===1?'Solo una ruta cumple las condiciones':`${counts.ok} de ${counts.all} recorridos cumplen las condiciones`)
 let explain=`El orden por cercanía (${nearest.order}) requiere ${nearest.road} minutos de traslado más ${nearest.waiting} de espera y ${nearest.feasible?'cumple las restricciones':'no cumple las restricciones'}.`
 if(best){
  explain+=` La mejor ruta viable (${best.order}) requiere ${best.road} minutos de traslado y regresa a las ${formatTime(best.end)}.`
  if(ties>1)explain+=` Hay ${ties} rutas empatadas en ambos criterios.`
 }
 show('baseline',explain)
}
function compute(){
 config={...base,capacity:Number(by('capacity').value),delay:Number(by('delay').value),minutesPerBlock:Number(by('block').value)}
 state=solve(config)
 render()
}
const flags={invalid:'Registro inválido',conflict:'Dos contenidos con el mismo identificador',multiple:'Más de un evento del mismo tipo',movement:'Falta una carga o descarga válida',
 quantity:'Las cantidades no coinciden',receipt:'Falta el acuse',photo:'Falta la foto',sequence:'El orden de los eventos requiere revisión',
 return:'Falta el registro de devolución',balance:'Los envases de regreso no cuadran',damage:'Se indicó daño',gap:'Intervalo sin actualización'}
const names={load:'Carga',unload:'Entrega',receipt:'Acuse',photo:'Foto',update:'Actualización',return:'Retorno'}
function proof(){
 const all=examples()
 const period=Number(by('period').value)
 const a=summarize(all,period)
 for(const k of ['ready','gaps'])show(k,a[k])
 show('hold',a.onHold)
 show('dups',a.duplicates)
 const old=by('options').scrollTop
 const options=a.rows.map(r=>{
  const btn=el('button',r.id,r.ready?'':'hold')
  btn.setAttribute('aria-pressed',String(r.id===selected))
  btn.append(el('small',r.ready?'Completo':flags[r.flags[0]]))
  btn.onclick=()=>{selected=r.id;proofDetail(a,all,period);for(const [i,b] of options.entries())b.setAttribute('aria-pressed',String(a.rows[i].id===selected))}
  return btn
 })
 by('options').replaceChildren(...options)
 by('options').scrollTop=old
 proofDetail(a,all,period)
}
function proofDetail(a,all,period){
 const x=a.rows.find(r=>r.id===selected), manifest=all.find(t=>t.id===selected)
 show('folio','Viaje '+x.id)
 show('done',x.ready?'Completo':'Por revisar')
 by('done').classList.toggle('bad',!x.ready)
 show('cause',x.ready?'Los registros coinciden. Falta el visto bueno de quien recibió la entrega.':x.flags.map(f=>flags[f]).join(' · ')+'.')
 show('totals',`Salida prevista de ${manifest.out}. Retorno previsto de ${manifest.back}. ${x.received===null?'Retorno sin registro.':'Recibidos '+x.received+', con daño '+x.damaged+'.'} Acuses registrados · ${x.proof.receipt}. Fotos registradas · ${x.proof.photo}.`)
 by('trace').replaceChildren(...x.events.map(e=>{
   const tr=el('tr','')
   tr.append(el('td',names[e.type]),el('td',formatTime(e.time)),el('td',e.qty??'—'))
   return tr
 }))
 show('footnote',`Mayor intervalo · ${x.longest??'sin calcular'}${x.longest===null?'':' min'}. Intervalo máximo · ${period} min. Repeticiones exactas omitidas · ${x.duplicates}.`)
}
function swap(){
 const atProof=location.hash==='#pruebas'
 by('trip').hidden=atProof
 by('proof').hidden=!atProof
 by('switch').href=atProof?'#ruta':'#pruebas'
 show('switch',atProof?'Ver la ruta':'Ver comprobantes')
 by('tripLink').setAttribute('aria-current',atProof?'false':'page')
 by('proofLink').setAttribute('aria-current',atProof?'page':'false')
 document.title=atProof?'Rutas con horario · Comprobantes':'Rutas con horario · Reparto'
 by('settingsLink').hidden=atProof
 if(atProof)proof()
 else compute()
 if(location.hash==='#turno'&&!atProof){by('turno').focus({preventScroll:true});by('turno').scrollIntoView()}
 else window.scrollTo(0,0)
}
for(const name of ['delay','capacity','block'])by(name).onchange=compute
by('switchRoute').onclick=()=>{
  useNear=!useNear
  render()
  if(!useNear&&!state.best){by('turno').focus({preventScroll:true});by('turno').scrollIntoView()}
}
by('settingsLink').onclick=e=>{
  e.preventDefault()
  by('turno').focus({preventScroll:true})
  by('turno').scrollIntoView()
}
by('best').onclick=()=>{useNear=false;render()}
by('near').onclick=()=>{useNear=true;render()}
by('reset').onclick=()=>{
 by('delay').value='0'
 by('capacity').value='26'
 by('block').value='4'
 useNear=false
 active='D'
 compute()
}
by('period').onchange=proof
by('skip').onclick=()=>by('work').focus()
window.addEventListener('hashchange',swap)
swap()
