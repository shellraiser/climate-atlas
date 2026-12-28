import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {compare,locations} from './public/grid.mjs'
import {format} from './public/model.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const server=createServer((req,res)=>{
 const name=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^[a-z]+\.(html|css|mjs|json|bin)$/.test(name)){res.writeHead(404).end();return}
 const mime={html:'text/html',css:'text/css',mjs:'text/javascript',json:'application/json',bin:'application/octet-stream'}
 res.setHeader('Content-Type',mime[name.split('.')[1]]+'; charset=utf-8')
 res.end(readFileSync('public/'+name))
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url=process.env.SITE_URL||'http://127.0.0.1:'+server.address().port+'/'
const args=process.argv.includes('--isolated')?['--no-sandbox']:[]
if(process.env.HOME_MAP)args.push('--host-resolver-rules='+process.env.HOME_MAP)
const browser=await chromium.launch({channel:'chrome',args})
const page=await browser.newPage({viewport:{width:1376,height:990}})
const errors=[]
let queries=0
page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
page.on('request',r=>{if(r.url().startsWith('https://photon.'))queries++})
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,110))})
const click=s=>page.click(s)
const read=id=>page.textContent('#'+id)
const ready=async()=>{
 await page.waitForTimeout(350)
 await page.waitForFunction(()=>document.querySelector('#grid').textContent&&
   !document.querySelector('#imagery').textContent.startsWith('Loading'))
 console.log(await read('place'),await read('ground'),await read('finding'),await read('grid'),await read('imagery'))
 assert.equal(await read('imagery'),'')
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
}
async function shot(name){
 if(!process.argv.includes('--screenshots'))return
 mkdirSync('evidence',{recursive:true})
 await page.evaluate(()=>scrollTo(0,0))
 await page.screenshot({path:'evidence/'+name+'.png'})
}
const ink=()=>page.evaluate(()=>{
 const c=document.getElementById('water')
 const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
 let n=0
 for(let i=0;i<data.length;i+=4)if(data[i+3]&&data[i]===0)n++
 return n
})
try{
 await page.goto(url)
 await ready()
 await page.selectOption('#layer','US aerial')
 await ready()
 await shot('liberty')
 if(process.argv.includes('--preview'))process.exitCode=0
 else{
 const base=await ink()
 assert.match(await read('gauge'),/The Battery.*4.72 mm/)
 const box=await page.locator('#path').boundingBox()
 await page.mouse.move(box.x+box.width/3,box.y+box.height/2)
 await page.mouse.down()
 await page.mouse.move(box.x+box.width-3,box.y+box.height/2,{steps:10})
 await page.mouse.up()
 assert.equal(await read('level'),'+70.00 m')
 await page.press('#path','Home')
 assert.equal(await read('level'),'+0.38 m')
 await page.press('#path','End')
 await page.waitForTimeout(400)
 const raised=await ink()
 console.log('Blue pixels',base,raised)
 assert.ok(base>0&&raised>base)
 assert.equal(await read('level'),'+70.00 m')
 await page.selectOption('#units','US')
 assert.equal(await read('level'),'+229.66 ft')
 await page.press('#path','ArrowLeft')
 assert.match(await read('note'),/Low confidence/)
 await click('[value="0"]')
 assert.equal(await read('level'),'+0.00 ft')
 await page.selectOption('#units','Metric')
 await click('[value="2050"]')
 assert.equal(await read('level'),'+0.23 m')
 await click('#custom')
 await page.press('#surge','End')
 assert.equal(await read('level'),'+17.00 m')
 await click('[value="0"]')
 const samples=JSON.parse(readFileSync('public/samples.json'))
 for(const [i,[name,lat,lon]] of locations.entries()){
   await page.getByRole('button',{name,exact:true}).click()
   await ready()
   const grid=samples[[lat,lon]]
   const values=await page.locator('article b').allTextContents()
   for(let j=0;j<5;j++){
     const {future,past}=compare(...grid.periods,j),d=future-past
     const fmt=format(false)
     const string=j===0?fmt.wind(d):j===1?fmt.temp(d,true):j===2?fmt.rain(d):d.toFixed(1)+' days'
     assert.equal(values[j],(d>0?'+':'')+string)
   }
   if(i===1)assert.ok(parseFloat(await read('ground'))>1500)
   if(i===2){
     assert.ok(parseFloat(await read('ground'))<0)
     assert.match(await read('finding'),/No ocean path/)
   }
 }
 await page.setViewportSize({width:390,height:1040})
 await click('[value="2100"]')
 await ready()
 await shot('venice')
 await page.press('#quickPath','End')
 assert.equal(await read('level'),'+70.00 m')
 await page.press('#quickPath','Home')
 assert.equal(await read('level'),'+0.38 m')
 await page.fill('#query','99, 199')
 await page.press('#query','Enter')
 assert.match(await read('matches'),/latitude/)
 assert.equal(queries,0)
 for(const address of ['350 5th Avenue, New York, NY 10118','1600 Pennsylvania Avenue NW, Washington DC']){
   const before=queries
   await page.fill('#query',address)
   assert.equal(queries,before)
   await page.press('#query','Enter')
   await page.locator('#matches button').first().click({timeout:13000})
   await ready()
   assert.ok((await read('place')).includes(address.split(' ')[0]+' '))
   assert.equal(queries,before+1)
 }
 if(process.argv.includes('--live-grid')){
   await click('#load')
   await page.waitForFunction(()=>!document.querySelector('#load').disabled,null,{timeout:55000})
   console.log(await read('status'),await page.locator('article b').allTextContents())
   assert.match(await read('status'),/Fetched/)
   assert.ok(!(await read('signals')).includes('Unknown'))
   await click('#air')
   await page.waitForFunction(()=>!document.querySelector('#air').disabled)
   console.log(await read('aq'))
   assert.match(await read('aq'),/US AQI/)
 }
 const pos=await read('coords')
 await page.press('#water','ArrowRight')
 assert.notEqual(await read('coords'),pos)
 await page.route('https://photon.komoot.io/**',r=>r.fulfill({json:{features:[]}}))
 await page.press('#query','Enter')
 await page.waitForFunction(()=>document.querySelector('#matches').textContent.startsWith('No matches'))
 await page.route('https://s3.amazonaws.com/**',r=>r.abort())
 await page.route('https://climate-api.open-meteo.com/**',r=>r.abort())
 await page.fill('#query','-33.8568,151.2153')
 await page.press('#query','Enter')
 await ready()
 assert.equal(await read('ground'),'Unknown')
 await click('#load')
 await page.waitForFunction(()=>!document.querySelector('#load').disabled)
 assert.match(await read('status'),/No complete/)
 await page.unroute('https://climate-api.open-meteo.com/**')
 await page.route('https://climate-api.open-meteo.com/**',r=>{
   const start=Number(new URL(r.request().url()).searchParams.get('start_date').slice(0,4))
   const time=Array.from({length:3653},(_,i)=>new Date(Date.UTC(start,0,i+1)).toISOString().slice(0,10))
   const key='wind_speed_10m_max_MRI_AGCM3_2_S'
   return r.fulfill({json:{latitude:-33.86,longitude:151.22,daily:{time,[key]:time.map(()=>start===2000?20:22)},daily_units:{[key]:'km/h'}}})
 })
 await click('#load')
 await page.waitForFunction(()=>!document.querySelector('#load').disabled)
 const first=await page.locator('article').first().textContent()
 assert.match(first,/\+2.0 km\/h.*Single model · MRI_AGCM3_2_S/)
 assert.doesNotMatch(first,/Two models|changes/)
 assert.equal((await page.locator('article b').allTextContents()).filter(v=>v==='Unknown').length,4)
 assert.deepEqual(errors,[])
 console.log('PASS browser')
 }
}finally{await browser.close();server.close()}
