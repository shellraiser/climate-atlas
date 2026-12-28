import {project,invert} from './model.mjs'

const rad=Math.PI/180
export const wrap=x=>((x+180)%360+360)%360-180
export const clamp=(x,limit)=>Math.max(-limit,Math.min(limit,x))
const mix=(a,b,t)=>a+(b-a)*t

// Coordinates are CSS pixel offsets from the view center, positive down.
export function projection({lat,lon,z,w,h}){
 const p=lat*rad,s=Math.sin(p),c=Math.cos(p)
 const t=Math.max(0,Math.min(1,(z-3)/3))
 const offset=(h>=510?-44:h<360?-12:0)*Math.max(0,1-z)
 const r0=Math.max(30,Math.min(w/2-56,h*.365,(h-(h>=510?342:h<360?220:210))*.5,550))
 const radius=r0*(256*64/(2*Math.PI*r0))**(z/6)/Math.max(Math.cos(85*rad),c)**t
 const [cx,cy]=project(clamp(lat,85),lon,z)
 const size=256*2**z
 const mercator=Math.asinh(Math.tan(clamp(lat,85)*rad))
 const factor=1/(Math.max(c,Math.cos(85*rad))*radius)
 function pick(x,y){
   if(z>=6)return y+cy<0||y+cy>=size?null:invert(cx+x,cy+y,z)
   x/=radius;y/=-radius
   const q=1-x*x-y*y
   if(q<0)return null
   const d=Math.sqrt(q)
   const a=Math.asin(clamp(s*d+c*y,1))
   const b=Math.atan2(x,c*d-s*y)
   const k=factor*radius
   return [mix(a,Math.atan(Math.sinh(mercator+y*k)),t)/rad,wrap(lon+mix(b,x*k,t)/rad)]
 }
 function position(a,b){
   if(z>=6){
     if(Math.abs(a)>85.05112878)return null
     return [wrap(b-lon)*size/360,project(a,b,z)[1]-cy]
   }
   const u=a*rad,v=wrap(b-lon)*rad
   const east=Math.cos(u)*Math.cos(v)
   if(s*Math.sin(u)+c*east<0)return null
   let x=radius*Math.cos(u)*Math.sin(v),y=radius*(s*east-c*Math.sin(u))
   // Invert the blended view for a marker, verifying the final residual.
   if(t>0){
     for(let i=0;i<6;i++){
       const pt=pick(x,y),px=pick(x+1,y),py=pick(x,y+1)
       if(!pt||!px||!py)return null
       const ax=px[0]-pt[0],ay=py[0]-pt[0],bx=wrap(px[1]-pt[1]),by=wrap(py[1]-pt[1])
       const det=ax*by-ay*bx
       if(!det)return null
       const da=a-pt[0],db=wrap(b-pt[1])
       x+=(da*by-db*ay)/det
       y+=(db*ax-da*bx)/det
     }
     const pt=pick(x,y)
     if(!pt||Math.hypot(a-pt[0],wrap(b-pt[1]))*rad*radius>.5)return null
   }
   return [x,y]
 }
 return {pick,position,radius,offset,cx,cy,size,t,c,s,mercator,factor}
}

// Project every qualifying cell center so narrow coasts survive at world scale.
// Cache the first threshold per screen pixel until the camera changes.
export function coastPoints(raw){
 const width=4320,height=2160
 if(raw.byteLength!==width*height*2)throw Error('Coast dimensions')
 const data=new DataView(raw)
 const points=[]
 for(let y=0;y<height;y++){
   const a=(90-(y+.5)/12)*rad,c=Math.cos(a),s=Math.sin(a)
   for(let x=0;x<width;x++){
     const dm=data.getUint16((y*width+x)*2,true)
     if(!dm||dm===65535)continue
     if(dm>700)throw Error('Coast threshold')
     const b=((x+.5)/12-180)*rad
     points.push(c*Math.cos(b),c*Math.sin(b),s,dm)
   }
 }
 return new Float32Array(points)
}
export async function loadCoasts(){
 const r=await fetch('./coasts.bin',{signal:AbortSignal.timeout(20000)})
 if(!r.ok)throw Error('Coasts missing')
 const raw=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 return {points:coastPoints(raw),grid:new DataView(raw)}
}
// Use the backdrop's inverse projection through the globe-to-Mercator blend.
// Each sample belongs to exactly one source cell. Never blend thresholds.
export function coastGrid(grid,view,proj){
 const {z,w,h}=view
 const pixels=new Uint16Array(w*h)
 const cols=z>=6?Array.from({length:w},(_,x)=>
   Math.floor((invert(proj.cx+x+.5-w/2,0,z)[1]+180)*12)):null
 for(let y=0;y<h;y++){
   const dy=y+.5-h/2-proj.offset
   const row=cols&&proj.pick(0,dy)
   if(cols&&!row)continue
   const base=cols&&Math.floor((90-row[0])*12)*4320
   for(let x=0;x<w;x++){
     let i
     if(cols)i=base+cols[x]
     else{
       const pt=proj.pick(x+.5-w/2,dy)
       if(!pt)continue
       i=Math.min(2159,Math.floor((90-pt[0])*12))*4320+Math.floor((pt[1]+180)*12)
     }
     const dm=grid.getUint16(i*2,true)
     if(dm!==65535)pixels[y*w+x]=dm
   }
 }
 return pixels
}

export function centerDistance(proj){
 const [a,b]=proj.pick(-20,0),[c,d]=proj.pick(20,0)
 const hav=Math.sin((a-c)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((b-d)*rad/2)**2
 return 12742000*Math.asin(Math.sqrt(Math.min(1,hav)))
}
export function coastPixels(points,view,proj){
 const {lon,w,h}=view,{c,s,radius:r}=proj
 const cos=Math.cos(lon*rad),sin=Math.sin(lon*rad)
 const pixels=new Uint16Array(w*h)
 for(let i=0;i<points.length;i+=4){
   const a=points[i],b=points[i+1],north=points[i+2]
   const east=a*cos+b*sin
   if(s*north+c*east<0)continue
   const x=Math.floor(w/2+r*(b*cos-a*sin)),y=Math.floor(h/2+proj.offset+r*(s*east-c*north))
   if(x<0||x>=w||y<0||y>=h)continue
   const j=y*w+x
   if(!pixels[j]||pixels[j]>points[i+3])pixels[j]=points[i+3]
 }
 return pixels
}
let texture
export async function loadEarth(){
 const img=new Image()
 img.src='./earth.jpg'
 await img.decode()
 const buf=document.createElement('canvas')
 buf.width=img.width;buf.height=img.height
 const ctx=buf.getContext('2d')
 ctx.drawImage(img,0,0)
 texture=ctx.getImageData(0,0,img.width,img.height)
}

export function earth(ctx,view,proj,moving){
 const {w,h,lon,z}=view
 const {radius:r,c,s,t,mercator,factor}=proj
 const ox=w/2,oy=h/2+proj.offset
 ctx.clearRect(0,0,w,h)
 if(z<3){
   // Fixed star field, independent of camera motion.
   let seed=43
   const random=()=>((seed=seed*16807%2147483647)/2147483647)
   for(let i=0;i<w*h/2600;i++){
     ctx.fillStyle='rgba(193,221,255,'+(.12+random()*.58)+')'
     ctx.fillRect(random()*w,random()*h,1.3,1.3)
   }
   const halo=ctx.createRadialGradient(ox,oy,r*.99,ox,oy,r*1.17)
   halo.addColorStop(0,'#92ebff')
   halo.addColorStop(.08,'#429bff80')
   halo.addColorStop(.35,'#1474f52b')
   halo.addColorStop(1,'#1474f500')
   ctx.fillStyle=halo;ctx.fillRect(0,0,w,h)
 }
 if(!texture)return
 const {width:tw,height:th,data:src}=texture
 const flat=z>=6
 const width=flat?w:Math.min(w,Math.ceil(2*r)+2)
 const height=flat?h:Math.min(h,Math.ceil(2*r)+2)
 const scale=Math.min(1,Math.sqrt((moving?115000:flat?280000:1550000)/(width*height)))
 const pw=Math.ceil(width*scale),ph=Math.ceil(height*scale)
 const tmp=document.createElement('canvas')
 tmp.width=pw;tmp.height=ph
 const tc=tmp.getContext('2d'),img=tc.createImageData(pw,ph),out=img.data
 for(let j=0;j<ph;j++){
   const dy=((j+.5)/ph-.5)*height,y=-dy/r
   if(flat&&(dy+proj.cy<0||dy+proj.cy>=proj.size))continue
   const aFlat=flat?invert(0,proj.cy+dy,z)[0]*rad:Math.atan(Math.sinh(mercator-dy*factor))
   for(let i=0;i<pw;i++){
     const dx=((i+.5)/pw-.5)*width,x=dx/r
     const q=1-x*x-y*y
     if(!flat&&q<0)continue
     const d=flat?1:Math.sqrt(q)
     const a=flat?aFlat:mix(Math.asin(clamp(s*d+c*y,1)),aFlat,t)
     const b=flat?dx*2*Math.PI/proj.size:mix(Math.atan2(x,c*d-s*y),dx*factor,t)
     const u=(Math.floor((lon/360+1.5+b/(2*Math.PI))*tw)%tw+tw)%tw
     const v=Math.min(th-1,Math.floor((.5-a/Math.PI)*th))
     const k=(v*tw+u)*4,m=(j*pw+i)*4
     const light=flat?1:.63+.51*d+.13*(y-x)
     const rim=flat?0:(1-d)**3
     out[m]=src[k]*light+rim*91
     out[m+1]=src[k+1]*light+rim*175
     out[m+2]=src[k+2]*light+rim*255
     out[m+3]=255
   }
 }
 tc.putImageData(img,0,0)
 ctx.drawImage(tmp,ox-width/2,oy-height/2,width,height)
}
