import { base } from './geometry.js'
import { contains, coordinates, mapLink } from './city.js'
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
  3:[-70,-346], 4:[-143.6,-197,-125.3,-214.1,5.5], 5:[-202.5,-218.2,-185.2,-250.8,8.7],
  6:[-251.4,-290.7,-254,-263,4.15], 7:[-205,-36,-224,-30,6.3], 8:[180,-108,159,-171,15],
  9:[223,-177], 10:[154,-120,200,-122,8], 11:[358.99,-105.6,361,-103.6,1.48],
  12:[108.2,-81.6,88,-105,8.7], 13:[260,-286], 14:[386.8,-487.8,374,-499,3.1],
  15:[397.6,-487.5,403.7,-497.85,2.5], 16:[173.93,-647.96,181.28,-616.77,4.3],
  17:[991.2,-611.2,995.3,-593.5,3.95],
  18:[1025,-1198,1168,-1410,-16], 21:[364.8,262.1,403,276.2,13.7],
  22:[559.3,112.2,575.8,133.7,6.7], 24:[411,-82], 25:[-696,548,-716,580,11.5],
  27:[480,-781,463,-767,4.1], 29:[73.1,-59.2,87.4,-31.6,6.85],
  32:[-558,635,-585,614,3.6], 39:[40,-27],
  38:[-750,631],40:[950,-601],41:[1011,-1186],42:[953,-1532],43:[1154,-2099],
  44:[-227.7,-248,-207.6,-267.4,5.3], 45:[-238.7,-259.7,-213.8,-284.3,4.2],
  46:[389.01,703.4,414.1,655.05,3.2],
  47:[337.4,648.8,332.81,630.81,5.33],
}

export async function places(data) {
  const file=await (await fetch(base+'atlas/data/sites.json')).json()
  // Append to the handoff so stored trail and tram indices remain stable.
  for(const [id,name] of [['study:H1334','Former Bendigo Fire Station · The Engine Room'],
      ['study:H0793','Dudley House']]) {
    const {points:[a,,c]}=data.buildings.find(b=>b.id===id)
    const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2
    file[id]={name,x,z,...coordinates(x,z),district:'View Street'}
  }
  file[data.station.id]={...data.station,name:'Bendigo Railway Station',district:'Railway Place'}
  const {id,p,points:[a,,c]}=data.buildings.find(b=>b.id==='w563005828')
  const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2
  file[id]={name:p.name,x,z,...coordinates(x,z),district:'Railway Place'}
  return Object.entries(file).map(([id,p],i)=>{
    const tram=i>=38 && i<=43
    const [a,b,tx=p.x,tz=p.z,aim=tram?1.8:4]=poses[i] || [p.view[0],p.view[2]]
    let x=a,z=b
    if (!poses[i]) for(let k=1;k<=130;k++) {
      if(!data.buildings.some(o=>contains(o.points,x,z)) && !contains(data.lake[0],x,z)) break
      x=a+Math.cos(k*2.4)*k*.4
      z=b+Math.sin(k*2.4)*k*.4
    }
    const tramNote='This stop is part of the six-stop heritage ride. Stand near the rails, call the tram and board when the doors open. You can step off at any point.'
    return {id,i,...p,tram,osm:mapLink(id,p),spawn:[x,z,tx,tz,aim],district:stories[i]?.[0] || p.district || (tram?'Heritage tram':'Bendigo'),
      note:stories[i]?.[1] || notes[i] || (tram ? tramNote : '')}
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
  // Cache the minimap as a single image. Reuse the vector paths at street
  // zoom so crossings and narrow lanes stay sharp beside selected buildings.
  function path(lines) {
    const ink=new Path2D()
    for(const line of lines) {
      ink.moveTo(...line[0])
      for(let j=1;j<line.length;j++) ink.lineTo(...line[j])
    }
    return ink
  }
  const parks=path(data.parks),water=path([data.lake[0],...data.ponds]),islands=path(data.lake.slice(1))
  const creeks=path(data.creeks.map(c=>c.points)),tramline=path(data.rails.values()),railway=path(data.railway.values())
  const platforms=path(data.platforms.values())
  const overpasses=path(data.roads.filter(r=>['w203693199','w1047596409','w1047596406','w1047596408',
    'w203693016','w225234514','w1127367148','w1116484614','w1200707898'].includes(r.id)).map(r=>r.points))
  const outlines=path(data.buildings.map(b=>b.points))
  const roads=new Map()
  for(const {p,points} of data.roads) {
    if(['proposed','construction','corridor'].includes(p.highway)) continue
    const width=p.name==='Railway Place'?7:['footway','cycleway','steps','path','living_street'].includes(p.highway)?2.2:
      ({service:4,pedestrian:6,trunk:10.5,primary:11,secondary:9})[p.highway]||7
    if(!roads.has(width)) roads.set(width,[])
    roads.get(width).push(points)
  }
  for(const [width,lines] of roads) roads.set(width,path(lines))
  function basemap(ctx,showOutlines) {
    ctx.lineCap='round';ctx.lineJoin='round'
    ctx.fillStyle='#8eab7b';ctx.fill(parks)
    ctx.fillStyle=ctx.strokeStyle='#75a5aa';ctx.fill(water)
    ctx.lineWidth=4;ctx.stroke(creeks)
    ctx.fillStyle='#8eab7b';ctx.fill(islands)
    if(showOutlines) {ctx.fillStyle='#beaa8d';ctx.fill(outlines)}
    for(const edge of [true,false]) for(const [width,lines] of roads) {
      ctx.lineWidth=width+(edge?1.3:0)
      ctx.strokeStyle=edge?'#ac9978':width<3?'#eee3c7':'#fff7e2'
      ctx.stroke(lines)
    }
    ctx.fillStyle='#998976';ctx.fill(platforms)
    ctx.lineWidth=2.1;ctx.strokeStyle='#635b50';ctx.stroke(railway)
    ctx.setLineDash([3,3]);ctx.lineWidth=1.2;ctx.strokeStyle='#fff7e2';ctx.stroke(railway)
    ctx.setLineDash([4,3]);ctx.lineWidth=1.7;ctx.strokeStyle='#925e43';ctx.stroke(tramline)
    ctx.setLineDash([])
    ctx.lineWidth=2.6;ctx.strokeStyle='#655749';ctx.stroke(overpasses)
    ctx.lineWidth=1.86;ctx.strokeStyle='#fff0c9';ctx.stroke(overpasses)
  }
  basemap(c,true)
  const labels=[]
  for(const {points,p} of data.roads) {
    if(!p.name || !['primary','secondary','tertiary','trunk','residential','unclassified','pedestrian','living_street'].includes(p.highway)) continue
    for(let i=1;i<points.length;i++) {
      const [x,z]=points[i-1],[u,v]=points[i]
      const length=Math.hypot(u-x,v-z)
      if(length<25) continue
      const a=Math.atan2(v-z,u-x)
      labels.push({x:(x+u)/2,z:(z+v)/2,length,name:p.name,angle:Math.abs(a)>Math.PI/2?a+Math.PI:a})
    }
  }
  labels.sort((a,b)=>b.length-a.length)
  function paint(canvas,p,range,center,visited,goal,tram,layer) {
    const ctx=canvas.getContext('2d'),{width:w,height:h}=canvas,zoom=w/range
    const [cx,cz]=center
    const pt=(x,z)=>[(x-cx)*zoom+w/2,(z-cz)*zoom+h/2]
    ctx.fillStyle='#e6d5b4';ctx.fillRect(0,0,w,h)
    const big=canvas.id!=='mini'
    if(big && zoom>scale) {
      ctx.save()
      ctx.translate(...pt(0,0));ctx.scale(zoom,zoom)
      basemap(ctx,!layer)
      ctx.restore()
    } else ctx.drawImage(sheet,...pt(-1440,-2800),extent*zoom,extent*zoom)
    layer?.draw(ctx,center,zoom)
    if(big) {
      const drawn=[],names=new Set()
      ctx.font='650 22px Sans';ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle='#f9efdb';ctx.fillStyle='#514437'
      if(zoom>4 && !layer) for(const {point,number} of data.busBays) {
        const [x,y]=pt(...point)
        if(x<15 || x>w-15 || y<15 || y>h-15) continue
        ctx.fillStyle='#a44925'
        ctx.beginPath();ctx.arc(x,y,16,0,2*Math.PI);ctx.fill()
        ctx.fillStyle='#fff8e5';ctx.fillText(number,x,y+1)
        ctx.fillStyle='#514437'
        drawn.push([x,y])
      }
      for(const l of labels) {
        const [x,y]=pt(l.x,l.z)
        if(x<44 || x>w-44 || y<32 || y>h-32 || names.has(l.name)) continue
        const width=ctx.measureText(l.name).width
        if(l.length*zoom<width*.42 || drawn.some(([u,v])=>Math.hypot(u-x,v-y)<width+18)) continue
        if(!layer && sites.some(s=>Math.hypot(s.x-l.x,s.z-l.z)*zoom<width*.55+16)) continue
        ctx.save();ctx.translate(x,y);ctx.rotate(l.angle)
        ctx.strokeText(l.name,0,0);ctx.fillText(l.name,0,0);ctx.restore()
        drawn.push([x,y]);names.add(l.name)
      }
    }
    const order=layer?[]:big?[...sites.map(s=>s.i).filter(i=>!trail.includes(i)),...trail]:trail
    for(const i of order) {
      const s=sites[i],number=trail.indexOf(i)+1
      const [x,y]=pt(s.x,s.z),r=big?(number?19:10):10
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
      ctx.fillStyle=i===goal?'#b34828':visited.has(i)?'#49824f':number?'#203b38':s.tram?'#a03527':'#89672e'
      ctx.fill();ctx.strokeStyle='#fffadf';ctx.lineWidth=3;ctx.stroke()
      if(big && number) {
        ctx.fillStyle='#fff';ctx.font='bold 21px Sans';ctx.textAlign='center';ctx.fillText(number,x,y+1)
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
    if(big) {
      const metres=[10,20,50,100,200,500,1000].find(d=>d*zoom>=100)||1000
      const len=metres*zoom
      ctx.fillStyle='#173936ea';ctx.fillRect(16,h-82,len+40,66)
      ctx.fillStyle='#fff8e7';ctx.font='bold 22px Sans';ctx.fillText(`${metres} m`,36+len/2,h-57)
      ctx.fillRect(36,h-36,len,3);ctx.fillRect(36,h-42,3,9);ctx.fillRect(33+len,h-42,3,9)
    }
  }
  return paint
}
