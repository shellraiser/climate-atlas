import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {scenario,coordinates,project,invert,height,flood,format,pathways} from './public/model.mjs'
import {locations,models,compare,summarize,checkSample,climateUrl} from './public/grid.mjs'
import {observed,sources,review} from './public/sources.mjs'
import {nearest} from './public/model.mjs'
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
 assert.deepEqual(scenario(2100,6,0,12),{level:82,sea:70,warm:null,range:null})
 assert.equal(scenario(2100,7,3,1).level,4)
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
