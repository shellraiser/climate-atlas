import {project,invert,flood,height} from './model.mjs'

const $=id=>document.getElementById(id)
const wrap=(x,z)=>(x+2**z)%2**z
let ocean, terrain, frame=0, request, drag
const tiles=new Map()
async function tile(url,signal){
 if(tiles.has(url)) return tiles.get(url)
 const response=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])})
 if(!response.ok) throw Error('Missing tile')
 const image=await createImageBitmap(await response.blob())
 if(image.width!==256||image.height!==256) throw Error('Bad dimensions')
 if(tiles.size>=64) tiles.delete(tiles.keys().next().value)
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
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const cells=[]
 for(let j=0;j<h;j+=256)for(let i=0;i<w;i+=256)
   cells.push({i,j,col:wrap(x+i/256,z),row:y+j/256})
 function paint(target){
   const c=$(target).getContext('2d')
   c.clearRect(0,0,width,height)
   c.imageSmoothingEnabled=target==='base'
   c.drawImage(canvas,width/2+(x*256-cx)*scale,height/2+(y*256-cy)*scale,w*scale,h*scale)
 }
 return {x:x*256,y:y*256,w,h,ctx,cells,paint,pin:(Math.floor(cy)-256*y)*w+Math.floor(cx)-256*x}
}
async function imagery(lat,lon,zoom,us,signal){
 const z=us?zoom:Math.min(zoom,13)
 const g=grid(lat,lon,z,zoom,0)
 let missing=0
 await Promise.all(g.cells.map(async ({i,j,row,col})=>{
   const path=z+'/'+row+'/'+col
   const url=us?'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/'+path:
    'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/'+path+'.jpg'
   try{
    const image=await tile(url,signal)
    if(!signal.aborted){g.ctx.drawImage(image,i,j);g.paint('base')}
   }catch{missing++}
 }))
 if(!signal.aborted) $('imagery').textContent=missing?'Image gaps · switch layer or retry':''
}
async function elevations(lat,lon,zoom,signal){
 const z=Math.min(zoom-1,12)
 const g=grid(lat,lon,z,zoom,256)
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
 terrain={...g,heights,seeds,image,mask,missing,metres:156543.03*Math.cos(lat*Math.PI/180)/2**z}
}
export function shade(level,fmt){
 if(!terrain)return
 cancelAnimationFrame(frame)
 frame=requestAnimationFrame(()=>{
  if(!terrain)return
  const {heights,seeds,w,pin,ctx,image,paint,mask,missing,metres}=terrain
  const kind=flood(heights,seeds,w,level)
  const bytes=image.data
  for(let i=0,j=0;i<kind.length;i++,j+=4){
    const k=kind[i]
    bytes[j]=k===1?0:k===2?255:190
    bytes[j+1]=k===1?184:k===2?165:185
    bytes[j+2]=k===1?255:k===2?44:200
    bytes[j+3]=k===0?0:k===3?(i%2===0?120:60):155
  }
  ctx.putImageData(image,0,0)
  paint('water')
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
 })
}
export async function render(lat,lon,zoom,us,ready){
 request?.abort()
 request=new AbortController()
 const {signal}=request
 terrain=null
 for(const id of ['base','water']){
   $(id).width=$('map').clientWidth
   $(id).height=$('map').clientHeight
 }
 $('imagery').textContent='Loading image…'
 $('finding').textContent='Reading terrain…'
 $('grid').textContent=''
 $('depth').textContent=$('ground').textContent='…'
 $('scale').textContent='Z'+zoom
 $('plus').disabled=zoom>=18
 $('minus').disabled=zoom<=12
 $('credit').hidden=us
 $('aerial').hidden=!us
 imagery(lat,lon,zoom,us,signal)
 try{await elevations(lat,lon,zoom,signal);if(!signal.aborted)ready()}
 catch{if(!signal.aborted)$('finding').textContent='Terrain unavailable. Retry map.'}
}
export function interactions(state,move,redraw){
 const canvas=$('water')
 function shift(dx,dy){
   const {lat,lon,zoom}=state
   const [x,y]=project(lat,lon,zoom)
   const [a,b]=invert(x+dx,y+dy,zoom)
   move(Math.min(85,Math.max(-85,a)),b)
 }
 canvas.onpointerdown=e=>{
   if(!e.isPrimary)return
   canvas.setPointerCapture(e.pointerId)
   drag=[e.clientX,e.clientY]
 }
 canvas.onpointercancel=()=>{drag=null}
 canvas.onpointerup=e=>{
   if(!drag||!e.isPrimary)return
   const dx=drag[0]-e.clientX,dy=drag[1]-e.clientY
   drag=null
   if(Math.hypot(dx,dy)>5)shift(dx,dy)
   else shift(e.offsetX-canvas.width/2,e.offsetY-canvas.height/2)
 }
 canvas.onkeydown=e=>{
   const delta={ArrowRight:[40,0],ArrowLeft:[-40,0],ArrowUp:[0,-40],ArrowDown:[0,40]}[e.key]
   if(delta){e.preventDefault();shift(...delta)}
 }
 $('plus').onclick=()=>{state.zoom++;redraw()}
 $('minus').onclick=()=>{state.zoom--;redraw()}
 $('layer').onchange=redraw
 $('retry').onclick=redraw
 let delay
 new ResizeObserver(()=>{clearTimeout(delay);delay=setTimeout(redraw,160)}).observe($('map'))
}
