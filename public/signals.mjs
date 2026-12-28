import {loadGrid,compare,airUrl,climateUrl,checkSample} from './grid.mjs'
import {nearest} from './model.mjs'
import {sources} from './sources.mjs'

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
