import * as T from 'three'
import { Batch, canvasMap, random, sign } from './geometry.js'
import { arch, envelope, gable, pediment } from './masonry.js'

// Relative to OSM station node n2345142628. Positive U follows the tracks
// north-east; Railway Place is on the negative V side. Heights are estimates.
const axis=-.733, c=Math.cos(axis),s=Math.sin(axis),datum=12.9
const cream='#f0dfbd',red='#843c31',steel='#666e70',slate='#4c5257',half=Math.PI/2

function slab(b,points,y,depth,material,edge) {
  const shape=new T.Shape(points.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z)))
  const top=new T.ShapeGeometry(shape)
  b.shape(material,top,0,y,0,1,1,1,0,-half,0,.32,.32)
  if(depth<1) {
    const soffit=new T.ShapeGeometry(new T.Shape(points.slice(0,-1).map(([x,z])=>new T.Vector2(x,z))))
    b.shape('#b4ae9f',soffit,0,y-depth,0,1,1,1,0,half)
    soffit.dispose()
  }
  top.dispose()
  for(let j=1;j<points.length;j++) {
    const [x,z]=points[j-1],[u,v]=points[j]
    b.box(edge,(x+u)/2,y-depth/2,(z+v)/2,Math.hypot(u-x,v-z)+.04,depth,.12,Math.atan2(v-z,u-x))
  }
}

function platforms(b,physics,data) {
  for(const [id,line] of data.platforms) {
    slab(b,line,datum+.038,1.1,'asphalt','#895f46')
    // Only the track-facing parts of the closed ways get retaining walls.
    const first=id==='w222236409'
    const edge=first?line.slice(0,7):line.slice(3,9).reverse()
    for(let j=1;j<edge.length;j++) {
      const [x,z]=edge[j-1],[u,v]=edge[j],len=Math.hypot(u-x,v-z),angle=Math.atan2(v-z,u-x)
      physics.level_wall(x,z,u,v,.11,-100,datum+2)
      physics.walkway(x,z,u,v,datum,datum,5.4)
      b.at((x+u)/2,datum,(z+v)/2,angle,()=>{
        const side=first?-1:1
        b.box('#b4a18e',0,-.05,side*.06,len+.07,.21,.24)
        b.box('#d8765c',0,.049,side*.41,len,.014,.47)
        for(const d of [.24,.32,.4,.48,.56]) b.box('#f09973',0,.059,side*d,len,.012,.029)
        for(const d of [.68,.79]) b.box('#fde08d',0,.059,side*d,len,.012,.043)
      })
    }
  }
  // Pale barrier along the back of Platform 2 where it borders the sidings.
  const south=data.platforms.get('w222236253')
  for(let j=10;j<=13;j++) {
    const [x,z]=south[j-1],[u,v]=south[j],len=Math.hypot(u-x,v-z)
    physics.wall(x,z,u,v,.06,false)
    b.at(x,datum,z,Math.atan2(v-z,u-x),()=>{
      b.box('#d5c6ac',len/2,1,0,len,2,.083)
      b.box(cream,len/2,2,0,len,.08,.13)
      for(let k=0;k<len;k+=2.31) b.box('#b5a78e',k,1,0,.086,2.18,.14)
    })
  }
}

function yard(m,scene,physics,data) {
  // Track pairs sit on either side of each live railway centre line. Do
  // not recreate the two abandoned tracks in the middle of the station.
  const track=new Batch(m),sleepers=new Batch(m),{x:cx,z:cz}=data.station
  // The old centre tracks are gone. Leave the space between the two
  // remaining lines as gravel rather than extending the grass underneath.
  const grain=random(1862)
  const map=canvasMap(384,384,(ctx,w,h)=>{
    ctx.fillStyle='#716d66';ctx.fillRect(0,0,w,h)
    for(let i=0;i<17500;i++) {
      ctx.fillStyle=['#5a5751','#888581','#797770','#a6a29a','#4c4c4b'][i%5]
      ctx.fillRect(grain()*w,grain()*h,grain()*5,grain()*4)
    }
  })
  m.gravel=new T.MeshStandardMaterial({map,roughness:1})
  m.gravel.userData.tile=4
  track.at(cx,datum,cz,axis,()=>{
    for(let u=-118;u<122;u+=2) {
      const bend=Math.max(0,-u-62)
      track.box('gravel',u,-.98,1.06-.00105*bend*bend,2.04,.209,14.25,.0021*bend)
    }
  })
  for(const points of data.railway.values()) {
    let phase=0
    for(let j=1;j<points.length;j++) {
      const [x,z]=points[j-1],[u,v]=points[j],len=Math.hypot(u-x,v-z)
      if(len<.05 || Math.hypot(x-cx,z-cz)>255+len) continue
      const dx=(u-x)/len,dz=(v-z)/len,a=Math.atan2(dz,dx)
      const at=(t,d=0)=>{
        const l=x+dx*t-d*dz,r=z+dz*t+d*dx
        return [l,physics.elevation(l,r),r]
      }
      for(let t=0;t<len;t+=3) {
        const end=Math.min(t+3,len)
        const [l,h,r]=at(t)
        if(Math.hypot(l-cx,r-cz)>245) continue
        const [q,k,p]=at(end)
        const slope=Math.atan2(k-h,end-t),length=Math.hypot(end-t,k-h)
        track.box('gravel',(l+q)/2,(h+k)/2-.075,(r+p)/2,length+.06,.23,3.49,a,0,slope)
        for(const d of [-.8,.8]) {
          const [xx,,zz]=at((t+end)/2,d)
          track.box('#78513e',xx,(h+k)/2+.16,zz,length+.05,.16,.105,a,0,slope)
          track.box('#c1bcb0',xx,(h+k)/2+.247,zz,length+.04,.035,.087,a,0,slope)
        }
      }
      for(;phase<len;phase+=.69) {
        const [l,h,r]=at(phase)
        if(Math.hypot(l-cx,r-cz)<172) sleepers.box('#b1aba0',l,h+.074,r,.24,.108,2.59,a)
      }
      phase-=len
    }
  }
  for(const [x,z] of data.buffers) {
    if(Math.hypot(x-cx,z-cz)>210) continue
    const line=[...data.railway.values()].find(p=>Math.hypot(p[0][0]-x,p[0][1]-z)<.1 ||
      Math.hypot(p.at(-1)[0]-x,p.at(-1)[1]-z)<.1)
    if(!line) continue
    const [u,v]=Math.hypot(line[0][0]-x,line[0][1]-z)<.1?line[1]:line.at(-2)
    const a=Math.atan2(v-z,u-x)
    track.at(x,physics.elevation(x,z),z,a,()=>{
      for(const d of [-.8,.8]) {
        track.box('iron',0,.72,d,.17,1.2,.17)
        track.rod('iron',[0,1.17,d],[1,.19,d],.085)
      }
      track.box('#a73e2f',0,1.18,0,.3,.32,2.5)
    })
    const dx=-Math.sin(a),dz=Math.cos(a)
    physics.wall(x-dx,z-dz,x+dx,z+dz,.16,false)
  }
  track.emit(scene,false,205)
  sleepers.emit(scene,false,99)
}

// The platform elevations follow the long faces of the two irregular OSM
// plans. Insert separate glazed doors, sash windows, canopy posts and seats.
function bays(b,m,wall,start,end,z1,z2,side) {
  const n=Math.round((end-start)/3.65)
  for(let i=0;i<n;i++) {
    const t=(i+.5)/n,x=start+(end-start)*t,z=z1+(z2-z1)*t
    if(side>0?Math.abs(x+33.4)<3.4:Math.abs(x-4.34)<1.97) continue
    const door=i%4===1
    b.at(x,0,z,side>0?0:Math.PI,()=>{
      b.box(cream,0,1.72,.12,door?2.06:1.59,door?3.49:2.58,.23)
      b.box(door?red:'window',0,1.69,.24,door?1.73:1.26,door?3.36:2.23,.07)
      for(const k of [-1,1]) {
        if(door) b.box('glass',k*.41,2.09,.29,.69,1.85,.05)
        b.box(cream,k*.32,1.94,.32,.032,1.8,.04)
        if(door) b.box('#62382d',k*.41,.57,.31,.64,.69,.06)
      }
      for(const h of [1.21,2.08,2.64]) b.box(cream,0,h,.33,door?1.56:1.28,.045,.04)
      b.box(cream,0,3.22,.18,door?2.31:1.88,.21,.36)
      if(!door && i%3===0) {
        for(const k of [-1,1]) b.box('iron',k*.78,.27,.82,.085,.55,.49)
        for(let j=0;j<4;j++) {
          b.box('#95694b',0,.51,.61+j*.14,2.2,.081,.12)
          b.box('#95694b',0,.61+j*.135,.55,2.2,.118,.08)
        }
        wall(x-1,z+side*.8,x+1,z+side*.8,.26)
      }
      if(i%5===1) {
        for(const k of [-1,1]) b.box(steel,k*.83,3.52,3.73,.054,.53,.054)
        b.face(sign(m,'bendigo-rail','Bendigo','#55335f','#ffffff','bold 90px Arial'),0,3.02,3.73,2.7,.56)
      }
    })
  }
  for(let x=start+1.44;x<end;x+=6.9) {
    const z=z1+(x-start)/(end-start)*(z2-z1)+side*3.55
    b.cyl(red,x,1.91,z,.096,3.8,.077,8)
    b.cyl(cream,x,.29,z,.14,.62)
    for(const k of [-1,1]) b.rod(cream,[x,2.95,z],[x+k*1.07,3.7,z],.048)
    b.box('globe',x,3.61,z-side*1.94,1.7,.11,.19)
    wall(x,z,x,z,.12)
  }
}

function stationBuildings(b,m,wall) {
  // High parapet, low clerestories and the deep Platform 1 verandah.
  bays(b,m,wall,-85.2,5.97,-11.63,-11.03,1)
  bays(b,m,wall,9.65,51.59,-10.99,-10.72,1)
  for(const [left,right] of [[-88.9,-52],[-48.2,5.6],[9.8,60.44]]) {
    const x=(left+right)/2,w=right-left
    b.box(cream,x,6.08,-19,w,.42,14.7)
    b.box('#9a7353',x,5.69,-11.21,w,.19,.35)
    b.box('#989592',x,6.43,-19,w,.34,14.36)
    for(let u=left+5;u<right-4;u+=12) {
      b.box(cream,u,7.02,-18.9,7.1,1,5.03)
      for(let k=-3;k<=3;k++) b.box('window',u+k*.91,7.1,-16.35,.72,.68,.09)
      for(const k of [-1,1]) b.box('#754d45',u,7.92,-18.9+k*1.4,7.78,.2,2.96,0,k*.29)
    }
  }
  // The facade on Railway Place is set behind the bus interchange canopy.
  for(const [start,end,z] of [[-85,-52,-27.5],[-39,5,-26.79],[11,42,-26.47],[43,60,-24.46]]) {
    for(let x=start+1.62;x<end;x+=3.7) {
      if(Math.abs(x+33.4)<3.5) continue
      b.box(cream,x,1.72,z,2.34,3.5,.43)
      b.box('glass',x,1.64,z-.25,2.09,3.28,.11)
      for(const y of [.44,2.71]) b.box('#bd976b',x,y,z-.36,2.08,.077,.062)
      b.box(cream,x,1.62,z-.32,.08,3.21,.055)
    }
  }
  b.box(cream,8,5.49,-26.66,5.38,3.2,.53)
  b.face(sign(m,'rail-entry','BENDIGO   STATION','#533661','#fffaf0'),8,5.94,-26.98,5.12,1.04,Math.PI)
  for(const [x,z,angle] of [[-89.36,-20.4,half],[60.94,-17.62,-half]]) {
    b.at(x,0,z,angle,()=>{
      b.box(cream,0,5.75,.14,13.39,.39,.42)
      for(const x of [-4,0,4]) arch(b,x,.9,.18,1.74,3.86)
      for(const k of [-1,1]) b.box(cream,k*6.1,2.7,.18,.49,5.72,.46)
    })
  }
  // Platform 2: pale bands, contrasting quoins, two chimney stacks.
  bays(b,m,wall,-26.18,5.98,12.28,12.8,-1)
  bays(b,m,wall,9.8,36.66,12.83,12.88,-1)
  for(const [left,right] of [[-26.19,6],[9.78,36.78]]) {
    const x=(left+right)/2,w=right-left
    b.box('#918a79',x,3.96,10.6,w,.23,4.93,0,-.081)
    b.box(cream,x,3.76,8.12,w,.28,.14)
    for(const k of [-1,1]) b.box(slate,x,6.47,19.55+k*3.33,w,.23,7.3,0,k*.33)
    b.box(cream,x,5.33,19.55,w+.24,.56,14)
    b.box('brick',x,7.64,19.5,1.32,3.18,1.2)
    for(const h of [8.92,9.26]) b.box(cream,x,h,19.5,1.61,.18,1.49)
  }
  // Paired cream portals on the street side of the up-platform building.
  // The eastern opening meets w225234514 and the western one the platform.
  const doorX=6.24
  b.at(doorX,0,27.27,0,()=>{
    pediment(b,0,5.83,.17,9.08,2.02)
    for(const x of [-4,0,4]) {
      b.box(cream,x,2.41,0,1.08,4.82,.79)
      for(let j=0;j<11;j++) b.box('#dac49d',x,j*.422+.2,.36,1.16,.38,.24)
    }
    for(const x of [-2,2]) {
      const shape=new T.Shape()
      shape.moveTo(-1.46,5.63);shape.lineTo(-1.46,2.41)
      shape.absarc(0,2.41,1.46,Math.PI,0,true);shape.lineTo(1.46,5.63)
      const lintel=new T.ExtrudeGeometry(shape,{depth:.68,bevelEnabled:false})
      b.shape(cream,lintel,x,0,-.34)
      lintel.dispose()
      for(const r of [1.46,1.73]) for(let i=0;i<18;i++) {
        const at=k=>[x+r*Math.cos(k*Math.PI/18),2.41+r*Math.sin(k*Math.PI/18),.39]
        b.rod('#e1c698',at(i),at(i+1),.101)
      }
      b.box('#ffe9c2',x,4.13,.43,.35,.65,.31)
    }
    b.box(cream,0,5.21,0,9.07,.96,.82)
    for(let i=-6;i<=6;i++) b.box('#f6e3c0',i*.65,5.36,.48,.21,.49,.22)
  })
  for(const [start,end,v] of [[-25.68,-11.6,26.28],[-11.2,-.1,30.24],[13.89,27.17,26.7],[27.66,36.9,25.59]]) {
    for(let u=start+1.82;u<end;u+=3.93) arch(b,u,.88,v,1.4,3.49,'#d4ac81')
    for(const y of [.83,4.76]) b.box(cream,(start+end)/2,y,v,end-start,.18,.21)
  }
  for(const [x,z] of [[-26.2,12.3],[36.8,13],[-25.97,26.12],[37.17,25.45]]) {
    for(let i=0;i<16;i++) b.box(cream,x,.21+i*.33,z,i%2?.62:.32,.28,i%2?.34:.68)
  }
  for(const [x,z,angle] of [[-26.24,19.32,half],[37.19,19.32,-half]]) {
    b.at(x,0,z,angle,()=>{
      gable(b,0,5.48,0,13.75,2.12,'brick')
      for(const y of [1.07,4.67]) b.box(cream,0,y,.12,13.7,.24,.47)
      for(const x of [-4.18,0,4.18]) {
        b.box(cream,x,2.74,.24,1.64,2.86,.3)
        b.box('window',x,2.67,.42,1.23,2.51,.11)
        b.box(cream,x,3,.53,1.24,.09,.07)
      }
    })
  }
}

// Cut the ground-floor passages through the mapped outlines, preserving all
// other vertices. Only the new wall returns, never a door sill, get colliders.
function stationShell(b,physics,plans,replaced,world) {
  const [x,z]=world(0,0)
  const along=([a,d])=>(a-x)*c+(d-z)*s
  function clip(points,cut,side) {
    const ring=[]
    let prev=points.at(-1),a=along(prev)-cut
    for(const p of points) {
      const d=along(p)-cut
      if((a<0)!==(d<0)) ring.push(p.map((v,i)=>v+(prev[i]-v)*d/(d-a)))
      if(d*side>=0) ring.push(p)
      prev=p;a=d
    }
    return ring
  }
  const walls=[
    ['w33119552',6.13,[[-35.7,-31.1],[6.28,9.68]]],
    ['w222244324',5.42,[[2.78,5.7],[6.78,9.7]]],
  ]
  for(const [id,h,passages] of walls) {
    replaced.add(id)
    let ring=plans.get(id).slice(0,-1)
    const block=points=>{
      points.push(points[0])
      envelope(b,physics,points,datum,h,'brick')
      for(let j=1;j<points.length;j++) physics.wall(...points[j-1],...points[j],0,false)
    }
    for(const [lo,hi] of passages) {
      block(clip(ring,lo,-1))
      ring=clip(ring,hi,1)
    }
    block(ring)
  }
}

function passage(b,m,wall) {
  // The public corridor, w1200707898, links the bay 3/4 crossing to
  // Platform 1. Interior fittings are a study of the ticket office.
  b.at(-33.4,0,-19,0,()=>{
    b.box('#9caa89',0,.015,0,4.64,.065,15.25)
    b.box('#f1e7d4',0,3.76,0,4.63,.24,15.31)
    for(const side of [-1,1]) {
      b.box('#ddd7c9',side*2.24,1.85,0,.15,3.71,15.24)
      b.box(steel,side*2.14,.17,0,.12,.34,15.27)
      for(const z of [-7.6,7.6]) b.box(steel,side*2.16,1.86,z,.26,3.77,.31)
    }
    for(const z of [-6,-3,0,3,6]) b.box('globe',0,3.61,z,1.44,.08,.62)
    for(const side of [-1,1]) b.at(0,0,side*7.72,side<0?Math.PI:0,()=>{
      b.box('brick',0,4.85,0,4.7,2.63,.27)
      b.box(cream,0,6.14,0,4.76,.26,.38)
      b.face(sign(m,'tickets','Tickets   ·   Waiting room','#522b5f','#fff','bold 56px Arial'),0,3.11,.18,4.17,.72)
      b.box(steel,0,3.12,0,4.45,.86,.32)
      b.face(sign(m,side<0?'bus-exit':'train-exit',side<0?'Railway Place   ·   Buses':'Platform 1   ·   Trains','#252b34','#fff','bold 58px Arial'),0,3.11,-.18,4.17,.72,Math.PI)
    })
    b.box('#45404a',-2.12,1.87,0,.14,3.54,7.6)
    for(const z of [-1.82,1.82]) {
      b.box('glass',-2.01,1.77,z,.13,1.44,3.38)
      b.box('#efe8d9',-1.99,.58,z,.27,1.06,3.43)
      b.box(steel,-1.86,1.07,z,.47,.079,3.53)
      b.face(sign(m,'service','Customer Service','#572952','#fff','bold 66px Arial'),-2,2.78,z,2.98,.43,-half)
      b.box(steel,1.69,.52,z,.59,.13,2.57)
      b.box(steel,1.96,.88,z,.1,.68,2.57)
      for(const k of [-1,1]) b.box('iron',1.69,.25,z+k*.92,.55,.49,.08)
    }
  })
  for(const u of [-35.27,-31.66]) wall(u,-22.72,u,-15.28,.19)
  b.box('#d9cea9',4.24,4.14,20.04,2.97,2.31,14.58)
  for(const z of [15,20,25]) b.box('globe',4.24,2.94,z,1.3,.1,.31)
}

function crossing(b,x,left,right,height,modern) {
  const w=modern?2.9:3.49,len=right-left,z=(left+right)/2
  b.box(steel,x,height-.19,z,w,.38,len)
  b.box(modern?steel:red,x,height+3.18,z,w+.28,.22,len+.1)
  const n=modern?7:11
  for(const side of [-1,1]) {
    const u=x+side*w/2
    for(const y of [.16,1.14,3.08]) b.box(steel,u,height+y,z,.118,.16,len)
    for(let j=0;j<n;j++) {
      const v=left+len*j/n,end=left+len*(j+1)/n
      b.box(steel,u,height+1.5,v,.12,3.36,.17)
      b.rod(steel,[u,height+.14,modern && j%2?end:v],[u,height+3.03,modern && j%2?v:end],modern?.113:.07)
      if(!modern) b.rod(steel,[u,height+3.03,v],[u,height+.14,end],.07)
      for(let i=1;i<6;i++) b.box(steel,u,height+.64,v+len*i/n/6,.037,1.05,.043)
    }
    if(modern) for(const v of [left,right]) b.box(steel,u,height/2,v,.32,height,.37)
  }
}

const lifts=[{v:-11.85,platform:1},{v:13.17,platform:2}]

export function liftAt(p,station,physics) {
  const dx=p.x-station.x,dz=p.z-station.z
  const u=dx*c+dz*s,v=-dx*s+dz*c
  const up=physics.floor_height()<datum+1
  if(Math.abs(u-(up?72.54:78))>1.14) return
  const lift=lifts.find(l=>Math.abs(v-l.v)<1.23)
  if(!lift || (!up && physics.floor_height()<datum+5)) return
  return {
    label:up?'Take lift to footbridge':`Take lift to Platform ${lift.platform}`,
    use() {
      const u=up?78:72.54
      physics.warp(station.x+u*c-lift.v*s,station.z+u*s+lift.v*c)
      if(up) physics.upper_landing()
      p.x=physics.east();p.z=physics.south();p.y=physics.floor_height()+1.67
      p.yaw=up?(lift.v<0?axis+Math.PI:axis):axis-half
      p.pitch=0
    },
  }
}

function liftTower(b,wall,v) {
  b.at(74.9,0,v,0,()=>{
    b.box('brick',0,2,0,3,4.1,2.85)
    b.box('#455059',0,6.59,0,3.18,5.34,2.99)
    for(let j=0;j<19;j++) b.box(steel,0,4.15+j*.28,0,3.22,.061,3.04)
    for(const side of [-1,1]) b.at(side*1.54,side<0?0:5.38,0,-side*half,()=>{
      b.box(steel,0,1.21,.12,1.73,2.49,.13)
      for(const dx of [-.37,.37]) {
        b.box('#bbbaba',dx,1.18,.2,.72,2.36,.04)
        b.box('window',dx,1.72,.24,.28,.29,.06)
      }
      b.box('#292f36',0,2.71,.24,2.6,.56,.47)
      b.face(sign(b.materials,'lift','Lift','#222b34','#fff','bold 92px Arial'),0,2.71,.49,2.31,.5)
      b.box('globe',1.02,1.3,.18,.075,.075,.075)
    })
  })
  for(const u of [73.4,76.4]) wall(u,v-1.45,u,v+1.45,.17)
  for(const z of [v-1.45,v+1.45]) wall(73.4,z,76.4,z,.08)
}

function footbridge(b,physics,world,data,wall) {
  const rise=5.38,deck=datum+rise,from=62.35,to=76.65
  const level=(x,z,u,v,lo,hi)=>physics.level_wall(...world(x,z),...world(u,v),.065,lo,hi)
  const path=(x,z,u,v,y,h,w)=>physics.walkway(...world(x,z),...world(u,v),y,h,w)
  // The lattice bridge w203693199 continues into the buildings at both
  // ends. Stairs w203693016 and w225234514 start on the street sides.
  const old=5.17,top=datum+old
  crossing(b,8.08,-11.85,18.52,old,false)
  path(8.08,-11.9,8.08,18.59,top,top,3.43)
  for(const u of [6.4,9.76]) level(u,-11.85,u,18.52,top-1,top+1)
  for(const [x,door,base,end] of [[7.98,-26.63,-22.98,-11.84],[8.24,27.22,25.83,18.52]]) {
    const dir=Math.sign(end-base),length=Math.abs(end-base)
    path(x,base,x,end,datum,top,2.95)
    b.at(x,0,base,dir*half,()=>{
      b.box(cream,(length+dir*(door-base))/2,8.23,0,Math.abs(door-end)+.1,.28,3.52)
      for(const side of [-1,1]) {
        b.box('brick',(length+dir*(door-base))/2,6.76,side*1.57,Math.abs(door-end)+.12,2.89,.26)
        b.rod(steel,[0,1,side*1.28],[length,old+1,side*1.28],.067)
      }
      for(let k=0;k<31;k++) {
        b.box('#9d9690',(k+.5)*length/31,(k+1)*old/31-.11,0,length/31+.012,.22,2.84)
        b.box('#d6c495',k*length/31+.019,(k+1)*old/31,0,.05,.032,2.85)
      }
      b.box('brick',dir*(door-base),6.61,0,.21,3.12,3.25)
      for(const k of [.2,.65]) b.box('globe',length*k,8.05,0,.19,.11,1.75)
    })
  }
  b.box(cream,8,3.42,-26.66,3.52,1.23,.51)
  b.face(sign(b.materials,'rail-crossing','Pedestrian bridge','#292f36','#fff','bold 67px Arial'),8,3.29,-26.98,3.48,.69,Math.PI)
  // w1047596409 runs from the stair landings, with a 22 m truss over the lines.
  crossing(b,78,-10.2,11.8,rise,true)
  path(78,-16.25,78,17.65,deck,deck,2.98)
  level(76.55,-13.49,76.55,14.91,deck-1,deck+1)
  level(79.45,-11.97,79.45,13.75,deck-1,deck+1)
  for(const [v,inner,outer] of [[-14.8,-10.2,-16.25],[16.2,11.8,17.65]]) {
    const end=(inner+outer)/2
    b.box(steel,78,rise-.19,end,2.9,.38,Math.abs(outer-inner))
    b.box(steel,78,rise+3.18,end,3.18,.22,Math.abs(outer-inner))
    liftTower(b,wall,lifts[v<0?0:1].v)
    level(76.55,outer,79.45,outer,deck-1,deck+1)
    for(const h of [.12,1.13,3]) b.box(steel,78,rise+h,outer,3,.16,.14)
    for(const x of [76.56,79.44]) b.box(steel,x,(rise+3.18)/2,outer,.16,rise+3.18,.16)
    // The two sets of steps turn onto a level deck. The side rails above
    // the tracks only collide at deck height, leaving both platforms open.
    path(from,v,to+.09,v,datum,deck,2.63)
    b.box('#6e767d',(from+to)/2,rise/2+3.14,v,Math.hypot(to-from,rise)+.3,.17,3.09,0,0,Math.atan2(rise,to-from))
    for(let i=0;i<32;i++) {
      const dx=(to-from)/32,x=from+(i+.5)*dx,y=(i+1)*rise/32
      b.box('#989695',x,y-.21,v,dx+.012,.42,2.62)
      b.box('#f1dc98',x-dx/2+.032,y,v,.069,.025,2.58)
    }
    for(const side of [-1,1]) {
      const z=v+1.31*side
      wall(from,z,to,z,.05)
      for(let i=0;i<=12;i++) b.box(steel,from+i*(to-from)/12,1.45+rise*i/12,z,.09,3.4,.089)
      for(const y of [.25,1.13]) b.rod(steel,[from,y,z],[to,rise+y,z],.06)
    }
    level(to,v-1.31,to,v+1.31,datum-1,datum+2)
    const gap=v<0?-13.05:14.78
    level(79.45,outer,79.45,gap+Math.sign(gap)*.97,deck-1,deck+1)
  }
  // Switchback ramps follow the mapped centre lines, including the offset
  // return legs. The altitude test keeps the two levels independent.
  for(const id of ['w1047596406','w1047596408']) {
    const route=data.roads.find(r=>r.id===id).points.map(([x,z])=>{
      const dx=x-data.station.x,dz=z-data.station.z
      return [dx*c+dz*s,-dx*s+dz*c]
    })
    if(id==='w1047596408') route.reverse()
    const n=route.length-1
    route[n]=[79.4,id==='w1047596406'?-13.05:14.78]
    const runs=route.slice(1).map(([x,z],i)=>Math.hypot(x-route[i][0],z-route[i][1]))
    const total=runs.reduce((a,b)=>a+b)
    let d=0
    for(let j=0;j<n;j++) {
      const [x,z]=route[j],[u,v]=route[j+1],len=runs[j],a=Math.atan2(v-z,u-x)
      const dx=Math.cos(a),dz=Math.sin(a),y=rise*d/total,h=rise*len/total
      path(x-dx*.34,z-dz*.34,u+dx*.34,v+dz*.34,datum+y,datum+y+h,1.98)
      b.at(x,y,z,a,()=>{
        b.box('#8d8d87',len/2,h/2-.11,0,len+.48,.22,1.95,0,0,Math.atan2(h,len))
        for(const side of [-1,1]) {
          for(const k of [.18,1.12]) b.rod(steel,[0,k,side*.95],[len,h+k,side*.95],.053)
          const count=Math.ceil(len/2.15)
          for(let i=0;i<=count;i++) {
            const t=i/count
            b.box(steel,t*len,.5+h*t,side*.95,.08,1.26,.08)
            if(i%3===0) b.box(steel,t*len,(h*t-y)/2-.17,side*.9,.16,y+h*t+.18,.16)
          }
        }
      })
      for(const side of [-1,1]) {
        const lx=-side*dz*.95,lz=side*dx*.95
        const start=j===0?0:Math.min(1,len/2),end=j===n-1?len:len-Math.min(1,len/2)
        level(x+dx*start+lx,z+dz*start+lz,x+dx*end+lx,z+dz*end+lz,datum+y-.3,datum+y+h+.3)
      }
      if(j<n-1) {
        b.box(steel,u,y+h-.14,v,1.95,.28,1.95)
        path(u-.98,v,u+.98,v,datum+y+h,datum+y+h,1.96)
      }
      d+=len
    }
  }
}

export function railwayStation(scene,m,physics,data,plans,replaced) {
  const {x,z}=data.station,b=new Batch(m)
  const world=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const wall=(u,v,r,t,d)=>physics.wall(...world(u,v),...world(r,t),d,false)
  stationShell(b,physics,plans,replaced,world)
  replaced.add('w1127367143')
  for(const id of ['w1299039652','w1299039653','w1127367149','w221803544']) {
    const line=plans.get(id)
    replaced.add(id)
    slab(b,line,datum+4.05,.32,'#727a79',cream)
    if(id==='w221803544') for(let i=0;i<26;i+=2) {
      const [u,v]=line[i]
      b.cyl(steel,u,datum+1.5,v,.096,4.82)
      physics.wall(u,v,u,v,.12,false)
    }
  }
  platforms(b,physics,data)
  b.at(x,datum,z,axis,()=>{
    stationBuildings(b,m,wall)
    passage(b,m,wall)
    for(const [u,v,platform] of [[55,-10.79,1],[34,12.8,2]]) {
      const dir=platform===1?1:-1
      b.box(steel,u,3.13,v+dir*1.75,.12,1.38,.11)
      const text=sign(m,'platform-'+platform,platform===1?'←  Footbridge    ·    Platform 1':'Platform 2    ·    Footbridge  →','#55335f','#fff','bold 54px Arial')
      b.face(text,u,2.57,v+dir*1.75,2.9,.56,half)
    }
    for(let u=-87;u<6;u+=7.8) {
      b.cyl(steel,u,1.91,-32.99,.101,3.83)
      wall(u,-32.99,u,-32.99,.1)
    }
    footbridge(b,physics,world,data,wall)
  })
  b.emit(scene,true,340)
  yard(m,scene,physics,data)
}
