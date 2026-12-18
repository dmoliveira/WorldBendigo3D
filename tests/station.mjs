import assert from 'node:assert/strict'
import { browserSession, mobile } from './capture.mjs'

await browserSession(async (page,capture)=>{
  const press=selector=>mobile?page.tap(selector):page.click(selector)
  await press('#map')
  await page.fill('#find','Railway Station')
  await press('[data-site="46"]')
  const link=await page.locator('.source-map').getAttribute('href')
  assert.equal(link,'https://www.openstreetmap.org/node/2345142628')
  await press('#travel')
  await page.locator('#interact').filter({hasText:'Bendigo Railway Station'}).waitFor()
  await capture('station')

  // Check the lower-level barrier with real input, facing the tracks.
  let release
  if(mobile) {
    const touch=await page.context().newCDPSession(page)
    const {x,y}=await page.locator('#stick').boundingBox()
    const send=(type,d)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x+54,y:y+d}]:[]})
    await send('touchStart',54)
    await send('touchMove',6)
    release=()=>send('touchEnd')
  } else {
    await page.keyboard.down('w')
    release=()=>page.keyboard.up('w')
  }
  await page.waitForFunction(()=>walk.game.walked>6.5)
  await release()
  const results=await page.evaluate(()=>{
    const {game,physics:w}=walk,{x,z}=game.data.station
    const c=Math.cos(-.733),s=Math.sin(-.733)
    const local=()=>[(w.east()-x)*c+(w.south()-z)*s,-(w.east()-x)*s+(w.south()-z)*c,w.floor_height()]
    const point=([u,v])=>[x+u*c-v*s,z+u*s+v*c]
    const edge=local()
    // Follow Platform 2 past the old bridge, up the steps and across the
    // modern span to Platform 1. Also pass beneath that same span at grade.
    const steps=[[-47,10.15],[45,10.2],[48,14.8],[59,16.2],[78,16.2],[78,0],[78,-14.8],
      [61.8,-14.8],[61.8,-8.9],[-50,-8.9]]
    const ramps=[[47,17],[49.9,17.1],[85.6,23.1],[106.4,24],[108.5,23.8],[108.4,22.3],
      [78,14.78],[78,0],[78,-13.05],[124.1,-13],[124.2,-10.7],[83.5,-10.6],[81,-10.6]]
    const lattice=[[8,-34],[7.98,-22.98],[8,-11.84],[8.1,0],[8.23,18.52],[8.23,30]]
    // Use the actual ticket corridor, road crossings and Discovery forecourt
    // footways. An invented straight line could miss an obstructed crossing.
    const way=id=>game.data.roads.find(r=>r.id===id).points.map(([a,b])=>[(a-x)*c+(b-z)*s,-(a-x)*s+(b-z)*c])
    const forecourt=[[-33.1,-8.9],...way('w1200707898').reverse(),way('w1127367150')[0],
      ...way('w1020218517').reverse(),...way('w1020218515').reverse(),way('w1299034451')[1],
      ...way('w1299034450').slice(0,2)]
    function follow(via) {
      w.warp(...point(via[0]))
      let peak=0,length=0
      for(const target of via.slice(1)) {
        const [a,b]=point(target)
        const distance=()=>Math.hypot(a-w.east(),b-w.south())
        const ticks=80+Math.ceil(distance()*22)
        for(let i=0;i<ticks && distance()>.1;i++) {
          const u=w.east(),v=w.south()
          w.tick(a-u,b-v,0,false,false,2)
          peak=Math.max(peak,w.floor_height())
          length+=Math.hypot(w.east()-u,w.south()-v)
        }
        for(let j=0;j<10;j++) w.tick(0,0,0,false,false,2)
        if(distance()>.17) return {blocked:local(),target}
        if(target[1]===0 && w.floor_height()<18) return {belowBridge:local()}
      }
      return {peak,length,finish:local()}
    }
    const runs=[steps,steps.toReversed(),ramps,ramps.toReversed(),lattice,lattice.toReversed(),
      [[34,10.25],[90,10.25]],[[91,-8.5],[39,-8.5]],[[4.24,32],[4.24,10.2]]].map(follow)
    const street=[forecourt,forecourt.toReversed()].map(follow)
    const lookout=follow(steps.slice(0,6))
    game.p.y=w.floor_height()+1.67
    game.p.yaw=Math.atan2(-c,s)
    game.p.pitch=-.18
    return {edge,runs,lookout,street}
  })
  const {edge,runs,lookout}=results
  assert.ok(edge[1]>8.5 && edge[1]<9,`Missed platform edge: ${edge}`)
  for(const [i,r] of runs.entries()) {
    assert.ok(r.finish,JSON.stringify(results))
    assert.ok(Math.abs(r.finish[2]-12.9)<.06)
    assert.ok(i<6?r.peak>18:r.peak<13,`Unexpected level ${r.peak}`)
  }
  assert.ok(lookout.finish[2]>18)
  for(const route of results.street) assert.ok(route.finish && route.length>80,JSON.stringify(route))
  console.log('Platform 1 ↔ ticket hall ↔ Railway Place ↔ Discovery forecourt passed')
  await capture('station-bridge')
  console.log('Railway Station: platform edge, stairs, switchback ramps, lattice bridge and ground-level passages passed',runs.map(r=>Math.round(r.length)))

  // Walk from one lift to the other across the deck with the normal camera
  // and input loop. Returning to ground must face out onto the other platform.
  if(!mobile) await page.setViewportSize({width:850,height:520})
  await page.evaluate(()=>{
    const {physics:w,game}=walk,{x,z}=game.data.station
    const c=Math.cos(-.733),s=Math.sin(-.733)
    w.warp(x+72.5*c-13.17*s,z+72.5*s+13.17*c)
    game.p.y=w.floor_height()+1.67
  })
  // The fixed-step loop caps catch-up at 150 ms per frame. This 25 m walk
  // needs at least 52 frames, even on software WebGL under load.
  const prompt=text=>page.locator('#interact').filter({hasText:text}).waitFor({timeout:75000})
  await prompt('Take lift to footbridge')
  await press('#interact')
  await prompt('Take lift to Platform 2')
  assert.ok(await page.evaluate(()=>walk.game.p.y>19.8))
  await page.keyboard.down('w')
  await prompt('Take lift to Platform 1')
  await page.keyboard.up('w')
  await press('#interact')
  await prompt('Take lift to footbridge')
  assert.ok(await page.evaluate(()=>Math.abs(walk.game.p.y-14.57)<.05))
  console.log('Platform 2 lift → deck → Platform 1 lift passed')
})
