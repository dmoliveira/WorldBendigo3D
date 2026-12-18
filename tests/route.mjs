import assert from 'node:assert/strict'
import { browserSession } from './capture.mjs'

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
})
