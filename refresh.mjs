import {locations,loadGrid,checkSample} from './public/grid.mjs'
import {writeFileSync,renameSync} from 'node:fs'
import {setTimeout as pause} from 'node:timers/promises'
const samples={}
for(const [name,lat,lon] of locations){
 let grid
 try{grid=await loadGrid(lat,lon)}
 catch(error){
   if(!error.message.endsWith('429'))throw error
   await pause(70000)
   grid=await loadGrid(lat,lon)
 }
 samples[[lat,lon]]=checkSample(grid)
 console.log(name,grid.cell,'both periods complete')
 if(name!==locations.at(-1)[0])await pause(70000)
}
writeFileSync('samples.tmp',JSON.stringify(samples,null,2)+'\n',{flag:'wx'})
renameSync('samples.tmp','public/samples.json')
