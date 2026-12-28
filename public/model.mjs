// IPCC AR6 WGI Tables 9.9 and SPM.1. Median/best, lower, upper.
export const pathways = [
 ['Very low','SSP1-1.9',[.18,.15,.23],[.38,.28,.55],[1.6,1.2,2],[1.4,1,1.8]],
 ['Low','SSP1-2.6',[.19,.16,.25],[.44,.32,.62],[1.7,1.3,2.2],[1.8,1.3,2.4]],
 ['Intermediate','SSP2-4.5',[.20,.17,.26],[.56,.44,.76],[2,1.6,2.5],[2.7,2.1,3.5]],
 ['High','SSP3-7.0',[.22,.18,.27],[.68,.55,.90],[2.1,1.7,2.6],[3.6,2.8,4.6]],
 ['Very high','SSP5-8.5',[.23,.20,.29],[.77,.63,1.01],[2.4,1.9,3],[4.4,3.3,5.7]]
]
// Table 9.10, in order of peak warming. Metres over 2,000 years.
export const commitments=[
 {peak:1.5,lo:2,hi:3},{peak:2,lo:2,hi:6},{peak:3,lo:4,hi:10},
 {peak:4,lo:12,hi:16},{peak:5,lo:19,hi:22}
]
export function comparison(sea){
 // Choose one published range. In overlaps and ties show the lower peak.
 const distance=({lo,hi})=>Math.max(lo-sea,sea-hi,0)
 const row=commitments.reduce((a,b)=>distance(b)<distance(a)?b:a)
 return {...row,relation:sea<row.lo?'Below':sea>row.hi?'Above':'Within'}
}
// Each stop gets equal track space, including the five emissions pathways.
export const stops=[1.6,1.98,2,3,4,4.82,5,6,7,8,9,10,12,14,15,16,18,20,22,25,30,35,40,45,50,55,60,65,69.9]
export function scale(year){
 return [...pathways.map(row=>row[year===2050?2:3][0]),...stops]
}
export function position(values,sea){
 const i=values.findIndex(v=>v>=sea)
 if(i<0)return values.length-1
 if(!i)return 0
 return i-1+(sea-values[i-1])/(values[i]-values[i-1])
}
export function scenario(year,index,manual,surge) {
 const row=pathways[index], t=year===2050?2:3
 const sea=year===0?0:row?row[t][0]:index==='ice'?70:index==='manual'?manual:stops[index-pathways.length]
 return {sea,level:sea+surge,range:year&&row?row[t]:null,warm:year&&row?row[t+2]:null}
}
export function coordinates(value){
 if(!/^[+\-\.\d,\s]+$/.test(value)) return null
 const parts=value.trim().split(/\s*,\s*|\s+/)
 if(parts.length!==2||parts.some(x=>!x||!Number.isFinite(+x))||
    Math.abs(+parts[0])>85||Math.abs(+parts[1])>180) throw Error('Use latitude −85 to 85, longitude −180 to 180.')
 return parts.map(Number)
}
export function project(lat,lon,z){
 const size=256*2**z
 return [(lon+180)/360*size,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*size]
}
export function invert(x,y,z){
 const size=256*2**z
 return [Math.atan(Math.sinh(Math.PI*(1-2*y/size)))*180/Math.PI,((x/size*360%360)+360)%360-180]
}
export function height(r,g,b,a){
 const h=r*256+g+b/256-32768
 return a===255&&h>=-11000&&h<9000?h:NaN
}
// Four-neighbour paths. No diagonals, no interpolation across missing cells.
export function flood(h,seeds,width,level){
 const kind=new Uint8Array(h.length), queue=new Int32Array(h.length)
 let start=0,end=0
 for(let i=0;i<h.length;i++){
   if(!Number.isFinite(h[i])) kind[i]=3
   else if(h[i]<=level){
     if(seeds[i]&&h[i]<0){kind[i]=1;queue[end++]=i}
     else kind[i]=2
   }
 }
 function visit(i){if(kind[i]===2){kind[i]=1;queue[end++]=i}}
 while(start<end){
   const i=queue[start++]
   if(i%width) visit(i-1)
   if((i+1)%width) visit(i+1)
   visit(i-width)
   visit(i+width)
 }
 return kind
}
export function format(us){
 return {
  rate:x=>(us?x/25.4:x).toFixed(us?3:2)+(us?' in/yr':' mm/yr'),
  distance:x=>(us?x/1.609344:x).toFixed(1)+(us?' mi':' km'),
  length:(x,d=2)=>(x*(us?1/.3048:1)).toFixed(d)+(us?' ft':' m'),
  temp:(x,delta=false)=>(us?x*1.8+(delta?0:32):x).toFixed(1)+(us?' °F':' °C'),
  wind:x=>(us?x/1.609344:x).toFixed(1)+(us?' mph':' km/h'),
  rain:x=>(us?x/25.4:x).toFixed(us?2:1)+(us?' in':' mm')
 }
}
export function nearest(stations,lat,lon){
 let best=null
 const rad=Math.PI/180
 for(const [id,name,a,b,trend,error,start,end] of stations){
   if(![a,b,trend,error].every(Number.isFinite)||error<0)continue
   const hav=Math.sin((a-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(a*rad)*Math.sin((b-lon)*rad/2)**2
   const km=12742*Math.asin(Math.sqrt(hav))
   if(km<=25&&(!best||km<best.km))best={km,id,name,trend,error,start,end}
 }
 return best
}
