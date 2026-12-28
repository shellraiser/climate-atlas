import {setup} from './places.mjs'
import {hazards} from './hazards.mjs'
import {scenario,pathways,scale,position,coordinates,format,commitments,comparison} from './model.mjs'
import {shade,interactions} from './map.mjs'
import {locations} from './grid.mjs'
import {local,planner} from './signals.mjs'
import {references,observed,link} from './sources.mjs'

const $=id=>document.getElementById(id)
const put=(id,t)=>{$(id).textContent=t}
const state={lat:0,lon:0,active:false}
let year=2100,index=2,fmt,sea=0
const signals=local(state)
const risks=hazards()
const fit=planner(move,()=>{sheet(null);$('query').focus()})
references()
function describe(range){
 if(!year)return ['Baseline','1995–2014','Reference zero for global sea change.','sea']
 if(range)return [pathways[index][0]+' emissions',year+' · Medium confidence','Global mean rise from 1995–2014.','sea']
 if(index==='ice')return ['All land ice','Undated · Approximate','Global equivalent if all land ice melts. No timeline or assigned likelihood.','ice']
 if(index!=='manual'){
   if(sea<2||sea===4.82){
     const tail=sea===1.6
     const [mid,lo,hi]=tail?[.88,.63,1.6]:[1.98,.98,4.82]
     const edge=sea===hi
     return [tail?'Ice tail':edge?'Ice upper edge':'Ice central value',
       (tail?'2100':'2150')+' · Low confidence',
       'SSP5-8.5 · Global rise from 1995–2014 with uncertain ice loss. Central value '+fmt.length(mid)+
       '. 17th–83rd percentile envelope '+fmt.length(lo)+' – '+fmt.length(hi)+
       '. This is not a likely range.'+(edge?' Showing the upper edge.':''),'sea']
   }
   const stop=commitments.find(row=>row.hi===sea)
   if(stop){
     const {peak,lo}=stop
     return ['Peak +'+fmt.temp(peak,true),'2,000 years · Limited evidence',
       'About '+fmt.length(lo)+' – '+fmt.length(sea)+' of global rise from 1995–2014 over 2,000 years after peak warming of +'+
       fmt.temp(peak,true)+' above 1850–1900. Showing the upper edge. Medium agreement, limited evidence. No fixed year or odds.','long']
   }
 }
 const {peak,lo,hi,relation}=comparison(sea)
 const warming=fmt.temp(peak,true).replace('.0 ',' ').replace(' °','°')
 return ['What if',relation+" the IPCC’s 2,000-year range at "+warming,
   'Global sea rise from 1995–2014 over 2,000 years is about '+fmt.length(lo)+' – '+fmt.length(hi)+
   ' for peak warming of +'+warming+' above 1850–1900. '+
   ([1.5,2,5].includes(peak)?'Low confidence. ':'Limited evidence. ')+
   'This range gives no date or odds for your height. Sea level can keep rising.','long']
}
function update(){
 fmt=format($('units').selectedIndex===1)
 risks.units(fmt)
 const surge=+$('surge').value
 const result=scenario(year,index,sea,surge)
 sea=result.sea
 const {level,range,warm}=result
 const [title,horizon,detail,source]=describe(range)
 put('name',title)
 put('ssp',range?pathways[index][1]:year&&source==='sea'?'SSP5-8.5':'')
 const values=scale(year)
 const cursor=position(values,sea)
 const base='+'+fmt.length(sea)+(surge?' sea (surge excluded)':'')
 const label=base+' · '+title+' · '+horizon
 const globeLabel=title+' · '+horizon
 put('worldLabel',globeLabel)
 put('worldLevel','+'+fmt.length(sea))
 put('worldUnits',$('units').selectedIndex?'Use m':'Use ft')
 put('baseline',year?'Baseline':'Restore')
 $('worldIce').setAttribute('aria-pressed',index==='ice')
 for(const id of ['path','quickPath','worldPath']){
   const slider=$(id)
   slider.max=values.length-1
   slider.step=Number.isInteger(cursor)?1:.001
   slider.value=cursor
   slider.setAttribute('aria-valuetext',id==='worldPath'?fmt.length(sea)+' · '+globeLabel:label)
 }
 for(const el of document.querySelectorAll('.testEnd'))el.textContent='Test to '+fmt.length(values.at(-1),1)
 put('quickLabel',label)
 put('pathLabel',base+' · '+horizon)
 $('manualBox').hidden=index!=='manual'
 $('custom').setAttribute('aria-pressed',index==='manual')
 $('ice').setAttribute('aria-pressed',index==='ice')
 for(const b of $('years').children)b.setAttribute('aria-pressed',index===5?+b.value===2100:+b.value===year&&(!year||!!range))
 put('type',surge?'Combined test line':range?'Global sea rise · median':'Illustrative line')
 put('level','+'+fmt.length(level))
 put('range',range?'Likely sea rise '+fmt.length(range[1])+' – '+fmt.length(range[2]):'')
 put('note',detail+(surge?' Base '+fmt.length(sea)+' plus '+fmt.length(surge)+' manual surge.':''))
 put('heat','')
 if(warm){
   const a=document.createElement('a')
   a.textContent='Global warming';link(a,'temp')
   $('heat').append(a,' · '+(year===2050?'2041–60':'2081–2100')+' vs 1850–1900',
    document.createElement('br'),'+'+fmt.temp(warm[0],true)+' · very likely '+fmt.temp(warm[1],true)+' – '+fmt.temp(warm[2],true))
 }
 $('manual').step=Number.isInteger(sea*10) ? .1 : .01
 $('manual').value=sea
 $('less').disabled=sea<=0
 $('more').disabled=sea>=69.9
 for(const id of ['manual','surge']){
   const value=fmt.length(+$(id).value)
   put(id+'Out',value);$(id).setAttribute('aria-valuetext',id==='manual'?value+' · '+horizon:value)
 }
 put('basis',({ice:'USGS · All land ice',sea:'IPCC AR6 · Table 9.9',long:'IPCC AR6 · Table 9.10'})[source])
 link($('basis'),source)
 const [mean,lo,hi]=observed.decade
 const delta=x=>($('units').selectedIndex?(x*1.8).toFixed(2)+' °F':x.toFixed(2)+' °C')
 put('obs','2016–25  +'+delta(mean)+' ('+delta(lo)+' to '+delta(hi)+'). Jan–Sep 2026  ≈ +'+delta(observed.partial)+'.')
 state.sea=sea
 shade(level,fmt,sea)
 signals.draw(fmt)
}
let searchRequest
function dismiss(){
 searchRequest?.abort()
 $('suggest').hidden=true
 put('matches','')
}
let rankScroll=0
function sheet(mode){
 if(!$('ranking').hidden)rankScroll=$('scroll').scrollTop
 dismiss()
 $('sheet').hidden=!mode
 $('ranking').hidden=mode!=='ranking'
 $('moveTools').hidden=mode!=='ranking'
 $('fit').hidden=mode!=='pin'||!state.active
 $('rankingRisks').hidden=mode!=='ranking'
 $('centerRisks').hidden=mode!=='center'
 $('readings').hidden=mode==='ranking'||mode==='center'
 risks.show(['center','pin','ranking'].includes(mode)?mode:null,state)
 $('quick').hidden=mode!=='pin'||!state.active
 $('selection').hidden=!state.active
 $('show').hidden=!state.active||!!mode
 $('scroll').scrollTop=mode==='ranking'?rankScroll:0
 put('place',mode==='center'?'Regional hazards':mode==='ranking'?'Where to move':state.active?state.label:'Sources')
 put('coords',mode!=='center'&&mode!=='ranking'&&state.active?state.lat.toFixed(5)+', '+state.lon.toFixed(5):'')
 if(mode==='sources'){
   $('sources').open=true
   $('evidence').scrollIntoView()
 }
}
function move(lat,lon,label='Map pin',zoom=14,alternative=false){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){
   put('matches','Outside map coverage. Try another match.');return
 }
 Object.assign(state,{lat,lon,label,active:true})
 const comparing=!$('centerRisks').hidden
 $('query').value=''
 sheet('pin')
 fit.select(lat,lon,alternative)
 if(comparing)$('pinRisks').scrollIntoView()
 $('water').focus({preventScroll:true})
 signals.reset()
 fly(lat,lon,Math.abs(lat)>85?2:zoom)
}
let rankings
$('rank').onclick=async()=>{
 sheet('ranking')
 if(rankings)return
 rankings=true
 put('ranking','Loading places…')
 try{
   const response=await fetch('./places.json',{signal:AbortSignal.timeout(10000)})
   if(!response.ok)throw Error()
   const data=await response.json()
   if(data.version!==1)throw Error()
   setup($('ranking'),data,p=>{
     $('layer').selectedIndex=0
     move(p.lat,p.lon,[...new Set([p.name,p.region,p.country].filter(Boolean))].join(', '),14,true)
   },risks,$('country'),$('scope'))
 }catch{
   rankings=false
   put('ranking','Places unavailable. Open Where to move to retry.')
 }
}
$('info').onclick=()=>sheet('sources')
$('backRank').onclick=()=>$('rank').click()
$('risk').onclick=()=>sheet('center')
$('show').onclick=()=>sheet('pin')
$('close').onclick=()=>{sheet(null);$('water').focus({preventScroll:true})}
$('query').onfocus=$('query').onclick=()=>{$('suggest').hidden=false}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search'))dismiss()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
   if(!$('suggest').hidden){dismiss();$('query').blur()}
   else $('close').click()
 }
})
for(const [name,lat,lon] of locations){
 const b=document.createElement('button')
 b.textContent=name
 b.onclick=()=>{
   $('layer').selectedIndex=0
   move(lat,lon,name)
 }
 $('places').append(b)
}
$('query').oninput=()=>{$('suggest').hidden=false;searchRequest?.abort();put('matches','')}
$('search').onsubmit=async e=>{
 e.preventDefault()
 $('suggest').hidden=false
 searchRequest?.abort()
 const q=$('query').value.trim()
 if(!q)return put('matches','Enter a place or coordinates.')
 let pair
 try{pair=coordinates(q)}catch(error){return put('matches',error.message)}
 if(pair){$('layer').selectedIndex=0;return move(...pair,'Coordinates',15)}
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
     b.onclick=()=>{$('layer').selectedIndex=0;move(lat,lon,title,15)}
     $('matches').append(b)
   }
   if(!$('matches').children.length)put('matches','No matches. Try a city or coordinates.')
 }catch{if(!controller.signal.aborted)put('matches','Search unavailable. Use coordinates or a sample.')}
}
let saved
$('years').onclick=e=>{
 if(!e.target.matches('button'))return
 if(year&&!+e.target.value)saved={year,index,sea}
 year=+e.target.value
 if(!pathways[index])index=4
 if(!year)$('surge').value=0
 update()
}
function selectStop(i){
 index=i
 if(!year)year=2100
 update()
}
$('baseline').onclick=()=>{
 if(year)return $('years').firstElementChild.click()
 year=saved.year
 index=saved.index
 sea=saved.sea
 update()
}
$('worldUnits').onclick=()=>{
 $('units').selectedIndex=1-$('units').selectedIndex
 update()
}
$('worldIce').onclick=()=>selectStop('ice')
for(const id of ['path','quickPath','worldPath']){
 const slider=$(id)
 slider.oninput=()=>selectStop(Math.round(+slider.value))
 slider.onkeydown=e=>{
   const up=['ArrowRight','ArrowUp'].includes(e.key)
   if(!up&&!['ArrowLeft','ArrowDown'].includes(e.key))return
   e.preventDefault()
   const values=scale(year)
   const next=up?values.findIndex(v=>v>sea):values.findLastIndex(v=>v<sea)
   if(next>=0)selectStop(next)
 }
}
function tune(value){
 if(!year)year=2100
 index='manual'
 sea=Math.max(0,Math.min(69.9,value))
 update()
}
$('custom').onclick=()=>tune(sea)
$('ice').onclick=()=>selectStop('ice')
$('manual').oninput=e=>tune(Math.round(+e.target.value*10)/10)
$('less').onclick=()=>tune((Math.ceil(sea*10)-1)/10)
$('more').onclick=()=>tune((Math.floor(sea*10)+1)/10)
$('manual').onkeydown=e=>{
 if(!['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key))return
 e.preventDefault()
 $(['ArrowRight','ArrowUp'].includes(e.key)?'more':'less').click()
}
$('tint').onchange=()=>{ $('water').classList.toggle('clear',!$('tint').checked);update() }
for(const id of ['surge','units'])$(id).oninput=update
update()
const fly=interactions(state,move,()=>{
 $('query').value=''
 sheet(null)
},risks.pan)
