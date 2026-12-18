import assert from 'node:assert/strict'
import { browserSession } from './capture.mjs'
import { contains } from '../app/city.js'

// Replay the same centre-line inputs on the actual registered WASM walls. This
// controller test complements the real browser/key journey in walk.mjs.
await browserSession(async page=>{
  const results=await page.evaluate(()=>{
    const w=walk.physics
    const via=[
      [-418,145],[-407,147],[-191.5,118.2],[-72.9,40],[-41.8,-13.7],
      [-11.3,-19],[-14,7.4],[-10.7,-17.4],[12.5,-38.1],[33,-51],
      [44,-44.5],[160.7,-149.2],[176,-131],[185.3,-122],[254.5,-46.2],
      [257.7,-46],[334,-114.8],[346.1,-101.4],[358.99,-105.6],
    ]
    return [30,60,120].map(fps=>{
      let accumulator=0,steps=0,metres=0
      w.warp(...via[0])
      for(const [x,z] of via.slice(1)) {
        let frame=0
        const distance=()=>Math.hypot(x-w.east(),z-w.south())
        const budget=(distance()/10+3)*fps
        while(distance()>.55) {
          if(++frame>budget) return {fps,blocked:[w.east(),w.south()],aim:[x,z]}
          accumulator+=60/fps
          while(accumulator>=1 && distance()>.55) {
            const a=w.east(),b=w.south()
            w.tick(x-a,z-b,2,false,false,2)
            metres+=Math.hypot(a-w.east(),b-w.south())
            steps++;accumulator--
          }
        }
      }
      return {fps,steps,metres,arrival:[w.east(),w.south()]}
    })
  })
  console.log(results)
  for(const r of results) {
    assert.ok(!r.blocked && r.metres>850)
    assert.equal(r.steps,results[0].steps)
    assert.deepEqual(r.arrival,results[0].arrival)
  }

  // Ride an accelerated round trip, including the spur and both reversals.
  const ride=await page.evaluate(()=>{
    const {game}=walk,{tram,p}=game
    game.warp(38)
    p.x=tram.stops[0].x-14
    p.z=tram.stops[0].z
    tram.update(0)
    const call=tram.prompt
    tram.toggle()
    tram.update(.1)
    const board=tram.prompt
    tram.toggle()
    tram.update(.1)
    let maxStep=0,maxTurn=0,moving=false
    const arrivals=[]
    for(let i=0;tram.riding && i<11000 && arrivals.length<10;i++) {
      const {x,z,yaw}=p
      tram.update(.1)
      maxStep=Math.max(maxStep,Math.hypot(x-p.x,z-p.z))
      maxTurn=Math.max(maxTurn,Math.abs(p.yaw-yaw))
      if(tram.speed>0) moving=true
      else if(moving) {
        moving=false
        arrivals.push(tram.stops.findIndex(s=>Math.hypot(s.x-tram.position.x,s.z-tram.position.z)<.05))
      }
    }
    // The east side of the track passes inside a footprint at the mine.
    const mine=tram.stops[0]
    for(let i=0;i<200 && Math.hypot(tram.position.x-mine.x,tram.position.z-mine.z)<15;i++) tram.update(.1)
    tram.toggle()
    const wall=game.data.buildings.find(b=>b.id==='w276152471').points
    return {call,board,arrivals,maxStep,maxTurn,wall,exit:[p.x,p.z],riding:tram.riding}
  })
  assert.match(ride.call,/Call heritage tram/)
  assert.match(ride.board,/Board tram/)
  assert.deepEqual(ride.arrivals,[1,2,3,4,5,4,3,2,1,0])
  assert.ok(ride.maxStep<2 && ride.maxTurn<.5,`Seat jumped ${ride.maxStep} m or turned ${ride.maxTurn} radians`)
  assert.ok(!ride.riding && !contains(ride.wall,...ride.exit),'Exit must be outside the mine building')
  console.log('Six-stop tram round trip and mine exit passed')
})
