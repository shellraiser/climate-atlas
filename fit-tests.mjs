import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {annual,validate,score,action,periods,measures,philly,fitUrl as url,models,cityHall as sample} from './public/grid.mjs'
import {scoped,rankPlaces} from './public/places.mjs'

const limits=measures.map(m=>m[2]),equal=[1,1,1,1]
const periods26=periods(2026)
test('real calendar windows shift and stop at common coverage',()=>{
 assert.deepEqual(periods26.map(p=>[p.target,p.start,p.end]),[
   [2026,2016,2025],[2031,2026,2035],[2036,2031,2040],[2041,2036,2045],[2046,2040,2049]])
 assert.equal(periods(2027)[1].start,2027)
 assert.equal(score(sample,periods(2030)[4],limits,equal),null)
 assert.match(url(philly[1],philly[2],2026),/latitude=39.95&longitude=-75.16.*2016-01-01.*2049-12-31$/)
})
test('City Hall annual summaries reproduce all scores, reject gaps and other cells',()=>{
 validate(sample,philly[1],philly[2],2026)
 const values=periods26.map(p=>score(sample,p,limits,equal))
 assert.deepEqual(values.map(x=>x.value),[32.5,27.5,31.25,31.25,31.25])
 assert.deepEqual(values[0].scores,[45,20])
 assert.throws(()=>validate(sample,36,-75,2026))
 const partial=structuredClone(sample)
 partial.years[2030][1][1]=null
 assert.throws(()=>validate(partial,philly[1],philly[2],2026))
 assert.equal(score(partial,periods26[1],limits,equal),null)
})
test('inclusive limits, weights, disagreement, no votes and bands',()=>{
 const data={years:{}}
 for(let y=2016;y<=2025;y++)data.years[y]=[[...limits],[...limits]]
 const calc=(w=equal)=>score(data,periods26[0],limits,w)
 assert.equal(calc().value,100)
 assert.equal(calc().plan,'Stay')
 for(const rows of Object.values(data.years))rows[0][1]--
 assert.equal(calc().value,87.5)
 assert.equal(calc().split,true)
 assert.equal(calc().plan,'Prepare')
 assert.equal(calc([1,3,1,1]).value,75)
 assert.equal(calc([1,0,0,0]).value,100)
 assert.equal(calc([0,0,0,0]),null)
 assert.deepEqual([49.99,50,79.99,80].map(action),['Consider moving','Prepare','Prepare','Stay'])
})
test('daily calendar including leap day, year break, units and missing days',()=>{
 const time=Array.from({length:731},(_,i)=>new Date(Date.UTC(2048,0,i+1)).toISOString().slice(0,10))
 const daily={time},daily_units={}
 for(const model of models){
   for(const [name,value,unit] of [['temperature_2m_max',30,'°C'],['temperature_2m_min',-5,'°C'],['precipitation_sum',1,'mm']]){
     const key=name+'_'+model
     daily[key]=time.map(()=>value)
     daily_units[key]=unit
   }
 }
 const rain='precipitation_sum_'+models[0]
 daily[rain].fill(0.9,364,369)
 daily[rain][59]=23
 const read=()=>annual({daily,daily_units},2058)
 const data=read()
 assert.deepEqual(data.years[2048][0],[30,-5,23,2])
 assert.equal(data.years[2049][0][3],3)
 daily[rain][0]=null
 assert.throws(read)
 daily[rain][0]=0
 daily_units[rain]='in'
 assert.throws(read)
 daily_units[rain]='mm'
 time[0]=time[1]
 assert.throws(read)
})
test('rank within exact dataset countries, including singleton and unknown',()=>{
 const data=JSON.parse(readFileSync('public/places.json'))
 const us=scoped(data,'United States of America')
 assert.equal(us.places.length,281)
 assert.equal(scoped(data,'United States').places.length,0)
 assert.equal(scoped(data,'').places.length,3088)
 const rows=rankPlaces(us,{hd35:1})
 assert.ok(rows.every(r=>r.place.country==='United States of America'))
 assert.equal(rows[0].rank,1)
 const one=data.places.find(p=>scoped(data,p.country).places.length===1)
 assert.equal(scoped(data,one.country).places.length,1)
})
