import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {scenario,coordinates,project,invert,height,flood,format,pathways} from './public/model.mjs'
import {locations,models,compare,summarize,checkSample,climateUrl} from './public/grid.mjs'
import {observed,sources,review} from './public/sources.mjs'
import {nearest,comparison} from './public/model.mjs'
test('What if compares one intact Table 9.10 range, including both edges',()=>{
 for(const [sea,relation,peak,lo,hi] of [
   [0,'Below',1.5,2,3],[1.9,'Below',1.5,2,3],[2,'Within',1.5,2,3],
   [3,'Within',1.5,2,3],[4,'Within',2,2,6],[6,'Within',2,2,6],
   [6.1,'Within',3,4,10],[11,'Above',3,4,10],[11.1,'Below',4,12,16],
   [12,'Within',4,12,16],[17,'Above',4,12,16],[18,'Below',5,19,22],
   [20,'Within',5,19,22],[22,'Within',5,19,22],[22.1,'Above',5,19,22],
   [25,'Above',5,19,22],[69.9,'Above',5,19,22]
 ])assert.deepEqual(comparison(sea),{relation,peak,lo,hi})
 assert.match(sources.commitment[0],/B\.5\.4/)
})
test('NOAA station trend is nearby, historical and independent',()=>{
 const {stations}=JSON.parse(readFileSync('public/gauges.json'))
 assert.equal(nearest(stations,39.74,-104.98),null)
 const battery=nearest(stations,40.68925,-74.0445)
 assert.equal(battery.id,'8518750')
 assert.equal(battery.trend,4.72)
 assert.equal(battery.error,.47)
 assert.equal(battery.end,'12/15/2025')
 assert.equal(format(true).rate(battery.trend),'0.186 in/yr')
 assert.equal(scenario(2100,4,0,0).level,.77)
})

test('AR6 Table 9.9 and SPM.1 · estimates, ranges and reference periods',()=>{
 assert.deepEqual(pathways.map(p=>p.slice(2).flat().map(x=>Math.round(x*100))),[
 [18,15,23,38,28,55,160,120,200,140,100,180],
 [19,16,25,44,32,62,170,130,220,180,130,240],
 [20,17,26,56,44,76,200,160,250,270,210,350],
 [22,18,27,68,55,90,210,170,260,360,280,460],
 [23,20,29,77,63,101,240,190,300,440,330,570]])
 assert.match(sources.sea[2],/1995–2014/)
 assert.match(sources.temp[2],/1850–1900/)
 assert.equal(review,'2026-12-28')
 assert.deepEqual(observed,{decade:[1.26,1.13,1.36],partial:1.47})
 for(const [i,row] of pathways.entries()){
   assert.equal(scenario(0,i,0,0).level,0)
   assert.deepEqual(scenario(2050,i,0,0).range,row[2])
   assert.deepEqual(scenario(2100,i,0,0).warm,row[5])
 }
})
test('tail, ice and surge replace or add exactly once',()=>{
 assert.equal(scenario(2100,5,0,0).level,1.6)
 assert.deepEqual(scenario(2100,'ice',0,12),{level:82,sea:70,warm:null,range:null})
 assert.equal(scenario(2100,'manual',3,1).level,4)
})
test('projection, address and malformed input',()=>{
 assert.equal(coordinates('1600 Pennsylvania Ave'),null)
 assert.deepEqual(coordinates(' 34, -118 '),[34,-118])
 for(const q of ['-90,0','45,181','1,','..,1','1,2,3'])assert.throws(()=>coordinates(q))
 const [a,b]=invert(...project(45,-118,15),15)
 assert.ok(Math.abs(a-45)<1e-8&&Math.abs(b+118)<1e-8)
})
test('Terrarium and holes',()=>{
 assert.equal(height(128,0,128,255),.5)
 assert.equal(height(127,255,0,255),-1)
 assert.ok(Number.isNaN(height(0,0,0,255)))
 assert.ok(Number.isNaN(height(128,0,0,0)))
})
test('inland lows, barriers, edge wrap, diagonal and no-data',()=>{
 const h=[-1,2,-4,NaN,0,0],seeds=[1,0,0,0,0,0]
 assert.deepEqual([...flood(h,seeds,3,1)],[1,0,2,3,2,2])
 assert.deepEqual([...flood(h,seeds,3,2)],[1,1,1,3,1,1])
 assert.deepEqual([...flood([0,-1,-2,0],[0,1,0,0],2,-1)],[0,1,2,0])
 assert.equal(flood([-85],[0],1,70)[0],2)
})
test('real ocean mask distinguishes open water from inland basins',()=>{
 const data=readFileSync('public/ocean.bin')
 function ocean(lat,lon){
   const row=Math.floor((90-lat)*120),col=Math.floor((180+lon)*120)
   const index=Math.floor(row/1200)
   let p=72
   for(let i=0;i<index;i++)p+=data.readUInt32LE(i*4)
   const band=gunzipSync(data.subarray(p,p+data.readUInt32LE(index*4)))
   return band[row%1200*5400+(col>>3)]>>(7-col%8)&1
 }
 assert.equal(ocean(40,-70),1)
 assert.equal(ocean(36.23,-116.77),0)
 assert.equal(ocean(31.5,35.5),0)
})
test('US conversions distinguish temperatures from changes',()=>{
 const f=format(true)
 assert.equal(f.length(.3048),'1.00 ft')
 assert.equal(f.temp(10),'50.0 °F')
 assert.equal(f.temp(10,true),'18.0 °F')
 assert.equal(f.rain(25.4),'1.00 in')
 assert.equal(f.wind(16.09344),'10.0 mph')
})
test('missing days, units and partial metrics never filled',()=>{
 const time=Array.from({length:3653},(_,i)=>new Date(Date.UTC(2040,0,i+1)).toISOString().slice(0,10))
 const key='wind_speed_10m_max_'+models[0]
 const data={daily:{time,[key]:time.map(()=>25)},daily_units:{[key]:'km/h'}}
 assert.deepEqual(summarize(data,2040)[0],[25,null,null,null,null])
 data.daily_units[key]='mph'
 assert.equal(summarize(data,2040)[0][0],null)
 data.daily_units[key]='km/h';data.daily[key][20]=null
 assert.equal(summarize(data,2040)[0][0],null)
 time[10]=time[9]
 assert.throws(()=>summarize(data,2040),/Missing days/)
 time.pop()
 assert.throws(()=>summarize(data,2040))
})
test('single model no spread and no mismatched model pairs',()=>{
 assert.deepEqual(compare([[0],[2]],[[null],[4]],0),{count:1,past:2,future:4,model:models[1]})
 assert.equal(compare([[null],[2]],[[4],[null]],0),null)
})
test('four real samples have 20 paired changes and valid windows',()=>{
 const data=JSON.parse(readFileSync('public/samples.json'))
 for(const [,lat,lon] of locations){
   const grid=checkSample(data[[lat,lon]])
   assert.match(climateUrl(lat,lon,2040),/2040-01-01&end_date=2049-12-31/)
   for(let i=0;i<5;i++)assert.equal(compare(...grid.periods,i).count,2)
   grid.periods[1][0][0]=null
   assert.throws(()=>checkSample(grid))
 }
})
import {projection,wrap,coastPoints,coastPixels,coastGrid,centerDistance} from './public/globe.mjs'
test('fractional coast cells wrap at the date line and preserve gaps',()=>{
 const grid=new DataView(new ArrayBuffer(4320*2160*2))
 for(let j=1070;j<1090;j++){
   grid.setUint16(2*(j*4320+4319),42,true)
   grid.setUint16(2*(j*4320),65535,true)
 }
 for(const z of [3.5,4.8,5.99,6,7.9]){
   const view={lat:0,lon:180,z,w:500,h:360},p=projection(view)
   const out=coastGrid(grid,view,p)
   assert.equal(out[180*500+249],42)
   assert.equal(out[180*500+250],0)
   assert.ok(centerDistance(p)>0)
 }
})
test('distance bar uses the center latitude, halving per Mercator zoom',()=>{
 const m=(lat,z)=>centerDistance(projection({lat,lon:179.999,z,w:320,h:568}))
 assert.ok(Math.abs(m(0,18)-23.859)<.01)
 assert.ok(Math.abs(m(60,17)-m(0,18))<.001)
})
import {scale,position} from './public/model.mjs'
test('ordered stops, all tenths, dates, surge and exact envelope values',()=>{
 for(const year of [2050,2100]){
   const values=scale(year)
   assert.deepEqual(values.slice(5,12),[1.6,1.98,2,3,4,4.82,5])
   assert.equal(values.at(-1),69.9)
   for(const [i,v] of values.entries()){
     assert.equal(position(values,v),i)
     assert.equal(scenario(year,i,0,.5).level,v+.5)
     if(i)assert.ok(v>values[i-1]&&v-values[i-1]<=5)
     if(i>=5)assert.equal(scenario(year,i,0,0).warm,null)
   }
   for(let i=0;i<=699;i++)assert.equal(scenario(year,'manual',i/10,0).level,i/10)
 }
})
test('coast cell centers wrap, retain smallest threshold and skip back face and missing',()=>{
 const raw=new ArrayBuffer(4320*2160*2)
 const cell=(x,dm)=>new DataView(raw).setUint16((1080*4320+x)*2,dm,true)
 cell(0,32);cell(1,31);cell(4319,700);cell(2160,1);cell(3400,65535)
 const points=coastPoints(raw)
 for(const lon of [180,-180,0]){
   const view={lat:0,lon,z:0,w:800,h:650},p=projection(view)
   const pixels=coastPixels(points,view,p)
   assert.deepEqual([...pixels.filter(Boolean)],lon?[700,31]:[1])
 }
 cell(1,701)
 assert.throws(()=>coastPoints(raw))
})
import {rankPlaces} from './public/places.mjs'
test('globe, blend and Mercator pick through the date line',()=>{
 for(const z of [0,1,2,3,3.5,4,4.5,5,5.99,6,7,12,14.5,18]){
   for(const lat of [-72,0,52]){
     const p=projection({lat,lon:179.99999,z,w:900,h:640})
     const [a,b]=p.pick(42,-20)
     assert.ok(b<0)
     const [x,y]=p.position(a,b)
     assert.ok(Math.hypot(x-42,y+20)<.5)
     assert.ok(Math.abs(p.pick(0,0)[0]-lat)<1e-6)
   }
 }
 const p=projection({lat:0,lon:0,z:0,w:800,h:600})
 assert.equal(p.pick(p.radius+1,0),null)
 assert.equal(p.position(0,120),null)
 assert.ok(Math.abs(p.pick(p.radius/2,0)[1]-30)<1e-8)
 assert.ok(Math.abs(p.pick(0,-p.radius/2)[0]-30)<1e-8)
 assert.equal(wrap(-181),179)
})
test('rank common rows, tie midpoints, exclusions and priorities',()=>{
 const data={hazards:[{id:'x'},{id:'y'}],places:[
  ['b',1,3],['a',3,1],['c',1,3],['d',null,0]
 ].map(([id,x,y])=>({id,values:{x,y}}))}
 const both=rankPlaces(data,{x:1,y:1})
 assert.deepEqual(both.map(r=>[r.place.id,r.rank]),[['a',1],['b',1],['c',1]])
 assert.equal(both[1].ranks.x,25)
 assert.equal(rankPlaces(data,{x:2,y:1})[0].place.id,'b')
 assert.equal(rankPlaces(data,{x:1,y:3})[0].place.id,'a')
 assert.equal(rankPlaces(data,{x:0,y:1})[0].place.id,'d')
 assert.deepEqual(rankPlaces(data,{x:0,y:0}),[])
})
