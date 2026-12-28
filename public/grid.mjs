export const models=['EC_Earth3P_HR','MRI_AGCM3_2_S']
const variables=['wind_speed_10m_max','temperature_2m_max','precipitation_sum','relative_humidity_2m_mean']
const units=['km/h','°C','mm','%']
export const locations=[
 ['Liberty Island',40.68925,-74.0445],
 ['Denver Capitol',39.7393,-104.9849],
 ['Badwater Basin',36.2296,-116.7674],
 ['Venice',45.4341,12.3388]
]
export const point=(lat,lon)=>'latitude='+lat.toFixed(2)+'&longitude='+lon.toFixed(2)
export const climateUrl=(lat,lon,start)=>'https://climate-api.open-meteo.com/v1/climate?'+point(lat,lon)+
 '&models='+models.join(',')+'&daily='+variables.join(',')+'&start_date='+start+'-01-01&end_date='+(start+9)+'-12-31'
export const airUrl=(lat,lon)=>'https://air-quality-api.open-meteo.com/v1/air-quality?'+point(lat,lon)+
 '&current=us_aqi,pm2_5&domains=cams_global'
export function summarize(data,start){
 const {daily,daily_units}=data
 const first=Date.UTC(start,0,1)
 const n=(Date.UTC(start+10,0,1)-first)/86400000
 if(daily.time.length!==n||daily.time.some((d,i)=>d!==new Date(first+i*86400000).toISOString().slice(0,10)))
   throw Error('Missing days')
 return models.map(model=>{
   const [wind,heat,rain,humidity]=variables.map((v,i)=>{
     const key=v+'_'+model,a=daily[key]
     return daily_units[key]===units[i]&&a?.length===n&&a.every(Number.isFinite)?a:null
   })
   const totals=[wind,heat,rain,rain,wind&&heat&&humidity&&rain].map(a=>a?0:null)
   for(let y=start;y<start+10;y++){
     let run=0
     const stats=[0,-Infinity,0,0,0]
     for(let i=(Date.UTC(y,0,1)-first)/86400000;i<(Date.UTC(y+1,0,1)-first)/86400000;i++){
       if(wind)stats[0]=Math.max(stats[0],wind[i])
       if(heat)stats[1]=Math.max(stats[1],heat[i])
       if(rain){
         stats[2]=Math.max(stats[2],rain[i])
         run=rain[i]<1?run+1:0
         stats[3]=Math.max(stats[3],run)
       }
       if(wind?.[i]>=30&&heat?.[i]>=30&&humidity?.[i]<=30&&rain?.[i]<1)stats[4]++
     }
     totals.forEach((v,i)=>{if(v!==null)totals[i]+=stats[i]/10})
   }
   return totals
 })
}
export function compare(a,b,i){
 const pairs=a.map((row,j)=>[row[i],b[j]?.[i],models[j]]).filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y))
 if(!pairs.length)return null
 if(pairs.length===1)return {past:pairs[0][0],future:pairs[0][1],model:pairs[0][2],count:1}
 const mean=k=>pairs.reduce((s,p)=>s+p[k],0)/pairs.length
 const deltas=pairs.map(([x,y])=>y-x)
 return {past:mean(0),future:mean(1),low:Math.min(...deltas),high:Math.max(...deltas),count:pairs.length}
}
export async function loadGrid(lat,lon){
 const periods=[]
 for(const start of [2000,2040]){
   const url=climateUrl(lat,lon,start)
   const response=await fetch(url,{signal:AbortSignal.timeout(24000)})
   if(!response.ok) throw Error('Climate API '+response.status)
   const data=await response.json()
   if(![data.latitude,data.longitude].every(Number.isFinite)||
     Math.abs(data.latitude-lat)>.3||Math.abs(data.longitude-lon)>.3)throw Error('Wrong cell')
   periods.push({cell:[data.latitude,data.longitude],values:summarize(data,start)})
 }
 if(periods[0].cell.join()!==periods[1].cell.join())throw Error('Cells differ')
 const values=periods.map(p=>p.values)
 if(![0,1,2,3,4].some(i=>compare(...values,i)))throw Error('No usable pairs')
 return {cell:periods[0].cell,periods:values,starts:[2000,2040],models,date:new Date().toISOString().slice(0,10)}
}
export function checkSample(grid){
 if(grid.starts?.join()!=='2000,2040'||grid.models?.join()!==models.join()||
    ![0,1,2,3,4].every(i=>compare(...grid.periods,i)?.count===2))throw Error('Incomplete snapshot')
 return grid
}


export const philly=['Philadelphia City Hall, PA',39.95258,-75.16358]
export const measures=[
 ['Hottest day','°C',35,'Check shade and cooling costs.'],
 ['Coldest night','°C',-10,'Check heating costs and pipe insulation.'],
 ['Wettest day','mm',60,'Check drainage and local flood maps.'],
 ['Longest dry spell','days',15,'Check water supply and local water rules.']
]
export function periods(year){
 return [0,5,10,15,20].map(offset=>{
   const target=year+offset
   // EC-Earth returned null throughout 2050 at City Hall.
   const end=offset?Math.min(2049,target+4):year-1
   return {offset,target,start:end-9,end,available:target<=2049}
 })
}
export function fitUrl(lat,lon,year){
 return 'https://climate-api.open-meteo.com/v1/climate?'+point(lat,lon)+
  '&models='+models.join(',')+'&daily=temperature_2m_max,temperature_2m_min,precipitation_sum'+
  '&start_date='+(year-10)+'-01-01&end_date=2049-12-31'
}
// One response keeps all years on the same cell. Store only annual extremes.
export function annual({daily,daily_units,latitude,longitude},year){
 const n=(Date.UTC(2050,0,1)-Date.UTC(year-10,0,1))/86400000
 if(daily.time.length!==n)throw Error('Incomplete calendar')
 const series=models.map(model=>['temperature_2m_max','temperature_2m_min','precipitation_sum'].map((v,j)=>{
   const key=v+'_'+model
   if(daily_units[key]!==measures[j][1]||daily[key]?.length!==n)throw Error('Invalid series')
   return daily[key]
 }))
 const years={}
 let i=0
 for(let y=year-10;y<=2049;y++){
   const stats=models.map(()=>[-Infinity,Infinity,0,0]),runs=models.map(()=>0)
   for(let t=Date.UTC(y,0,1);t<Date.UTC(y+1,0,1);t+=86400000,i++){
     if(daily.time[i]!==new Date(t).toISOString().slice(0,10))throw Error('Date gap')
     series.forEach(([high,low,rain],m)=>{
       const a=stats[m]
       if(![high[i],low[i],rain[i]].every(Number.isFinite)||high[i]<low[i]||rain[i]<0)
         throw Error('Missing or invalid day')
       a[0]=Math.max(a[0],high[i])
       a[1]=Math.min(a[1],low[i])
       a[2]=Math.max(a[2],rain[i])
       runs[m]=rain[i]<1?runs[m]+1:0
       a[3]=Math.max(a[3],runs[m])
     })
   }
   years[y]=stats
 }
 return {models,cell:[latitude,longitude],date:new Date().toISOString().slice(0,10),years}
}
export function validate(data,lat,lon,year){
 const {years,cell}=data
 if(data.models?.join()!==models.join()||cell?.length!==2||!cell.every(Number.isFinite)||
    Math.abs(cell[0]-lat)>.3||Math.abs(cell[1]-lon)>.3)throw Error('Wrong grid')
 for(let y=year-10;y<=2049;y++){
   if(years[y]?.length!==models.length||!years[y].every(a=>a.length===4&&a.every(Number.isFinite)&&
     a[0]>=a[1]&&a[2]>=0&&Number.isInteger(a[3])&&a[3]>=0&&a[3]<=366))throw Error('Incomplete grid')
 }
 return data
}
export const action=s=>s>=80?'Stay':s>=50?'Prepare':'Consider moving'
export function score(data,period,limits,weights){
 const total=weights.reduce((a,b)=>a+b,0)
 if(!period.available||!total||limits.length!==4||weights.length!==4||
    !limits.every(Number.isFinite)||!weights.every(x=>Number.isInteger(x)&&x>=0&&x<=3))return null
 const rows=[]
 for(let y=period.start;y<=period.end;y++){
   const pair=data.years[y]
   if(pair?.length!==2||pair.some(a=>a.length!==4||!a.every(Number.isFinite)))return null
   rows.push(pair)
 }
 const metrics=measures.map((_,i)=>{
   const byModel=models.map((_,m)=>{
     const values=rows.map(pair=>pair[m][i])
     const hits=values.filter(x=>i===1?x>=limits[i]:x<=limits[i]).length
     return {hits,mean:values.reduce((a,b)=>a+b,0)/10}
   })
   return {i,byModel,misses:20-byModel[0].hits-byModel[1].hits}
 })
 const scores=models.map((_,m)=>10*metrics.reduce((s,r)=>s+weights[r.i]*r.byModel[m].hits,0)/total)
 const value=(scores[0]+scores[1])/2
 const active=metrics.filter(r=>weights[r.i]).sort((a,b)=>weights[b.i]*b.misses-weights[a.i]*a.misses)
 const split=action(scores[0])!==action(scores[1])
 const frequent=active.some(r=>r.misses>=10)
 const plan=action(value)==='Stay'&&(split||frequent)?'Prepare':action(value)
 return {value,scores,active,split,frequent,plan}
}

// City Hall · rounded request 39.95, -75.16. Rebuild with annual() and fitUrl().
export const cityHall={"models":["EC_Earth3P_HR","MRI_AGCM3_2_S"],"cell":[40,-75.2],"date":"2026-12-28","years":{"2016":[[38.7,-15.2,43.96,14],[37.8,-13.6,73.17,23]],"2017":[[35.9,-18.9,81.08,19],[40.1,-14.4,49.98,16]],"2018":[[34.4,-15.3,44.53,24],[38.8,-11.1,70.32,10]],"2019":[[39.6,-15.3,51.39,12],[41,-12,56.25,31]],"2020":[[35.6,-14.8,48.79,11],[41.4,-15.8,89.29,17]],"2021":[[40.3,-10.4,48.8,14],[38.1,-10.3,57.71,19]],"2022":[[36.8,-13.1,54.45,14],[34.4,-11.1,35.29,20]],"2023":[[36.5,-7.3,45.88,14],[43.9,-14.6,76.35,15]],"2024":[[36.1,-9,62.96,12],[36.1,-16.6,66.08,12]],"2025":[[35.4,-15.7,65.5,15],[38.2,-10.4,70.17,16]],"2026":[[37.8,-18.7,54.39,16],[41.5,-12.6,66.76,18]],"2027":[[35.3,-11.1,33.79,15],[38.7,-15.7,77.3,16]],"2028":[[38.2,-15.1,40.81,15],[42.3,-10.7,75.86,13]],"2029":[[37,-17.2,44.89,15],[37.2,-14.3,52.26,24]],"2030":[[37.9,-11.9,65.86,14],[36.9,-12.9,95.61,30]],"2031":[[39.6,-14.9,42.73,16],[41.2,-14.1,59.4,14]],"2032":[[44.8,-17,36.03,15],[40.1,-12,46.21,18]],"2033":[[37.1,-9.5,48.17,22],[38.2,-10.9,78.54,17]],"2034":[[37.6,-6.3,106.49,33],[42.6,-9.1,65.48,16]],"2035":[[38.4,-11.5,76.69,18],[42.4,-8.9,58.21,20]],"2036":[[40.5,-7,55.68,22],[37.1,-12.1,45.71,15]],"2037":[[37.3,-11.4,63.6,17],[40.9,-10.2,44.69,20]],"2038":[[39.5,-8.2,49.82,11],[40,-12.5,59.98,18]],"2039":[[37.6,-8.6,69.1,12],[41.3,-11.1,59.28,23]],"2040":[[40.2,-11.1,48.15,22],[35.5,-13.6,106.92,18]],"2041":[[39.6,-11.8,73.82,20],[36.6,-10.7,125.64,11]],"2042":[[38.6,-11.6,50.32,17],[39.2,-12.9,55.15,23]],"2043":[[37.8,-8.4,39.31,34],[37.8,-14.5,59.88,18]],"2044":[[43,-9.4,48.2,15],[40.1,-12.6,61.46,23]],"2045":[[40.2,-8.3,63.39,15],[39,-11,75.83,13]],"2046":[[41.4,-11.3,41.81,42],[42.6,-8.3,72.14,20]],"2047":[[42.6,-17.3,54.98,18],[38,-16.8,126.36,13]],"2048":[[39.7,-4.8,39.99,20],[39.9,-9.8,65.46,13]],"2049":[[41.3,-8,49.59,26],[45.2,-9.4,58.25,21]]}}
