const sources=[
 ['IPCC AR6 WGI §9.2.3 · Outlook and uncertainty','https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-9/'],
 ['Met Office · How the AMOC carries heat','https://weather.metoffice.gov.uk/learn-about/weather/oceans/amoc'],
 ['Woods Hole · Why the Gulf Stream keeps flowing','https://www.whoi.edu/ocean-learning-hub/ocean-topics/climate-weather/abrupt-climate-change/common-misconceptions-about-abrupt-climate-change/'],
 ['IPCC WGI · Box TS.3 and regional changes TS.4.3.2','https://www.ipcc.ch/report/ar6/wg1/chapter/technical-summary/'],
 ['IPCC · Regional hazards, chapter 12','https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-12/'],
 ['IPCC · Weaker circulation, ocean report §6','https://www.ipcc.ch/srocc/chapter/chapter-6/'],
 ['Alastrué de Asenjo et al. · Weakening only, 2026','https://www.nature.com/articles/s41586-026-11361-2'],
 ['van Westen & Baatsen · Temperature experiments','https://doi.org/10.1029/2025GL114611'],
 ['van Westen · Seasonal grids, grouped here into 5° boxes','https://doi.org/10.5281/zenodo.15490235'],
 ['Ben-Yami et al. · Four monsoon experiments','https://doi.org/10.1029/2023ef003959'],
 ['South Asian monsoon · Regional exceptions, 2026','https://doi.org/10.1175/JCLI-D-25-0552.1'],
 ['European rainfall · CESM','https://doi.org/10.5194/hess-29-6607-2025'],
 ['Ocean redistribution · 2026, Fig. 6','https://doi.org/10.5194/os-22-1353-2026'],
 ['NASA · GRACE and GRACE-FO ice mass','https://science.nasa.gov/svs/grace-and-grace-fo-polar-ice-mass-loss/'],
 ['NOAA NCEI · IBTrACS v4.01, main tracks 1981–2020','https://doi.org/10.25921/82ty-9e16'],
 ['Wu et al. · Glo-CDHEs, CRU subset','https://doi.org/10.5281/zenodo.17465141'],
 ['Hot and dry month definition · SPI1 and STI1','https://doi.org/10.1002/joc.70559'],
 ['Iturbide et al. · IPCC Atlas regions and monsoons','https://doi.org/10.1038/s41597-022-01739-y'],
 ['IPCC WGI Atlas · Polygon data','https://github.com/IPCC-WG1/Atlas/tree/main/reference-regions'],
 ['CC BY 4.0 · Atlas, seasonal and hot/dry data','https://creativecommons.org/licenses/by/4.0/']
]

import {checkData,lookup,effects,included} from './risks.mjs'

const $=id=>document.getElementById(id)
function node(tag,text){
 const n=document.createElement(tag)
 if(text!=null)n.textContent=text
 return n
}
const modes={base:'Atlas baseline',weak:'AMOC weakening',off:'What if it collapses?'}
const fields={hot:'Heat and drought',storms:'Major tropical storms',fire:'Wildfire weather',
 flood:'Flooding',ice:'Land ice loss',temperature:'Temperature',rain:'Rain and monsoons',coast:'Coastal sea level',
 seasons:'Seasonal air temperature'}
const notes={
 base:'Sea and weather models can already include weakening. No extra change applied.',
 weak:'Less ocean heat reaches Europe, so it may warm less than it otherwise would. Greenhouse gases still trap heat, so Europe can still warm. Weakening is very likely this century.',
 off:'Hypothetical collapse · parts of Europe could cool. Winds still drive the Gulf Stream. This is a what-if, with no predicted date.'
}
export function hazards(){
 let data,failed=false,mode='base',filter='',center,pin,active,format,refresh
 const root=$('riskPanel'),select=$('amoc'),limit=$('riskFilter'),body=$('riskBody')
 const cache=new Map()
 function site(p){
   if(!data||!p)return null
   if(!p.id)return lookup(data,p)
   if(!cache.has(p.id))cache.set(p.id,lookup(data,p))
   return cache.get(p.id)
 }
 for(const [value,title] of Object.entries(modes))select.add(new Option(title,value))
 for(const [label,url] of sources){
   const link=node('a',label)
   link.href=url;link.target='_blank';link.rel='noreferrer'
   $('riskLinks').append(link)
 }
 function keys(){
   const common=['hot','storms','fire','flood','ice']
   return mode==='base'?common:[mode==='off'?'seasons':'temperature','rain','coast',...common]
 }
 function change(event){
   mode=select.value
   const inset=$('atlantic')
   inset.hidden=$('flowLimits').hidden=mode==='base'
   inset.classList.toggle('collapse',mode==='off')
   $('flowMode').textContent=mode==='weak'?'Weaker flow':'Collapse?'
   $('heatFlow').textContent=mode==='weak'?'Less heat moves north':'Much less heat moves north'
   $('flowDesc').textContent='Warm surface water flows north and cold deep water returns south. '+
     (mode==='weak'?'Thinner paths show weaker circulation.':'Broken paths show a hypothetical collapse of overturning.')
   $('riskNote').textContent=notes[mode]
   limit.replaceChildren(new Option('All places',''))
   for(const key of keys())limit.add(new Option(fields[key],key))
   limit.value=filter=''
   draw();refresh?.()
   if(event&&!inset.hidden){
     // Keep the control in view too, even deep in the pin sheet.
     const scroll=$('scroll')
     const top=scroll.getBoundingClientRect().top
     const control=select.getBoundingClientRect().top
     const bottom=inset.getBoundingClientRect().bottom
     if(bottom>top+scroll.clientHeight||control<top+6)scroll.scrollTop+=control-top-6
   }
 }
 select.onchange=change
 limit.onchange=()=>{filter=limit.value;draw();refresh?.()}
 $('riskReset').onclick=()=>{select.value='base';change();select.focus({preventScroll:true})}
 function season(pair){
   if(!pair)return 'Unknown'
   const delta=pair[1]-pair[0]
   return format.temp(pair[0])+' → '+format.temp(pair[1])+' ('+(delta>0?'+':'')+format.temp(delta,true)+')'
 }
 function values(s){
   if(!s)return {}
   return {...effects(s,mode),
     hot:Number.isFinite(s.hot)?s.hot+' hot and dry month'+(s.hot===1?'':'s')+' out of 480':null,
     storms:s.storms?s.storms+' distinct track'+(s.storms===1?'':'s')+' in this box':'Unknown · no qualifying track here',
     seasons:'Dec–Feb '+season(s.djf)+'\nJun–Aug '+season(s.jja)}
 }
 function draw(){
   $('riskReset').disabled=mode==='base'&&!filter
   body.replaceChildren()
   if(!data){
     body.append(node('p',failed?'Regional data unavailable. All extra measures are unknown.':'Loading regional evidence…'))
     return
   }
   if(active==='ranking'){
     body.append(node('small','Open regional hazards in a row. Filters keep the original ranks. Missing evidence never means low risk.'))
     return
   }
   if(!active)return
   const s=site(active==='pin'?pin:center)
   if(!s){body.append(node('p','Unknown · no matching cell.'));return}
   const heading=node('div',(active==='pin'?'Pin':'Map center')+' · '+(s.label||'Region unknown'))
   heading.className='eyebrow'
   body.append(heading,node('small','5° box · '+s.south+'° to '+(s.south+5)+'° latitude, '+s.west+'° to '+(s.west+5)+'° longitude'))
   const lines=values(s)
   const info={
     seasons:'Recovery → collapse · CESM model years 2400–2499. RCP4.5 held at 2100 forcing. Different freshwater inputs. Includes ocean and land.',
     hot:'1981–2020 · CRU 0.5° land grid. Monthly extremes relative to local climate. Daily heat and water supply unknown.',
     storms:'1981–2020 · NOAA category 3–5 centers. Impacts can extend outside the box.',
     temperature:'Nature 2026 · European land mean about 0.23 °C cooler per additional 10% weakening in one model. No local scaling.',
     rain:mode==='weak'?'IPCC ocean report · weaker circulation this century.':
       lines.rain?.includes('monsoon')?'Annual rainfall in study regions. Four models over 80 years vs preindustrial controls. Local changes can differ.':'European model runs · collapsed vs active circulation.',
     coast:mode==='weak'?'IPCC ocean report · this century. Shore only.':'Ocean Science 2026 · equilibrium experiments. No local height or date.',
     ice:'NASA · 2002–2025. One Gt is a billion tonnes. Whole sheet, already reflected in observed sea rise.',
     fire:s.code==='WNA'?'Historical US forest study. No ignition prediction.':'IPCC · warming around 2 °C above 1850–1900. Fire also needs fuel and ignition.',
     flood:'IPCC · regional changes with warming around 2 °C above 1850–1900. Local drainage and depths unknown.'
   }
   for(const key of keys()){
     const card=node('article')
     card.append(node('h3',fields[key]),node('p',lines[key]||'Unknown · no regional result here'))
     if(lines[key])card.append(node('small',info[key]))
     body.append(card)
   }
 }
 async function load(){
   try{
     const r=await fetch('./risks.bin',{signal:AbortSignal.timeout(20000)})
     if(!r.ok)throw Error()
     data=checkData(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json())
   }catch{failed=true}
   limit.disabled=!data
   draw();refresh?.()
 }
 change()
 load()
 return {
   show(target,state){
     active=target;pin=state
     $('riskMark').hidden=target!=='center'
     root.hidden=!target
     if(!target)return
     $(target+'Risks').append(root)
     $('riskLimit').hidden=target!=='ranking'
     draw()
   },
   units(fmt){
     if(format?.temp(0)===fmt.temp(0))return
     format=fmt;draw();refresh?.()
   },
   pan(lat,lon,offset){
     center={lat,lon}
     $('riskMark').style.marginTop=offset+'px'
     if(active==='center')draw()
   },
   onChange(fn){refresh=fn},
   match(p){return included(site(p),mode,filter)},
   compare(p,base){
     const out=node('details'),s=site(p)
     out.className='regional'
     out.append(node('summary',modes[mode]+' · regional hazards'))
     if(!s){out.append(node('p','Unknown · regional data unavailable'));return out}
     const cells=base?[s,site(base)]:[s],lines=cells.map(values)
     function row(items){
       const box=node('div')
       box.className='pairs'
       for(const text of items)box.append(node('span',text||'Unknown'))
       out.append(box)
     }
     row(base?[p.name,base.name]:[p.name])
     row(cells.map(c=>c?.label))
     if(mode==='off')out.append(node('small','Recovery → collapse · CESM, model years 2400–2499. RCP4.5 fixed after 2100.'))
     for(const k of keys()){
       out.append(node('h3',fields[k]))
       row(lines.map(v=>v[k]))
     }
     out.append(node('small','Hot/dry months and tracks · 1981–2020. Ice · 2002–2025. See hazard sources above for study periods and regions.'))
     return out
   }
 }
}
