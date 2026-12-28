import {writeFileSync,renameSync} from 'node:fs'
import {sources} from './public/sources.mjs'
const response=await fetch(sources.gauges[1],{signal:AbortSignal.timeout(30000)})
if(!response.ok)throw Error('Gauge feed failed')
const {count,SeaLvlTrendsObserved:rows}=await response.json()
if(count!==rows.length||count<140)throw Error('Unexpected coverage')
const stations=rows.filter(r=>r.seaLvlTrend.trend!==null).map(({stationId:id,metadata:m,seaLvlTrend:t})=>{
 if(!/^\d{7}$/.test(id)||m.trendUnits!=='mm/yr'||m.trendType!=='NTDE'||
    ![m.latitude,m.longitude,t.trend,t.trendError].every(Number.isFinite)||t.trendError<0||
    ![t.startDate,t.endDate].every(x=>/^\d\d\/\d\d\/\d{4}$/.test(x)))throw Error('Check gauge '+id)
 return [id,m.stationName,m.latitude,m.longitude,t.trend,t.trendError,t.startDate,t.endDate]
})
const body=JSON.stringify({date:new Date().toISOString().slice(0,10),stations})
if(body.length>19000||stations.length<130)throw Error('Review snapshot size')
writeFileSync('gauges.tmp',body+'\n',{flag:'wx'})
renameSync('gauges.tmp','public/gauges.json')
console.log(stations.length,'stations with trends')
