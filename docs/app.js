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
function draw(plan){
 const pts=plan?plan.order.split('').map(stop):base.stops
 by('roads').replaceChildren()
 by('stops').replaceChildren()
 const stops=[hub,...pts]
 const positions=stops.map(point)
 show('desc',plan?'Base, '+plan.order.split('').map(i=>stop(i).name).join(', ')+', base.':'No hay ruta viable. Se muestran solo los puntos.')
 if(plan){
  positions.push(positions[0])
  for(let i=0;i<positions.length-1;i++){
   const a=positions[i],b=positions[i+1]
   const urgent=!plan.feasible
   const color=urgent?'#ae5818':'#1863be'
   const to=stops[i+1]?.id
   const highlight=to===active
   const verticalFirst=i===0&&to!=='A'||i%2===1
   const via=verticalFirst?`V ${b.y} H ${b.x}`:`H ${b.x} V ${b.y}`
   const d=`M ${a.x} ${a.y} ${via}`
   by('roads').append(drawNode('path',{d,fill:'none',stroke:'white','stroke-linejoin':'round','stroke-width':highlight?12:8}))
   by('roads').append(drawNode('path',{d,fill:'none',stroke:color,'stroke-linejoin':'round','stroke-width':highlight?7:4.2,
      'stroke-dasharray':i===stops.length-1?'7 7':'none'}))
  }
 }
 stops.forEach((s,index)=>{
   const p=point(s)
   const g=drawNode('g',{transform:`translate(${p.x} ${p.y})`})
   const issue=plan&&(plan.late.includes(s.id)||plan.over.includes(s.id))
   const color=issue?'#a8460d':s===hub?'#123546':'#1255a8'
   if(s.id===active)g.append(drawNode('circle',{r:26,fill:'#fff',stroke:color,'stroke-width':2}))
   if(s===hub)g.append(drawNode('rect',{x:-20,y:-20,width:40,height:40,rx:9,fill:color,stroke:'#fff','stroke-width':3}))
   else g.append(drawNode('circle',{r:19,fill:color,stroke:'#fff','stroke-width':3}))
   g.append(drawNode('text',{x:0,y:5,'text-anchor':'middle',fill:'white'},s===hub?'00':s.id))
   if(plan&&s!==hub){
    g.append(drawNode('circle',{cx:16,cy:-15,r:10,fill:'#fff',stroke:color,'stroke-width':1.5}))
    g.append(drawNode('text',{x:16,y:-11,'text-anchor':'middle',fill:color},String(index)))
   }
   by('stops').append(g)
 })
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
  show('inspect',`${s.name} · Llegada ${formatTime(row.arrive)}. Recibe de ${formatTime(s.open)} a ${formatTime(s.close)}. Espera ${row.wait} min. Servicio ${s.service} min. ${row.slack<0?'Retraso':'Margen'} de ${Math.abs(row.slack)} min.`)
 }else show('inspect','Prueba con otros supuestos o mira el recorrido por proximidad para identificar los incumplimientos.')
}
function render(){
 const {best,counts,ties,nearest}=state
 const plan=useNear?nearest:best
 by('best').setAttribute('aria-pressed',String(!useNear))
 by('near').setAttribute('aria-pressed',String(useNear))
 by('alert').hidden=!!best
 if(!best){
  const repairs=recovery(config)
  const choices=repairs.map(r=>r.attribute==='capacity'?`usar una unidad con ${r.value} espacios`:`salir a las ${formatTime(r.value)}`)
  show('alert','Ningún orden cumple todo. '+(choices.length?'Con los demás supuestos iguales, se podría '+choices.join(' o ')+'. Comprueba la disponibilidad antes de cambiar.':'Hace falta replantear el turno, las ventanas o el número de viajes.'))
 }
 show('feasible',!plan?'Sin ruta':plan.feasible?'Cumple':'No cumple')
 by('feasible').classList.toggle('bad',!plan?.feasible)
 show('end',plan?formatTime(plan.end):'—')
 show('drive',plan?plan.road+' min':'—')
 show('peak',plan?plan.peak+' / '+config.capacity:'—')
 show('mapTitle',useNear?'Por cercanía':plan?'Ruta propuesta':'Puntos pendientes')
 const notice=[]
 if(!plan)notice.push('No se genera una hoja de ruta incompleta.')
 else if(plan.feasible)notice.push(`Salida con ${plan.initial} llenos. Vuelta con ${plan.returned} vacíos. Selecciona una letra para inspeccionar su horario.`)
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
  sequence.append(el('span','Base →'))
  plan.rows.forEach((r,i)=>{
   const s=stop(r.id)
   const btn=el('button',r.id)
   btn.dataset.place=r.id
   btn.setAttribute('aria-label',`Parada ${i+1} · ${s.name}`)
   btn.onclick=()=>{active=r.id;selectRow(plan)}
   const tr=el('tr','')
   tr.dataset.place=r.id
   const th=el('th',s.id+' · '+s.name)
   th.scope='row'
   tr.append(th,...[formatTime(r.finish),formatTime(s.close),r.drop,r.take,r.load].map(n=>el('td',n)))
   if(r.slack<0||r.room<0){tr.classList.add('bad');btn.classList.add('problem')}
   sequence.append(btn)
   by('schedule').append(tr)
  })
  sequence.append(el('span','→ Base'))
 }else sequence.append(el('strong','Sin recorrido propuesto'))
 selectRow(plan)
 show('compare',`${counts.ok} de ${counts.all} recorridos cumplen las condiciones`)
 let explain=`El orden por cercanía (${nearest.order}) requiere ${nearest.road} minutos de traslado más ${nearest.waiting} de espera y ${nearest.feasible?'cumple las restricciones':'no cumple las restricciones'}.`
 if(best){
  explain+=` La opción elegida (${best.order}) requiere ${best.road} minutos de traslado y regresa a las ${formatTime(best.end)}.`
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
 show('cause',x.ready?'Los controles de este expediente están completos. Falta revisar la evidencia real.':x.flags.map(f=>flags[f]).join(' · ')+'.')
 show('totals',`Salida prevista de ${manifest.out}. Retorno previsto de ${manifest.back}. ${x.received===null?'Retorno sin registro.':'Recibidos '+x.received+', con daño '+x.damaged+'.'} Acuses registrados · ${x.proof.receipt}. Fotos registradas · ${x.proof.photo}.`)
 by('trace').replaceChildren(...x.events.map(e=>{
   const tr=el('tr','')
   tr.append(el('td',names[e.type]),el('td',formatTime(e.time)),el('td',e.qty??'—'))
   return tr
 }))
 show('footnote',`Mayor intervalo · ${x.longest??'sin calcular'}${x.longest===null?'':' min'}. Límite de prueba · ${period} min. Repeticiones exactas omitidas · ${x.duplicates}.`)
}
function swap(){
 const atProof=location.hash==='#pruebas'
 by('trip').hidden=atProof
 by('proof').hidden=!atProof
 by('switch').href=atProof?'#ruta':'#pruebas'
 show('switch',atProof?'Ver la ruta →':'Ver comprobantes →')
 by('tripLink').setAttribute('aria-current',atProof?'false':'page')
 by('proofLink').setAttribute('aria-current',atProof?'page':'false')
 document.title=atProof?'Rutas con horario · Comprobantes':'Rutas con horario · Reparto'
 if(atProof)proof()
 else compute()
 window.scrollTo(0,0)
}
for(const name of ['delay','capacity','block'])by(name).onchange=compute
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
window.addEventListener('hashchange',swap)
swap()
