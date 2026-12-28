// Average rank of ties, using only the common set for every active metric.
// Doubled zero-based ranks keep integer-weighted totals exact.
export function rankPlaces({hazards,places},weights){
 const active=hazards.filter(h=>weights[h.id]>0)
 if(!active.length)return []
 const rows=places.filter(p=>active.every(h=>Number.isFinite(p.values[h.id])))
   .map(place=>({place,total:0,ranks:{}}))
 for(const {id} of active){
   const sorted=rows.map(r=>r.place.values[id]).sort((a,b)=>a-b)
   const midpoints=new Map()
   for(let i=0;i<sorted.length;){
     let end=i+1
     while(sorted[end]===sorted[i])end++
     midpoints.set(sorted[i],i+end-1)
     i=end
   }
   for(const row of rows){
     const doubled=midpoints.get(row.place.values[id])
     row.ranks[id]=rows.length===1?50:50*doubled/(rows.length-1)
     row.total+=weights[id]*doubled
   }
 }
 rows.sort((a,b)=>a.total-b.total||a.place.id.localeCompare(b.place.id,'en'))
 rows.forEach((r,i)=>{r.rank=i&&r.total===rows[i-1].total?rows[i-1].rank:i+1})
 return rows
}

function node(type,text){
 const el=document.createElement(type)
 if(text!=null)el.textContent=text
 return el
}
const name=p=>[...new Set([p.name,p.region,p.country].filter(Boolean))].join(', ')
export function scoped(data,country){
 return country?{...data,places:data.places.filter(p=>p.country===country)}:data
}
export function setup(root,data,visit,risks,country,scope){
 const {places,hazards}=data
 const counts=new Map()
 for(const p of places)counts.set(p.country,(counts.get(p.country)||0)+1)
 country.replaceChildren(new Option('All countries ('+places.length+')',''))
 for(const key of [...counts.keys()].sort((a,b)=>a.localeCompare(b,'en')))
   country.add(new Option(key+' ('+counts.get(key)+')',key))
 country.value='United States of America'
 country.disabled=false
 country.onchange=draw
 const weights=Object.fromEntries(hazards.map(h=>[h.id,1]))
 const priorities=node('details')
 priorities.append(node('summary','Change hazard priorities'),node('small','Heat gets two of five votes by default. Ignore either heat measure to count it once.'))
 const reset=node('button','Equal weights')
 const selectors=[]
 for(const h of hazards){
   const label=node('label',h.label)
   const select=node('select')
   for(const [i,text] of ['Ignore','Normal','Double','Triple'].entries())
     select.add(new Option(text,String(i)))
   select.value='1'
   select.onchange=()=>{weights[h.id]=+select.value;draw()}
   selectors.push(select)
   label.append(select);priorities.append(label)
 }
 reset.onclick=()=>{
   for(const h of hazards)weights[h.id]=1
   for(const select of selectors)select.value='1'
   draw()
 }
 priorities.append(reset)
 const compare=node('select')
 compare.add(new Option('Choose a place',''))
 for(const p of [...places].sort((a,b)=>name(a).localeCompare(name(b),'en')))
   compare.add(new Option(name(p),p.id))
 const filter=node('input')
 filter.type='search';filter.autocomplete='off';filter.placeholder='Filter places by name'
 filter.setAttribute('aria-label',filter.placeholder)
 const label=node('label','Compare with')
 label.append(compare)
 compare.onchange=draw
 const method=node('details')
 method.append(node('summary','Measures, sources and limits'),node('p',data.scope+' · Accessed '+data.asOf),node('p',data.method),node('p',data.limits),
  node('p','Higher amounts rank worse. Each measure uses a 0–100 percentile scale. Ties share the midpoint. We average those percentiles with your weights. Lower comes first. Equal totals share a rank, ordered by ID. Missing any chosen measure excludes a place. Changing priorities can change the comparison group. Nearby places can share one grid cell, roughly 28 km north to south. Tied places in the same cell cannot be distinguished locally. Small differences can be model noise. The trade-off highlights the highest relative rank with a nonzero estimate.'))
 for(const h of hazards)method.append(node('h3',h.label+' · '+h.unit),node('p',h.period+' · '+h.description))
 for(const {title,url} of data.sources){
   const a=node('a',title)
   if(new URL(url).protocol!=='https:')throw Error('Source link')
   a.href=url;a.target='_blank';a.rel='noreferrer'
   const p=node('p');p.append(a);method.append(p)
 }
 const status=node('p'),results=node('div')
 status.setAttribute('role','status')
 root.replaceChildren(node('strong','Long-term planning only'),node('small','No place is safe from all hazards. Never use this for evacuation.'),
  node('p',hazards[0].period+' · City sample, 100k+ population estimate. Lower exposure ranks first. Separate from home fit.'),
  node('small','Five equal weights to start. Heat counts overlap. Regional hazards and sea rise do not affect ranks.'),
  priorities,label,method,status,filter,results)
 risks.onChange(draw)
 function draw(){
   const group=scoped(data,country.value)
   const rows=rankPlaces(group,weights)
   scope.textContent=(country.value||'All countries')+' · '+group.places.length+' sampled. Name and evidence filters keep these ranks.'
   results.replaceChildren()
   filter.oninput=null
   const active=hazards.filter(h=>weights[h.id]>0)
   status.textContent=!active.length?'Choose at least one hazard.':
    rows.length.toLocaleString('en')+' eligible in '+(country.value||'all countries')+(group.places.length===rows.length?'':' · '+(group.places.length-rows.length)+' missing selected data')
   if(!rows.length)return
   if(rows.length===1)status.append(' · One place, no rank.')
   const base=places.find(p=>p.id===compare.value)
   if(base){
     const match=rows.find(r=>r.place===base)
     status.append(' · Comparison with '+name(base)+(match?(rows.length>1?' at rank '+match.rank:''):country.value&&base.country!==country.value?' (outside country)':' unranked (missing data)'))
   }
   const covered=rows.filter(r=>risks.match(r.place))
   if(covered.length!==rows.length)status.append(' · '+covered.length+' with selected evidence. Others unknown.')
   function list(){
     const query=filter.value.toLowerCase().trim()
     const matches=query?covered.filter(r=>name(r.place).toLowerCase().includes(query)):covered
     let count=0
     results.replaceChildren()
     results.append(node('small',matches.length?matches.length+' matching':'No match. Check country, name and evidence filters.'))
     const more=node('button','Show more')
     function batch(){
       more.remove()
       for(const row of matches.slice(count,count+20))render(row)
       count+=20
       if(matches.length>count)results.append(more)
     }
     more.onclick=batch
     batch()
   }
   filter.oninput=list
   list()
   function render({place,rank,ranks}){
     const item=node('section')
     const button=node('button',(rows.length===1?'':rank+' of '+rows.length+' · ')+name(place))
     button.onclick=()=>visit(place)
     item.append(button)
     if(rows[rank]?.rank===rank)item.append(node('small','Tied · nearby places can share one climate grid cell.'))
     const sorted=[...active].sort((a,b)=>ranks[a.id]-ranks[b.id])
     const metric=h=>h.label+' · '+Number(place.values[h.id].toFixed(2))+' '+h.unit
     const remaining=sorted.findLast(h=>place.values[h.id]>0)
     if(remaining&&remaining!==sorted[0]&&ranks[sorted[0].id]!==ranks[remaining.id]){
       item.append(node('p','Relative strength · '+metric(sorted[0])),
         node('p','Trade-off · '+metric(remaining)))
     }else item.append(node('p','Selected · '+sorted.map(metric).join(' / ')))
     const all=node('details')
     all.append(node('summary',base?'Compare with '+base.name:'All measures'))
     for(const h of hazards){
       const value=p=>Number.isFinite(p.values[h.id])?p.values[h.id]+' '+h.unit:'Unknown'
       all.append(node('p',h.label+(weights[h.id]?'':' (ignored)')+' · '+value(place)+(base?' vs '+value(base):'')))
     }
     const use=node('button','Compare against this place')
     use.onclick=()=>{compare.value=place.id;filter.value='';draw();status.scrollIntoView()}
     all.append(use)
     item.append(all,risks.compare(place,base))
     results.append(item)
   }
 }
 draw()
}
