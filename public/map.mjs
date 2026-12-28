import {project,invert,flood,height} from './model.mjs'

const $=id=>document.getElementById(id)
const wrapIndex=(x,z)=>(x+2**z)%2**z
import {projection,earth,loadEarth,wrap,clamp,loadCoasts,coastPixels,coastGrid,centerDistance} from './globe.mjs'
let ocean,request
const tiles=new Map()
async function tile(url,signal){
 if(tiles.has(url)) return tiles.get(url)
 const response=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])})
 if(!response.ok) throw Error('Missing tile')
 const image=await createImageBitmap(await response.blob())
 if(image.width!==256||image.height!==256) throw Error('Bad dimensions')
 if(tiles.size>=180) tiles.delete(tiles.keys().next().value)
 tiles.set(url,image)
 return image
}
async function oceanBand(index){
 ocean??=fetch('./ocean.bin',{signal:AbortSignal.timeout(10000)}).then(r=>r.arrayBuffer())
 const buffer=await ocean
 const sizes=new Uint32Array(buffer,0,18)
 const offset=72+sizes.slice(0,index).reduce((a,b)=>a+b,0)
 const data=new Blob([buffer.slice(offset,offset+sizes[index])])
 const raw=await new Response(data.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 if(raw.byteLength!==6480000) throw Error('Bad ocean mask')
 return new Uint8Array(raw)
}
async function seedsFor(x,y,z,w,h){
 const seeds=new Uint8Array(w*h)
 const columns=Array.from({length:w},(_,i)=>Math.floor((invert(x+i+.5,y,z)[1]+180)*120))
 let last,band
 for(let j=0;j<h;j++){
   const row=Math.floor((90-invert(x,y+j+.5,z)[0])*120)
   const index=Math.floor(row/1200)
   if(index!==last){band=await oceanBand(index);last=index}
   const base=(row%1200)*5400
   for(let i=0;i<w;i++) seeds[j*w+i]=(band[base+(columns[i]>>3)]>>(7-columns[i]%8))&1
 }
 return seeds
}
function grid(lat,lon,z,zoom,margin){
 const scale=2**(zoom-z),[cx,cy]=project(lat,lon,z)
 const width=$('base').width,height=$('base').height
 const dx=Math.max(width/2/scale,margin),dy=Math.max(height/2/scale,margin)
 const x=Math.floor((cx-dx)/256),y=Math.floor((cy-dy)/256)
 const w=(Math.ceil((cx+dx)/256)-x)*256,h=(Math.ceil((cy+dy)/256)-y)*256

 const cells=[]
 for(let j=0;j<h;j+=256)for(let i=0;i<w;i+=256)
   if(y+j/256>=0&&y+j/256<2**z)cells.push({i,j,col:wrapIndex(x+i/256,z),row:y+j/256})
 if(!margin)return {x:x*256,y:y*256,cells}
 return {x:x*256,y:y*256,w,h,cells,z}
}

function imagery(view,us,signal){
 const {lat,lon,z:zoom}=view
 const z=Math.min(Math.floor(zoom),us?16:13)
 const g=grid(lat,lon,z,zoom,0)
 const ctx=$('base').getContext('2d')
 const scale=2**(zoom-z),[x,y]=project(lat,lon,z)
 const left=view.w/2+(g.x-x)*scale,top=view.h/2+(g.y-y)*scale
 const tasks=[]
 const aerial='https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/'
 const satellite='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/'
 for(const {i,j,row,col} of g.cells){
   const path=z+'/'+row+'/'+col
   const url=us?aerial+path:satellite+path+'.jpg'
   const draw=(image,depth=0)=>{
     const l=Math.round(left+i*scale),t=Math.round(top+j*scale)
     const n=2**depth,tileWidth=256/n
     ctx.drawImage(image,col%n*tileWidth,row%n*tileWidth,tileWidth,tileWidth,l,t,Math.round(left+(i+256)*scale)-l,Math.round(top+(j+256)*scale)-t)
   }
   if(tiles.has(url))draw(tiles.get(url))
   else{
     for(let d=1;d<=Math.min(4,z-6);d++){
       const parent=(z-d)+'/'+(row>>d)+'/'+(col>>d)
       const preview=tiles.get(us?aerial+parent:satellite+parent+'.jpg')
       if(preview){draw(preview,d);break}
     }
     if(signal)tasks.push(async()=>{
       const image=await tile(url,signal)
       if(!signal.aborted)draw(image)
     })
   }
 }
 if(!signal)return
 const msg=$('imagery')
 msg.textContent=tasks.length?'Loading image…':''
 let missing=false
 async function worker(){
   while(tasks.length&&!signal.aborted){
     try{await tasks.shift()()}catch{missing=true}
   }
 }
 Promise.all(Array.from({length:6},worker)).then(()=>{
   if(!signal.aborted&&missing)$('nasa').hidden=false
   if(!signal.aborted)msg.textContent=missing?'Image gaps · coarse backdrop. Switch layer or retry.':''
 })
}
async function elevations(g,signal){
 const {z,w,h}=g,canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 g.ctx=canvas.getContext('2d',{willReadFrequently:true})
 let mask=true,missing=0
 const seedTask=seedsFor(g.x,g.y,z,g.w,g.h).catch(()=>{
   mask=false;ocean=null
   return new Uint8Array(g.w*g.h)
 })
 await Promise.all(g.cells.map(async({i,j,col,row})=>{
   const path=z+'/'+col+'/'+row
   try{
    const image=await tile('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+path+'.png',signal)
    g.ctx.drawImage(image,i,j)
   }catch{missing++}
 }))
 const seeds=await seedTask
 if(signal.aborted)return
 const image=g.ctx.getImageData(0,0,g.w,g.h),rgba=image.data
 const heights=new Float32Array(g.w*g.h)
 for(let i=0,j=0;i<heights.length;i++,j+=4)
   heights[i]=height(rgba[j],rgba[j+1],rgba[j+2],rgba[j+3])
 return {...g,heights,seeds,image,mask,missing}
}

let level,sea,fmt,refresh
export function shade(line,units,global){
 level=line;fmt=units;sea=global
 refresh?.()
}

function colorTerrain(g){
  if(g.sea===sea)return
  g.sea=sea
  const {heights,seeds,w,ctx,image}=g
  const kind=g.kind=flood(heights,seeds,w,sea)
  const bytes=image.data
  for(let i=0,j=0;i<kind.length;i++,j+=4){
    const k=kind[i]
    bytes[j]=k===1?0:k===2?255:190
    bytes[j+1]=k===1?184:k===2?165:185
    bytes[j+2]=k===1?255:k===2?44:200
    bytes[j+3]=k===0?0:k===3?(i%2===0?120:60):155
  }
  ctx.putImageData(image,0,0)
}

function pinReading(g,state){
  const {z,x,y,w,heights,seeds,mask,missing}=g
  const [px,py]=project(state.lat,state.lon,z)
  const pin=wrapIndex(Math.floor(px)-x,z+8)+(Math.floor(py)-y)*w
  const kind=sea===level?g.kind:flood(heights,seeds,w,level)
  const metres=156543.03*Math.cos(state.lat*Math.PI/180)/2**z
  const k=kind[pin],h=heights[pin]
  $('ground').textContent=k===3?'Unknown':fmt.length(h,1)
  $('depth').textContent=k===3?'Unknown':fmt.length(level-h,1)
  $('finding').textContent=[
   'Above this test level. Flooding is still possible.',
   'Low path to mapped ocean. This may already be water.',
   'Low terrain. No ocean path found in this window.',
   'No usable ground height at this pin.'
  ][k]
  $('grid').textContent='Grid ≈ '+fmt.length(metres,0)+(missing?' · gaps':'')+(!mask?' · ocean mask missing':'')
}

export function interactions(state,move,reset,panRisks){
 const canvas=$('water'),base=$('base')
 const ctx=base.getContext('2d')
 const view={lat:19,lon:-35,z:0,w:0,h:0}
 const overlay=canvas.getContext('2d')
 let coasts,pixels,image,coastFailed=false,terrain,loading,wanted,failedTerrain=false
 function key(label,kind){
   const el=$('coastKey')
   el.className=$('tint').checked?kind:''
   if(el.className==='terrain')el.innerHTML='<b>Ocean</b> · <b>Low</b> · <b>Gaps</b> · '+label
   else el.textContent=$('tint').checked?label:'Shading off'
 }
 function coarse(proj){
   const {w,h,z}=view
   if(!coasts)return key(coastFailed?'Coast grid missing':'Loading coasts…','')
   pixels??=z<=3?coastPixels(coasts.points,view,proj):coastGrid(coasts.grid,view,proj)
   if(!image||image.width!==w||image.height!==h)image=overlay.createImageData(w,h)
   const limit=Math.floor(sea*10),bytes=image.data
   for(let i=0,j=0;i<pixels.length;i++,j+=4){
     bytes[j]=255;bytes[j+1]=70;bytes[j+2]=158
     bytes[j+3]=pixels[i]&&pixels[i]<=limit?255:0
   }
   overlay.putImageData(image,0,0)
   key('New coast · ≈'+fmt.distance(9.27)+(z>=8?(failedTerrain?' · terrain gap':' · loading…'):''),'pink')
 }
 refresh=()=>{
   const {lat,lon,w,h,z}=view,proj=projection(view)
   const metres=centerDistance(proj)
   $('distance').textContent=metres>=1000?fmt.distance(metres/1000):fmt.length(metres,metres<10?1:0)
   overlay.clearRect(0,0,w,h)
   if(z<8)return coarse(proj)
   // Reproject a nearby mosaic while loading. Cap the preview at two levels.
   const g=terrain,current=g&&g.key===wanted
   if(g&&(current||Math.abs(g.z-Math.min(Math.floor(z)-1,12))<=2)){
     const [cx,cy]=project(lat,lon,g.z),scale=2**(z-g.z),world=256*2**g.z
     const left=w/2+(g.x-cx+Math.round((cx-g.x)/world)*world)*scale
     const top=h/2+(g.y-cy)*scale
     if(left<w&&top<h&&left+g.w*scale>0&&top+g.h*scale>0){
       colorTerrain(g)
       overlay.imageSmoothingEnabled=false
       overlay.drawImage(g.ctx.canvas,left,top,g.w*scale,g.h*scale)
       const spacing=156543.03*Math.cos(lat*Math.PI/180)/2**g.z
       const status=!current?(failedTerrain?' · gaps':' · loading…'):!g.mask?' · mask gap':g.missing?' · incomplete':''
       key('≈'+fmt.length(spacing,0)+status,'terrain')
       if(current&&z>=12&&!$('pin').hidden&&Math.abs(state.lat)<=85)pinReading(g,state)
       return
     }
   }
   if(z<10)return coarse(proj)
   key(failedTerrain?'Terrain missing':'Loading terrain…','')
 }
 function water(){
   const {lat,lon,z}=view
   pixels=null
   if(z<8){
     loading?.abort();wanted=null
   }else{
     const g=grid(lat,lon,Math.min(Math.floor(z)-1,12),z,256)
     const id=[g.z,g.x,g.y,g.w,g.h].join('/')
     if(wanted!==id){
       loading?.abort();wanted=id;failedTerrain=false
       if(terrain?.key!==id){
         loading=new AbortController()
         const {signal}=loading
         elevations(g,signal).then(result=>{
           if(signal.aborted)return
           failedTerrain=result.missing===g.cells.length
           terrain=failedTerrain&&z<10?null:{...result,key:id}
           refresh()
         }).catch(()=>{
           if(signal.aborted)return
           failedTerrain=true
           $('finding').textContent='Terrain unavailable. Retry map.'
           refresh()
         })
       }
     }
   }
   refresh()
 }
 let delay,animation,pending,failed=false
 const pointers=new Map()
 const polar=()=>Math.abs(view.lat)>85
 function draw(moving){
   clearTimeout(delay)
   request?.abort()
   const {lat,lon,z,w,h}=view
   const proj=projection(view)
   if(!moving)panRisks(lat,lon,proj.offset)
   earth(ctx,view,proj,moving)
   const pos=state.active&&proj.position(state.lat,state.lon)
   const visible=pos&&Math.abs(pos[0])<w/2&&Math.abs(pos[1]+proj.offset)<h/2
   $('pin').hidden=!visible
   if(visible){
     $('pin').style.left=w/2+pos[0]+'px'
     $('pin').style.top=h/2+proj.offset+pos[1]+'px'
   }
   const us=$('layer').selectedIndex===1
   $('credit').hidden=z<6||us
   $('aerial').hidden=z<6||!us
   $('enlarged').hidden=z<6||z<=(us?16:13)
   $('enlarged').textContent=us?' · Enlarged from Z16':' · Enlarged from Z13'
   $('nasa').hidden=z>=6
   $('disclosure').hidden=z>=6
   $('scale').textContent='Z'+Number(z.toFixed(2))
   $('plus').disabled=z>=18||polar()&&z>=3
   $('minus').disabled=z<=0
   $('imagery').textContent=failed&&z<6?'Earth image unavailable. Try search or retry.':''
   $('grid').textContent=''
   $('depth').textContent=$('ground').textContent='—'
   $('finding').textContent=Math.abs(state.lat)>85?'Polar location · no local tiles or terrain.':
     !visible?'Return to the pin for its reading.':z<12?'Zoom to Z12 for the pin reading.':'Reading terrain…'
   water()
   if(moving){
     if(z>=6)imagery(view,us)
     delay=setTimeout(()=>draw(false),190)
     return
   }
   if(z<6)return
   request=new AbortController()
   const {signal}=request
   imagery(view,us,signal)
 }
 function resize(){
   const {clientWidth:w,clientHeight:h}=$('map')
   if(view.w===w&&view.h===h)return
   Object.assign(view,{w,h})
   base.width=canvas.width=w
   base.height=canvas.height=h
   draw(true)
 }
 new ResizeObserver(resize).observe($('map'))
 resize()
 loadCoasts().then(data=>{coasts=data;refresh()})
   .catch(()=>{coastFailed=true;refresh()})
 loadEarth().then(()=>draw(true)).catch(()=>{failed=true;draw(true)})
 function stop(){
   cancelAnimationFrame(animation);pending=null
 }
 function fly(lat,lon,z){
   stop()
   resize()
   const start={...view},time=performance.now()
   const distance=Math.hypot(start.lat-lat,wrap(lon-start.lon))
   const mid=distance>4&&start.z>6?3:null
   const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:distance>4?950:440
   function step(now){
     const f=duration?Math.min(1,Math.max(0,(now-time)/duration)):1
     const ease=f*f*(3-2*f)
     const p=1-(1-f)**5
     view.lat=start.lat+(lat-start.lat)*p
     view.lon=wrap(start.lon+wrap(lon-start.lon)*p)
     view.z=mid&&f<.35?start.z+(mid-start.z)*f/.35:
       mid?mid+(z-mid)*(f-.35)/.65:start.z+(z-start.z)*ease
     if(polar())view.z=Math.min(view.z,3)
     draw(f<1)
     if(f<1)animation=requestAnimationFrame(step)
   }
   step(time)
 }
 function home(){
   pointers.clear()
   reset()
   fly(19,-35,0)
 }
 function pick(x,y){
   const p=projection(view)
   const point=p.pick(x,y-p.offset)
   if(point)move(...point,'Map pin',Math.max(14,view.z))
 }
 function pan(dx,dy){
   const p=projection(view)
   if(view.z>=6){
     const [a,b]=invert(p.cx+dx,p.cy+dy,view.z)
     view.lat=clamp(a,85);view.lon=b
   }else{
     const deg=180/Math.PI/p.radius
     view.lat=clamp(view.lat-dy*deg,view.z<=3?90:85)
     view.lon=wrap(view.lon+dx*deg/Math.max(.2,Math.cos(view.lat*Math.PI/180)))
   }
 }
 function scaleTo(z,x,y,anchor){
   view.z=Math.max(0,Math.min(polar()?3:18,z))
   if(anchor){
     for(let i=0;i<5;i++){
       const p=projection(view)
       const pt=p.pick(x,y-p.offset)
       if(!pt)break
       if(view.z>=6){
         const [a,b]=project(clamp(anchor[0],85),anchor[1],view.z)
         const [lat,lon]=invert(a-x,b-y,view.z)
         view.lat=clamp(lat,85);view.lon=lon
         break
       }
       view.lon=wrap(view.lon+wrap(anchor[1]-pt[1]))
       view.lat=clamp(view.lat+anchor[0]-pt[0],view.z<=3?90:85)
     }
   }
   draw(true)
 }
 function zoom(step,x,y){
   const z=Math.max(0,Math.min(polar()?3:18,(pending??view.z)+step))
   stop();pending=z
   const p=projection(view)
   const start=view.z,anchor=x===undefined?null:p.pick(x,y-p.offset),time=performance.now()
   function tick(now){
     const f=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,Math.max(0,(now-time)/170))
     scaleTo(start+(z-start)*(1-(1-f)**3),x,y,anchor)
     if(f<1)animation=requestAnimationFrame(tick)
     else pending=null
   }
   tick(time)
 }
 let moved,origin
 const point=e=>[e.clientX-canvas.getBoundingClientRect().left-view.w/2,e.clientY-canvas.getBoundingClientRect().top-view.h/2]
 function gesture(){
   const [a,b]=pointers.values()
   return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:a
 }
 canvas.onpointerdown=e=>{
   if(e.button!==0||pointers.size>=2)return
   stop()
   canvas.setPointerCapture(e.pointerId)
   origin=point(e)
   pointers.set(e.pointerId,origin)
   moved=pointers.size>1
 }
 canvas.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return
   const [a,b,d]=gesture()
   const next=point(e)
   if(!moved&&Math.hypot(next[0]-origin[0],next[1]-origin[1])<5)return
   moved=true
   pointers.set(e.pointerId,next)
   const [x,y,r]=gesture()
   if(d&&r){
     const p=projection(view)
     scaleTo(view.z+Math.log2(r/d),x,y,p.pick(a,b-p.offset))
   }
   else{pan(a-x,b-y);draw(true)}
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId)}
 canvas.onpointerup=e=>{
   if(!pointers.delete(e.pointerId))return
   const [x,y]=point(e)
   if(!moved&&Math.hypot(x-origin[0],y-origin[1])<5)pick(x,y)
 }
 canvas.addEventListener('wheel',e=>{
   e.preventDefault()
   zoom(clamp(-e.deltaY*(e.deltaMode?.22:e.ctrlKey?.035:.008),2),...point(e))
 },{passive:false})
 canvas.onkeydown=e=>{
   const delta={ArrowRight:[40,0],ArrowLeft:[-40,0],ArrowUp:[0,-40],ArrowDown:[0,40]}[e.key]
   if(delta){stop();pan(...delta);draw(true)}
   else if(e.key==='Enter')pick(0,projection(view).offset)
   else if(e.key==='Home')home()
   else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?-1:1)
   else return
   e.preventDefault()
 }
 $('plus').onclick=()=>zoom(1)
 $('minus').onclick=()=>zoom(-1)
 $('home').onclick=home
 $('layer').onchange=()=>draw(false)
 $('retry').onclick=()=>{terrain=null;wanted=null;draw(false)}
 $('focusPin').onclick=()=>fly(state.lat,state.lon,Math.abs(state.lat)>85?2:Math.max(14,view.z))
 return fly
}
