import { base } from './geometry.js'
import { contains } from './city.js'
import { notes } from './notes.js'

// Site indices follow the recorded handoff order. Some graph anchors were
// inside a footprint, on the water, or on the wrong side of the landmark.
export const trail = [0,1,2,8,10,11,4,18]
export const stories = {
  0: ['Cathedral Hill','Look up at the crossing spire. Its cross reaches 86.64 metres above the cathedral floor. The two smaller lanterns frame the west end, and the nave runs for nearly 76 metres.'],
  1: ['Charing Cross','Designed by William Vahland, Alexandra Fountain opened in 1881. Look for the four figures below the bowl, then follow the tram wires up Pall Mall towards the clock tower.'],
  2: ['Rosalind Park','This stretch of greenery follows Bendigo Creek. From the Queen Victoria monument you can trace the paths uphill towards the lookout and the arts precinct on View Street.'],
  4: ['View Street','The gallery sits on the slope between View Street and Rosalind Park. This study shows an earlier frontage, before the redevelopment that began in 2026.'],
  8: ['Pall Mall','Above the former post office, the clock tower marks the centre of the civic streetscape. Look across the tram tracks to spot the deep verandahs of the Shamrock.'],
  10:['Pall Mall','Charles and Diana appeared on the Shamrock balcony during their 1983 visit. The verandah overlooks Pall Mall. The precise bay is uncertain.'],
  11:['Hargreaves Street','An ornate civic hall stands behind the library. Try the double doors. The room uses the venue guide’s 21.5 × 18.3 metre dimensions; the entrance, finishes and layout are an interpretation.'],
  18:['Lake Weeroona','Two islands interrupt the water here. Follow the western shore parallel to the tramway, or enable the fictional swim mode in Settings. The water depth is invented for this walk.'],
}
const poses = {
  0:[-418,145,-374,49,26], 1:[-14,7.4,0,0,3.12], 2:[33,-51,43.52,-68.52,3.5],
  3:[-70,-346], 4:[-163,-206], 7:[-204,-7], 8:[180,-108,159,-171,15],
  9:[223,-177], 10:[154,-120,200,-122,8], 11:[358.99,-105.6,361,-103.6,1.48],
  13:[260,-286], 18:[1025,-1198,1168,-1410,-16], 24:[411,-82], 39:[40,-27],
  38:[-750,631],40:[950,-601],41:[1011,-1186],42:[953,-1532],43:[1154,-2099],
}

export async function places(data) {
  const file=await (await fetch(base+'atlas/data/sites.json')).json()
  return Object.entries(file).map(([id,p],i)=>{
    const [a,b,tx=p.x,tz=p.z,aim=i>=38?1.8:4]=poses[i] || [p.view[0],p.view[2]]
    let x=a,z=b
    if (!poses[i]) for(let k=1;k<=130;k++) {
      if(!data.buildings.some(o=>contains(o.points,x,z)) && !contains(data.lake[0],x,z)) break
      x=a+Math.cos(k*2.4)*k*.4
      z=b+Math.sin(k*2.4)*k*.4
    }
    const tramNote='This stop is part of the six-stop heritage ride. Stand near the rails, call the tram and board when the doors open. You can step off at any point.'
    return {id,i,...p,spawn:[x,z,tx,tz,aim],district:stories[i]?.[0] || (i>=38?'Heritage tram':'Bendigo'),
      note:stories[i]?.[1] || notes[i] || (i>=38 ? tramNote : '')}
  })
}

export function distance(s,x,z) {
  return Math.hypot(s.spawn[0]-x,s.spawn[1]-z)
}
export function near(s,x,z) {
  return distance(s,x,z)<(s.i===0?55:20) || (s.i!==18 && s.i!==2 && Math.hypot(s.x-x,s.z-z)<(s.i===0?57:35))
}

export function cartography(data,sites) {
  const extent=3800,scale=3072/extent, sheet=document.createElement('canvas')
  sheet.width=sheet.height=3072
  const c=sheet.getContext('2d')
  c.fillStyle='#e6d5b4'
  c.fillRect(0,0,sheet.width,sheet.height)
  c.scale(scale,scale)
  c.translate(1440,2800)
  function path(line) {
    c.beginPath()
    for(const [x,z] of line) c.lineTo(x,z)
  }
  for(const [polys,fill] of [[data.parks,'#8eab7b'],[data.lake,'#75a5aa'],[data.buildings.map(b=>b.points),'#beaa8d']]) {
    c.fillStyle=fill
    for(const line of polys) {path(line);c.fill()}
  }
  c.lineCap='round'
  for(const edge of [true,false]) for(const {p,points} of data.roads) {
    const wide=['trunk','primary','secondary'].includes(p.highway)
    const thin=['path','footway','steps','cycleway'].includes(p.highway)
    c.lineWidth=(wide?11:thin?2.8:6)+(edge?1.9:0)
    c.strokeStyle=edge?'#ac9978':thin?'#eee3c7':'#fff7e2'
    path(points);c.stroke()
  }
  c.setLineDash([4,3]);c.lineWidth=1.9;c.strokeStyle='#925e43'
  for(const line of data.rails.values()){path(line);c.stroke()}
  function paint(canvas,p,range,center,visited,goal,tram) {
    const ctx=canvas.getContext('2d'),{width:w,height:h}=canvas,zoom=w/range
    const [cx,cz]=center
    const pt=(x,z)=>[(x-cx)*zoom+w/2,(z-cz)*zoom+h/2]
    ctx.fillStyle='#e6d5b4';ctx.fillRect(0,0,w,h)
    ctx.drawImage(sheet,...pt(-1440,-2800),extent*zoom,extent*zoom)
    const big=canvas.id!=='mini'
    for(const i of trail) {
      const s=sites[i],[x,y]=pt(...s.spawn),r=big?19:10
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
      ctx.fillStyle=i===goal?'#b34828':visited.has(i)?'#49824f':'#203b38'
      ctx.fill();ctx.strokeStyle='#fffadf';ctx.lineWidth=3;ctx.stroke()
      if(big) {
        ctx.fillStyle='#fff';ctx.font='bold 21px Sans';ctx.textAlign='center';ctx.fillText(trail.indexOf(i)+1,x,y+7)
      }
    }
    if(tram) {
      const [x,y]=pt(tram.x,tram.z)
      ctx.fillStyle='#ba4632';ctx.fillRect(x-7,y-7,14,14)
    }
    ctx.save()
    ctx.translate(...pt(p.x,p.z));ctx.rotate(p.yaw)
    ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(18,18);ctx.lineTo(0,10);ctx.lineTo(-18,18);ctx.closePath()
    ctx.fillStyle='#c0552a';ctx.fill()
    ctx.lineWidth=4;ctx.strokeStyle='#fff9df';ctx.stroke();ctx.restore()
  }
  return paint
}
