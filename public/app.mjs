import {scenario,pathways,coordinates,format} from './model.mjs'
import {render,shade,interactions} from './map.mjs'
import {locations} from './grid.mjs'
import {local} from './signals.mjs'
import {references,observed,link} from './sources.mjs'

const $=id=>document.getElementById(id)
const put=(id,t)=>{$(id).textContent=t}
const state={lat:locations[0][1],lon:locations[0][2],zoom:14}
let year=2100,manual=false,fmt
const signals=local(state)
references()
function update(){
 fmt=format($('units').selectedIndex===1)
 const index=manual?7:+$('path').value
 const surge=+$('surge').value
 const {sea,level,range,warm}=scenario(year,index,+$('manual').value,surge)
 const title=!year?'1995–2014':index<5?pathways[index][0]:['Ice tail','All land ice','Manual'][index-5]
 put('name',title)
 put('ssp',range?pathways[index][1]:index===5?'SSP5-8.5':'')
 $('path').setAttribute('aria-valuetext',pathways[+$('path').value]?.[0]||(+ $('path').value===5?'Ice tail':'All land ice'))
 $('manualBox').hidden=!manual
 $('custom').setAttribute('aria-pressed',manual)
 $('ice').setAttribute('aria-pressed',index===6)
 for(const b of $('years').children)b.setAttribute('aria-pressed',+b.value===year&&index<6)
 put('type',surge?'Combined test line':range?'Global sea rise · median':'Illustrative line')
 put('level','+'+fmt.length(level))
 $('quickPath').value=$('path').value
 $('quickPath').setAttribute('aria-valuetext',$('path').getAttribute('aria-valuetext'))
 put('quickLabel',(year&&index<6?year+' · ':'')+title+' · +'+fmt.length(level)+(surge?' with surge':''))
 put('range',range?'Likely sea rise '+fmt.length(range[1])+' – '+fmt.length(range[2]):'')
 let note=!year?'Reference zero for global sea change.':range?
 'Global change from 1995–2014 · medium confidence.':
 index===5?'2100 · Low confidence. Upper edge of the 17th–83rd percentile envelope for uncertain ice processes. Median '+fmt.length(.88)+', envelope '+fmt.length(.63)+' – '+fmt.length(1.6)+' from 1995–2014.':
 index===6?'Undated · Approximate global equivalent of melting all land ice. No timeline.':
 'Undated · Your own water level above an assumed zero.'
 if(surge)note+=' Base '+fmt.length(sea)+' plus manual surge.'
 put('note',note)
 put('heat','')
 if(warm){
   const a=document.createElement('a')
   a.textContent='Global warming';link(a,'temp')
   $('heat').append(a,' · '+(year===2050?'2041–60':'2081–2100')+' vs 1850–1900',
    document.createElement('br'),'+'+fmt.temp(warm[0],true)+' · very likely '+fmt.temp(warm[1],true)+' – '+fmt.temp(warm[2],true))
 }
 for(const id of ['manual','surge']){
   const value=fmt.length(+$(id).value,1)
   put(id+'Out',value);$(id).setAttribute('aria-valuetext',value)
 }
 const ice=index===6
 put('basis',ice?'USGS · All land ice':manual?'Terrain method · Mapzen':'IPCC AR6 · Table 9.9')
 link($('basis'),ice?'ice':manual?'aws':'sea')
 const [mean,lo,hi]=observed.decade
 const delta=x=>($('units').selectedIndex?(x*1.8).toFixed(2)+' °F':x.toFixed(2)+' °C')
 put('obs','2016–25  +'+delta(mean)+' ('+delta(lo)+' to '+delta(hi)+'). Jan–Sep 2026  ≈ +'+delta(observed.partial)+'.')
 shade(level,fmt)
 signals.draw(fmt)
}
function redraw(){
 render(state.lat,state.lon,state.zoom,$('layer').selectedIndex===1,update)
}
function move(lat,lon,label='Refined pin'){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85||Math.abs(lon)>180){
   put('matches','Outside map coverage. Try another match.');return
 }
 Object.assign(state,{lat,lon})
 put('place',label)
 put('coords',lat.toFixed(5)+', '+lon.toFixed(5))
 put('matches','')
 signals.reset()
 redraw()
}
for(const [name,lat,lon] of locations){
 const b=document.createElement('button')
 b.textContent=name
 b.onclick=()=>{
   state.zoom=14;$('layer').selectedIndex=0
   move(lat,lon,name)
 }
 $('places').append(b)
}
let searchRequest
$('query').oninput=()=>{searchRequest?.abort();put('matches','')}
$('search').onsubmit=async e=>{
 e.preventDefault()
 searchRequest?.abort()
 const q=$('query').value.trim()
 if(!q)return put('matches','Enter a place or coordinates.')
 let pair
 try{pair=coordinates(q)}catch(error){return put('matches',error.message)}
 if(pair)return move(...pair,'Coordinates')
 if(q.length<3)return put('matches','Enter at least three characters.')
 const controller=searchRequest=new AbortController()
 put('matches','Searching…')
 try{
   const response=await fetch('https://photon.komoot.io/api/?limit=6&q='+encodeURIComponent(q),
     {cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])})
   if(!response.ok)throw Error()
   const data=await response.json()
   if(controller.signal.aborted)return
   put('matches','')
   const house=q.match(/^([0-9]+[a-z]?)\s/i)?.[1].toLowerCase()
   const mismatch=f=>house&&String(f.properties.housenumber).toLowerCase()!==house
   for(const f of data.features.sort((a,b)=>Number(!!mismatch(a))-Number(!!mismatch(b)))){
     const p=f.properties,[lon,lat]=f.geometry.coordinates
     const title=[p.name,[p.housenumber,p.street].filter(Boolean).join(' '),p.city,p.state,p.postcode,p.country].filter(Boolean).join(', ')
     if(!title||![lat,lon].every(Number.isFinite))continue
     const b=document.createElement('button')
     b.textContent=(mismatch(f)?'Check number · ':'')+title+' · '+lat.toFixed(4)+', '+lon.toFixed(4)
     b.onclick=()=>{state.zoom=15;$('layer').selectedIndex=0;move(lat,lon,title)}
     $('matches').append(b)
   }
   if(!$('matches').children.length)put('matches','No matches. Try a city or coordinates.')
 }catch{if(!controller.signal.aborted)put('matches','Search unavailable. Use coordinates or a sample.')}
}
$('years').onclick=e=>{
 if(!e.target.matches('button'))return
 year=+e.target.value;manual=false
 if(+$('path').value>4)$('path').value=4
 if(!year)$('surge').value=0
 update()
}
$('path').oninput=()=>{
 manual=false
 if(!year||+$('path').value>=5)year=2100
 update()
}
$('quickPath').oninput=()=>{$('path').value=$('quickPath').value;$('path').oninput()}
$('custom').onclick=()=>{manual=true;year=2100;update()}
$('ice').onclick=()=>{$('path').value=6;$('path').oninput()}
$('tint').onchange=()=>$('water').classList.toggle('clear',!$('tint').checked)
for(const id of ['manual','surge','units'])$(id).oninput=update
interactions(state,move,redraw)
update()
move(state.lat,state.lon,locations[0][0])
