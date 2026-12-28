// All data live on their original time axes. No sea or rank adjustments.
export function checkData(d){
 const grid=(a,size,valid)=>Array.isArray(a)&&a.length===size&&a.every(x=>x===null||valid(x))
 if(d?.version!==1||d.seasons?.length!==4||!d.seasons.every(a=>grid(a,2592,Number.isFinite))||
    !grid(d.hot,259200,x=>Number.isInteger(x)&&x>=0&&x<=480)||
    !d.tracks||!Object.entries(d.tracks).every(([k,x])=>Number.isInteger(+k)&&k>=0&&k<2592&&Number.isInteger(x)&&x>0)||
    !d.regions?.length||!d.monsoons?.length)throw Error('Incomplete hazard data')
 return d
}

function inside(ring,x,y){
 let hit=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [a,b]=ring[i],[c,d]=ring[j]
   if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
 }
 return hit
}

// Include holes and individual parts of date-line split polygons.
export function region(rows,x,y){
 const matches=rows.filter(([,,[w,s,e,n],rings])=>x>=w&&x<=e&&y>=s&&y<=n&&
   inside(rings[0],x,y)&&!rings.slice(1).some(h=>inside(h,x,y)))
 if(new Set(matches.map(m=>m[0])).size===1)return matches[0]
}

export function lookup(data,{lat,lon}){
 if(!data||![lat,lon].every(Number.isFinite)||Math.abs(lat)>=90||Math.abs(lon)>180)return null
 const x=lon===180?-180:lon
 const cell=step=>Math.floor((lat+90)/step)*(360/step)+Math.floor((x+180)/step)
 const i=cell(5),[code,label]=region(data.regions,x,lat)||[]
 const [monsoon]=region(data.monsoons,x,lat)||[]
 const [winter,summer]=[0,1].map(j=>{
   const pair=[data.seasons[j][i],data.seasons[j+2][i]]
   return pair.every(Number.isFinite)?pair:null
 })
 return {code,label:label?.replaceAll('-',' ').replaceAll('.','. ').replace('&',' & '),
  monsoon,cell:i,west:i%72*5-180,south:Math.floor(i/72)*5-90,
  djf:winter,jja:summer,hot:data.hot[cell(.5)]??null,storms:data.tracks[i]??null}
}

const monsoons={
 WAfriM:'West African monsoon · −29.07%',
 SAsiaM:'Indian summer monsoon · −18.76%',
 EAsiaM:'East Asian summer monsoon · −3.78%',
 SAmerM:'South American monsoon · generally wetter, with seasonal differences'
}
export function effects(site,mode){
 const {code,monsoon}=site||{}
 const inArea=(...ids)=>ids.includes(code)
 const basin=({SAsiaM:'SAS',WAfriM:'WAF',EAsiaM:'EAS',SAmerM:'SAM'})[monsoon]===code?monsoon:null
 const europe=inArea('NEU','WCE','MED')
 const fire=inArea('MED','NSA','SAM','NES','SWS')?'More fire weather · high confidence':
   inArea('WSAF','ESAF','SAH','WAF')?'Drier conditions and fire weather in parts of northern, western and southern Africa':
   inArea('WNA')?'More days with dry forest fuels in the western US · 2000–2015':
   inArea('NAU','CAU','EAU','SAU')?'More fire weather in parts of Australia by 2050 under RCP4.5 or higher':null
 const flood=code==='WCE'?'More river and rain floods · high confidence':
   inArea('NEU','EEU')?'More rain floods · high confidence':
   code==='MED'?'More rain floods · medium confidence':
   inArea('SAM','SES')?'More river flooding · medium confidence':
   inArea('NWN','NEN','WNA','CNA','ENA')?'River floods projected to increase across much of North America · medium confidence':
   inArea('SAS','EAS','SEA','TIB','ECA','WCA')?'River floods projected to increase across much of Asia · medium confidence':
   inArea('WAF','CAF','NEAF','SEAF','WSAF','ESAF','MDG')?'Heavier rain can drive flooding across much of Africa · high confidence':null
 const ice=code==='GIC'?'Greenland ice sheet · about 264 Gt lost per year':
   inArea('EAN','WAN')?'Antarctic ice sheet · about 135 Gt lost per year':null
 const common={fire,flood,ice}
 const east=inArea('NEN','ENA','NAO')
 if(mode==='weak')return {...common,
   temperature:europe?'European land · most areas still warmer than 1850–1899 by 2091–2100. Northern winter shows the largest response and model spread. Ireland and Britain could cool.':null,
   rain:code==='WAF'?'Less summer rain possible in the Sahel':
    code==='SAS'?'Less summer rain possible across South Asia':null,
   coast:east?'Extra sea rise possible along northeast North America’s Atlantic shore':null}
 if(mode==='off')return {...common,
   rain:monsoons[basin]??(europe?'Less European rain annually and in April–September in CESM':null),
   coast:inArea('ENA','NAO','NEU','WCE')?'US Atlantic coast and North Sea · water piles up in collapse experiments. Local rise unknown.':null}
 return common
}

// Filters select evidence, never relative safety. Keep the original rank.
export function included(site,mode,key){
 if(!key)return true
 if(!site)return false
 if(key==='hot'||key==='storms')return Number.isFinite(site[key])
 if(key==='seasons')return mode==='off'&&!!site.djf&&!!site.jja
 return Boolean(effects(site,mode)[key])
}
