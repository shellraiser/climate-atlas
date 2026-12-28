import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {checkData,lookup,effects,included,region} from './public/risks.mjs'
const d=checkData(JSON.parse(gunzipSync(readFileSync(new URL('./public/risks.bin',import.meta.url)))))
const at=(lat,lon)=>lookup(d,{lat,lon})

test('global grid and missing data',()=>{
 assert.equal(d.hot.filter(Number.isFinite).length,67420)
 assert.equal(Object.keys(d.tracks).length,339)
 assert.equal(at(0,0).hot,null)
 assert.equal(at(0,0).storms,null)
 assert.equal(at(14.6,121).storms,27)
 assert.equal(at(51.5,-.1).hot,24)
 assert.equal(included({hot:0},'base','hot'),true)
 assert.equal(included(at(0,0),'off','hot'),false)
 assert.equal(included(null,'base','storms'),false)
 assert.throws(()=>checkData({...d,seasons:d.seasons.slice(1)}))
 assert.throws(()=>checkData({...d,hot:[0]}))
})
test('date line, bounds, hole and boundary',()=>{
 assert.deepEqual(at(12,180),at(12,-180))
 assert.equal(at(91,0),null)
 assert.equal(at(NaN,0),null)
 assert.equal(at(0,-.01).west,-5)
 assert.equal(at(0,0).west,0)
 const ring=n=>[[-n,-n],[n,-n],[n,n],[-n,n],[-n,-n]]
 const parts=[['A','Example',[-2,-2,2,2],[ring(2),ring(1)]]]
 assert.equal(region(parts,0,0),undefined)
 assert.equal(region(parts,1.5,0)[0],'A')
})
test('model worlds stay separate',()=>{
 const s=at(51.5,-.1)
 assert.deepEqual(s.djf,[8.9,.7])
 assert.deepEqual(s.jja,[19.2,13.7])
 assert.equal(included(s,'base','seasons'),false)
 assert.equal(included(s,'weak','seasons'),false)
 assert.equal(included(s,'off','seasons'),true)
 assert.equal(effects(s,'base').temperature,undefined)
 assert.match(effects(s,'weak').temperature,/winter/)
 assert.equal(effects(at(40.69,-74.04),'base').coast,undefined)
 assert.match(effects(at(40.69,-74.04),'off').coast,/Local rise unknown/)
 const data={...d,seasons:d.seasons.map(a=>a.slice())}
 data.seasons[2][s.cell]=null
 assert.equal(lookup(data,{lat:51.5,lon:-.1}).djf,null)
})
test('regional coverage does not transfer Indian statistics to Manila',()=>{
 assert.match(effects(at(19.1,72.9),'off').rain,/Indian summer/)
 assert.match(effects(at(12,-8),'off').rain,/West African/)
 assert.equal(effects(at(14.6,121),'off').rain,null)
 assert.match(effects(at(37,-5),'base').fire,/fire weather/)
 assert.match(effects(at(48.9,2.35),'base').flood,/flood/)
 assert.match(effects(at(-80,20),'base').ice,/Antarctic/)
})
