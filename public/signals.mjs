import {loadGrid,compare,airUrl,climateUrl,checkSample} from './grid.mjs'
import {nearest} from './model.mjs'
import {sources} from './sources.mjs'
import {point,annual,validate,fitUrl,periods,measures,score,philly,cityHall} from './grid.mjs'

const $=id=>document.getElementById(id)
const labels=['Peak 10 m wind','Hottest day','Wettest day','Longest dry spell','Fire-weather screen','Fine particles']
const details=[
 'Annual maximum of daily peak wind. Gusts and tornadoes unresolved.',
 'Annual high at 2 m. No humidity or indoor heat.',
 'One-day precipitation. River, flash flood and drainage response unknown.',
 'Consecutive days below 1 mm within each year. Soil drought unknown.',
 'Days with high ≥30 °C, peak wind ≥30 km/h, mean humidity ≤30% and rain <1 mm. Illustrative thresholds. Peaks may occur at different hours. No fire odds.',
 'Manual PM₂.₅ input. Smoke source and future AQI unknown.'
]
function dataLink(url,label){
 const a=document.createElement('a')
 a.href=url;a.target='_blank';a.rel='noreferrer';a.textContent=label
 return a
}
export function local(state){
 let grid,fmt,revision=0,cache
 let gauges
 fetch('./gauges.json').then(r=>r.json()).then(data=>{
   gauges=data;drawGauge()
 }).catch(()=>{$('gauge').textContent='Gauge snapshot unavailable.'})
 function drawGauge(){
   if(!gauges)return
   const g=nearest(gauges.stations,state.lat,state.lon)
   $('gauge').textContent='Observed relative sea trend · '
   if(!g){
     $('gauge').append('No NOAA trend in this snapshot within '+fmt.distance(25)+'.')
     return
   }
   const url=sources.gauges[1]+'&station='+g.id
   $('gauge').append(dataLink(url,'NOAA '+g.name+' ('+g.id+')'),' · '+fmt.distance(g.km)+' away · '+
     fmt.rate(g.trend)+' ± '+fmt.rate(g.error)+' reported error · '+g.start+' – '+g.end+
     ' (US dates). Station only. Saved '+gauges.date+'. Never added to projections.')
 }
 const samples=fetch('./samples.json').then(r=>r.json()).catch(()=>({}))
 function unit(i,x,delta=false){
   return [fmt.wind,fmt.temp,fmt.rain,x=>x.toFixed(1)+' days',x=>x.toFixed(1)+' days',x=>x+' µg/m³'][i](x,delta)
 }
 function change(i,x){
   return (x>0?'+':'')+unit(i,x,true)
 }
 function stress(){
   const i=$('stress').selectedIndex,x=+$('stressValue').value
   const pair=i<5&&grid&&compare(...grid.periods,i)
   $('stressValue').setAttribute('aria-valuetext',unit(i,x))
   $('effect').textContent='Test '+unit(i,x)+(pair?' · '+change(i,x-pair.past)+' vs earlier mean':'')+'. '+details[i]
 }
 $('stress').onchange=()=>{
   const [min,max,value]=[[0,350,120],[-40,65,45],[0,800,200],[0,365,90],[0,365,30],[0,1000,150]][$('stress').selectedIndex]
   Object.assign($('stressValue'),{min,max,value});stress()
 }
 $('stressValue').oninput=stress
 function draw(format){
   fmt=format
   drawGauge()
   if(!$('stressValue').max)$('stress').onchange()
   stress()
   if(cache===grid&&$('signals').dataset.unit===fmt.length(1))return
   cache=grid
   $('signals').dataset.unit=fmt.length(1)
   $('signals').replaceChildren()
   for(let i=0;i<5;i++){
     const p=grid&&compare(...grid.periods,i)
     const box=document.createElement('article')
     const title=document.createElement('h3'),value=document.createElement('b'),span=document.createElement('div'),desc=document.createElement('small')
     title.textContent=labels[i];desc.textContent=details[i]
     value.textContent=p?change(i,p.future-p.past):'Unknown'
     if(p)span.textContent=unit(i,p.past)+' → '+unit(i,p.future)+'. '+(p.count===1?
       'Single model · '+p.model:'Two models · changes '+change(i,p.low)+' to '+change(i,p.high)+'.')
     box.append(title,value,span,desc)
     $('signals').append(box)
   }
 }
 function show(data,source){
   grid=data
   const {lat,lon}=state
   $('status').textContent=source+' · '+data.date+' · cell '+data.cell.map(v=>v.toFixed(2)).join(', ')+' · '
   $('status').append(dataLink(climateUrl(lat,lon,2000),'Earlier data'),' / ',dataLink(climateUrl(lat,lon,2040),'Later data'))
   draw(fmt)
 }
 async function reset(){
   const id=++revision
   grid=null
   $('load').disabled=$('air').disabled=false
   $('aq').textContent='Air quality and smoke · future levels unknown.'
   $('status').textContent='Load a grid for this pin.'
   draw(fmt)
   const sample=(await samples)[[state.lat,state.lon]]
   if(sample&&id===revision&&!grid){
     try{show(checkSample(sample),'Saved sample')}
     catch{$('status').textContent='Incomplete sample. Load a fresh grid.'}
   }
 }
 $('load').onclick=async()=>{
   const id=revision
   $('load').disabled=true
   $('status').textContent='Loading two decades…'
   try{
     const data=await loadGrid(state.lat,state.lon)
     if(id===revision)show(data,'Fetched')
   }catch{
     if(id===revision){
       if(grid)show(grid,'Service unavailable · retained data')
       else $('status').textContent='No complete grid. Try a sample or retry later.'
     }
   }finally{if(id===revision)$('load').disabled=false}
 }
 $('air').onclick=async()=>{
   const id=revision,url=airUrl(state.lat,state.lon)
   $('air').disabled=true
   $('aq').textContent='Loading air forecast…'
   try{
     const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(12000)})
     if(!r.ok)throw Error()
     const {current:c,current_units:u,latitude,longitude}=await r.json()
     if(id!==revision)return
     if(![c.us_aqi,c.pm2_5,latitude,longitude].every(Number.isFinite)||u.us_aqi!=='USAQI'||!['μg/m³','µg/m³'].includes(u.pm2_5)||
       !(Math.abs(Date.now()-Date.parse(c.time+'Z'))<7200000))throw Error()
     $('aq').textContent='US AQI '+c.us_aqi+' · PM₂.₅ '+c.pm2_5+' µg/m³ · '+c.time+' UTC · cell '+latitude.toFixed(2)+', '+longitude.toFixed(2)+' · '
     $('aq').append(dataLink(url,'CAMS data'),' · Smoke source and future AQI unknown.')
   }catch{if(id===revision)$('aq').textContent='No recent air forecast available.'}
   finally{if(id===revision)$('air').disabled=false}
 }
 return {draw,reset}
}

function node(type,text){
 const el=document.createElement(type)
 el.textContent=text
 return el
}
function button(text,fn){
 const b=node('button',text)
 b.onclick=fn
 return b
}
const number=x=>String(+x.toFixed(2))
const range=a=>number(Math.min(...a))+'–'+number(Math.max(...a))
const sampleKey=point(philly[1],philly[2])

export function planner(move,find){
 let home,pin,controller,enabled=false,message='',loading=false,autoHome=true
 const year=new Date().getFullYear()
 const windows=periods(year)
 const fields=measures.map(([title,unit,limit],i)=>{
   const box=node('div',''),label=node('label',title+' '+(i===1?'≥':'≤')+' '+unit)
   const input=document.createElement('input')
   Object.assign(input,{type:'number',value:limit,min:i<2?-100:0,max:[70,70,3000,366][i],step:i===3?1:'any',required:true})
   const weight=document.createElement('select')
   weight.setAttribute('aria-label',title+' votes')
   for(const n of [0,1,2,3])weight.add(new Option(n===0?'Skip':n+'×',n))
   weight.value='1'
   label.append(input)
   box.append(label,weight)
   $('fields').append(box)
   input.oninput=weight.onchange=draw
   return {input,weight}
 })
 $('defaults').onclick=()=>{
   fields.forEach(({input,weight},i)=>{input.value=measures[i][2];weight.value='1'})
   draw()
 }
 $('findHome').onclick=find
 $('philly').onclick=()=>move(philly[1],philly[2],philly[0])
 function draw(){
   const limits=fields.map(({input,weight})=>{
     input.disabled=weight.value==='0'
     return input.disabled?0:input.valueAsNumber
   })
   const weights=fields.map(({weight})=>+weight.value)
   const invalid=fields.some(({input})=>!input.validity.valid)||weights[0]&&weights[1]&&limits[0]<limits[1]
   const issue=invalid?'Check each limit. Cold cannot exceed heat.':!weights.some(Boolean)?'Give at least one limit a vote.':''
   const assess=(p,w)=>!issue&&p?.data?score(p.data,w,limits,weights):null
   const reference=$('reference'),controls=$('fitHome'),status=$('fitStatus'),timeline=$('timeline')
   for(const el of [reference,controls,status,timeline])el.replaceChildren()
   const same=home&&home.key===pin?.key
   if(home){
     const ref=assess(home,windows[0])
     const title=(home.key===sampleKey?'City Hall grid':'Home grid')+(ref?' · '+number(ref.value)+'/100':'')
     const clear=()=>{home=null;autoHome=false;draw()}
     reference.append(button(title,()=>move(home.lat,home.lon,'Home pin')),button('Clear home',clear))
     controls.append(node('small',same?'Home grid · this tab only':title+' · recent'),button('Clear home',clear))
   }else reference.append(node('small',autoHome?'First scored search or map pin becomes home in this tab.':'Choose Set as home on a pin.'))
   if(!pin)return
   if(pin.data){
     if($('quick').parentNode!==$('fit'))$('limits').before($('quick'))
   }else if($('quick').parentNode===$('fit'))$('fit').before($('quick'))
   if(!same)controls.append(button(home?'Replace home':'Set as home',()=>{home=pin;draw()}))
   if(enabled)controls.append(button('Stop auto-load',()=>{
     enabled=false
     controller?.abort()
     loading=false
     message=''
     draw()
   }))
   if(!pin.data){
     status.append(node('p',message||'Get a score and a 20-year plan.'))
     if(!loading){
       status.append(node('small','Auto-load sends this and later pins rounded to 0.01° to Open-Meteo in this tab. Requests may be logged and are limited.'),
         button(enabled?'Retry grid':'Allow auto-load',()=>{enabled=true;load()}))
     }
     return
   }
   if(issue){status.textContent=issue;return}
   const {cell,date}=pin.data
   const recent=assess(pin,windows[0])
   const outlook=node('div','')
   outlook.id='outlook'
   const next=node('p','')
   next.id='nextStep'
   status.append(node('strong',number(recent.value)+' / 100'),
     node('span','Higher fits better · '+windows[0].start+'–'+windows[0].end+' baseline'),
     node('h3','Projected fit · planning only'),outlook,next,
     node('small','Example rules. Check local flood, fire and health risks before deciding.'),
     node('small','Baseline range '+range(recent.scores)+' · '+(pin.saved?'City Hall sample':'Open-Meteo')+' · '+date+' · cell '+cell.map(number).join(', ')))
   timeline.append(node('h3','Your planning dates'),node('small','Example rules · check local hazards and costs first. Decades overlap. Ranges show model means of annual extremes.'))
   for(const w of windows){
     const result=assess(pin,w)
     const when=w.offset?'+'+w.offset+' years · '+w.target:'Recent'
     if(!result){
       outlook.append(node('div',when+' · No model coverage'))
       timeline.append(node('p',when+' · Outside common model coverage.'))
       continue
     }
     const {value,active,scores,plan,split,frequent}=result
     const box=node('div','')
     box.className='checkpoint'
     const heading=node('h3',when+' · '+number(value)+'/100')
     if(w.offset)heading.append(node('b',plan))
     box.append(heading,node('small',w.start+'–'+w.end+' · model scores '+range(scores)))
     const base=assess(home,w)
     if(base&&!same)box.append(node('small','Home for this period · '+number(base.value)+'/100'))
     if(split)box.append(node('b','Models suggest different actions.'))
     if(frequent)box.append(node('small','A limit fails in at least half the checks.'))
     const line=({i,byModel,misses})=>{
       const [name,unit]=measures[i]
       return name+' · '+range(byModel.map(m=>m.mean))+' '+unit+' vs '+(i===1?'≥ ':'≤ ')+limits[i]+' '+unit+' · '+misses+'/20 misses'
     }
     const lead=active[0]
     box.append(node('p',line(lead)))
     if(w.offset){
       const row=node('div','')
       row.append(node('span',w.offset+' years · '+w.target),node('span',number(value)+'/100'),node('b',plan))
       outlook.append(row)
       const reason=lead.misses?measures[lead.i][0]+' misses your limit in '+lead.misses+' of 20 model years.':'All checks meet your limits.'
       const step=lead.misses?measures[lead.i][3]:'Review local hazard maps each year.'
       if(w.offset===5)next.append(node('b',w.target+' · '),reason+' '+step+(split?' Models differ on the action.':''))
       box.append(node('p',reason+' '+step))
     }
     const details=node('details','')
     details.append(node('summary','Check the numbers'),node('small','Ranges show means of yearly extremes. Misses count individual years.'))
     for(const metric of active){
       details.append(node('p',line(metric)))
       details.append(node('small',metric.byModel.map((m,j)=>['EC-Earth','MRI'][j]+' met '+m.hits+'/10').join(' · ')))
     }
     box.append(details)
     timeline.append(box)
   }
 }
 async function load(){
   controller?.abort()
   const request=controller=new AbortController()
   loading=true
   message='Reading two climate models…'
   draw()
   const {lat,lon,key}=pin
   try{
     if(year>2049)throw Error('coverage')
     let data,saved=false
     if(key===sampleKey){
       try{data=validate(cityHall,lat,lon,year);saved=true}catch{}
     }
     if(request.signal.aborted)return
     if(!data){
       if(!enabled)throw Error('sample')
       const response=await fetch(fitUrl(lat,lon,year),{cache:'no-store',credentials:'omit',
         signal:AbortSignal.any([request.signal,AbortSignal.timeout(35000)])})
       if(!response.ok)throw Error(String(response.status))
       data=validate(annual(await response.json(),year),lat,lon,year)
     }
     if(request.signal.aborted)return
     Object.assign(pin,{data,saved})
     if(!$('fit').hidden)$('scroll').scrollTop=0
     if(autoHome&&!home&&!pin.alternative)home=pin
     if(home?.key===key)Object.assign(home,{data,saved})
   }catch(e){
     if(request.signal.aborted)return
     message=e.message==='429'?'Grid request limit reached. Retry later.':
       e.message==='coverage'?'Outside model coverage.':
       'No complete grid. Retry online or try Philadelphia City Hall.'
   }finally{
     if(!request.signal.aborted){loading=false;draw()}
   }
 }
 function select(lat,lon,alternative){
   controller?.abort()
   const key=point(lat,lon)
   const previous=key===home?.key?home:key===pin?.key?pin:null
   pin={lat,lon,key,alternative,data:previous?.data,saved:previous?.saved}
   message=''
   loading=false
   if(!pin.data&&(enabled||key===sampleKey))load()
   else draw()
 }
 draw()
 return {select}
}
