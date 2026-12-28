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
