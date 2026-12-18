import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { browserSession } from './capture.mjs'
import { contains, localData, project } from '../app/city.js'

const load=async path=>JSON.parse(await readFile(path))
const data=localData(await load('public/atlas/data/city.geojson'),await load('public/map/infill.json'))
const original=Object.keys(await load('public/atlas/data/sites.json'))
await browserSession(async page=>{
  await page.setViewportSize({width:760,height:500})
  assert.equal(await page.evaluate(()=>walk.game.data.buildings.length),data.buildings.length)
  const sites=await page.evaluate(()=>walk.game.sites)
  assert.deepEqual(sites.map(s=>s.id),[...original,'study:H1334','study:H0793','n2345142628','w563005828'])
  for(const s of sites) {
    const [x,z]=project([s.lon,s.lat])
    assert.ok(Math.hypot(x-s.x,z-s.z)<.02,`${s.name} pin moved away from its coordinates`)
    if(s.id.startsWith('study:') || s.id==='w563005828') {
      assert.ok(contains(data.buildings.find(b=>b.id===s.id).points,x,z),`${s.name} pin outside plan`)
    }
    if(s.id==='n2345142628') assert.ok(contains(data.platforms.get('w222236253'),...s.spawn),'Station arrival off Platform 2')
    // This also catches spawns deep inside an outline where there is no
    // collision response. Town Hall has an open porch inside its OSM roof.
    const inside=data.buildings.filter(b=>b.p.building!=='roof' && contains(b.points,...s.spawn))
    assert.deepEqual(inside.map(b=>b.id),s.i===11?[s.id]:[],`${s.name} approach`)
  }
  const results=await page.evaluate(async()=>{
    const {physics:w,game}=walk
    const arrivals=[]
    for(const s of game.sites) {
      document.querySelector('#map').click()
      document.querySelector(`[data-site="${s.i}"]`).click()
      const url=document.querySelector('.source-map').href
      document.querySelector('#travel').click()
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const [x,z,u,v]=s.spawn
      arrivals.push({url,drift:Math.hypot(w.east()-x,w.south()-z),
        location:document.querySelector('#location').textContent,
        prompt:document.querySelector('#interact span').textContent,
        facing:Math.cos(game.p.yaw-Math.atan2(u-x,z-v))})
    }
    return arrivals
  })
  for(const [i,s] of sites.entries()) {
    const r=results[i]
    assert.ok(r.drift<.002,`${s.name} moved ${r.drift} m without input`)
    assert.equal(r.location,s.name)
    assert.ok(r.facing>.97,`Not facing ${s.name}`)
    if(s.tram) assert.match(r.prompt,/Call heritage tram|Board tram/)
    else if(i===11) assert.equal(r.prompt,'Open Town Hall doors')
    else assert.ok(r.prompt.endsWith(s.name),`${s.name}: ${r.prompt}`)
    assert.equal(new URL(r.url).hostname,'www.openstreetmap.org')
    if(s.id.startsWith('study:')) {
      const params=new URL(r.url).searchParams
      assert.ok(Math.abs(Number(params.get('mlat'))-s.lat)<1e-6)
      assert.ok(Math.abs(Number(params.get('mlon'))-s.lon)<1e-6)
    } else assert.ok(r.url.endsWith('/'+s.id.slice(1).split('_')[0]))
  }
  console.log(`${sites.length} map destinations: source, heading, prompt and spawn clearance passed`)

  // Select the adjacent outline via the canvas, not its list entry.
  await page.setViewportSize({width:1080,height:730})
  await page.click('#map')
  await page.click('#buildings')
  await page.click('[data-example="study:H0119"]')
  const canvas=await page.locator('#overview').boundingBox()
  await page.mouse.click(canvas.x+canvas.width*(.5-24.05/185),canvas.y+canvas.height/2-canvas.width*12.05/185)
  assert.match(await page.locator('#building-info').innerText(),/study:H1334/)
  await page.click('#building-info button')
  await page.click('#travel')
  await page.locator('#interact').filter({hasText:'Engine Room'}).waitFor()
  console.log('The Capital → neighbouring plan → Engine Room arrival passed')

  // Drive the entry axes, the crossing on w1075234573 and the centre line
  // of ms:72005. Colliders on the landing or pavilion would cut these short.
  const paths=await page.evaluate(()=>{
    const {physics:w,game}=walk
    return [
      [game.sites[15].spawn,133],[game.sites[16].spawn,125],
      [[168.3,-626.3,193,-630.4],75],[[414.86,-522.33,419.1,-531.15],58],
    ].map(([[x,z,u,v],ticks])=>{
      w.warp(x,z)
      const base=w.elevation(x,z)
      const run=(a,b)=>{
        for(let j=0;j<ticks;j++) w.tick(a,b,2,false,false,3)
        for(let j=0;j<15;j++) w.tick(0,0,0,false,false,3)
      }
      run(u-x,v-z)
      const length=Math.hypot(w.east()-x,w.south()-z)
      const rise=w.elevation(w.east(),w.south())-base
      run(x-u,z-v)
      return {length,rise,back:Math.hypot(w.east()-x,w.south()-z)}
    })
  })
  assert.ok(paths[0].length>35 && paths[0].back<.5,JSON.stringify(paths[0]))
  assert.ok(paths[1].length>33 && paths[1].rise>3.5 && paths[1].back<.5,JSON.stringify(paths[1]))
  assert.ok(paths[2].length>19 && paths[2].back<.5,JSON.stringify(paths[2]))
  assert.ok(paths[3].length>14 && paths[3].back<.5,JSON.stringify(paths[3]))
  console.log('Yi Yuan bridge and pavilion, Ulumbarra steps and landing passable both ways')
})
