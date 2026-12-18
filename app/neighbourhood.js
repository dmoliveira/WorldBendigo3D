import * as T from 'three'
import { canvasMap, clamp, random } from './geometry.js'

// Use the nearest public street, rather than the arbitrary first edge of a
// polygon, for doors, verandahs and shop signs. Keep this lookup local.
export function streetIndex(roads) {
  const cells=new Map(),cell=x=>Math.floor(x/64)
  for(const {points,p} of roads) {
    if(!p.name || ['private','no'].includes(p.access) ||
      !['primary','secondary','trunk','tertiary','unclassified','residential','living_street','pedestrian','service'].includes(p.highway)) continue
    for(let i=1;i<points.length;i++) {
      const [x,z]=points[i-1],[u,v]=points[i]
      const segment={x,z,dx:u-x,dz:v-z,name:p.name}
      for(let j=cell(Math.min(x,u)-48);j<=cell(Math.max(x,u)+48);j++) {
        for(let k=cell(Math.min(z,v)-48);k<=cell(Math.max(z,v)+48);k++) {
          const id=j+128*k
          if(!cells.has(id)) cells.set(id,[])
          cells.get(id).push(segment)
        }
      }
    }
  }
  return (x,z)=>{
    let nearest=null,dist=48
    for(const s of cells.get(cell(x)+128*cell(z))||[]) {
      const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.dx*s.dx+s.dz*s.dz||1),0,1)
      const dx=s.x+t*s.dx-x,dz=s.z+t*s.dz-z,d=Math.hypot(dx,dz)
      if(d<dist) {nearest={dx,dz,name:s.name,d};dist=d}
    }
    return nearest
  }
}

export function frontage(points,clockwise,street) {
  let best=-1,score=0
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i-1],[u,v]=points[i]
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
    if(len<3.2) continue
    const near=street((u+x)/2,(v+z)/2)
    if(!near) continue
    const facing=(clockwise?1:-1)*(dx*near.dz-dz*near.dx)/(len*near.d||1)
    const weight=facing*Math.min(len,9)/(near.d+3)
    if(weight>score) {score=weight;best=i}
  }
  return best
}

// A shared atlas keeps the thousands of domestic façades in one draw per
// neighbourhood. Windows, door, sheet metal and plain siding occupy rows.
export function cladding() {
  const map=canvasMap(512,1536,(c,w)=>{
    for(let i=0;i<4;i++) {
      c.save()
      c.translate(0,384*i)
      c.fillStyle='#fff9ed';c.fillRect(0,0,w,384)
      for(let j=0;j<512;j+=i===2?11:19) {
        c.fillStyle='#55443540'
        if(i===2) c.fillRect(j,0,3,384)
        else if(j<384) c.fillRect(0,j,w,3)
      }
      if(i<2) {
        const h=i===1?287:183
        c.fillStyle='#42352e70';c.fillRect(173,91,190,h+15)
        c.fillStyle='#ffffff';c.fillRect(158,75,195,h+21)
        c.fillStyle='#263338';c.fillRect(170,86,171,h)
        const g=c.createLinearGradient(0,92,0,270)
        g.addColorStop(0,'#6e8c96');g.addColorStop(.5,'#233638');g.addColorStop(1,'#50443b')
        c.fillStyle=g;c.fillRect(178,94,155,160)
        c.fillStyle='#e3d9c4'
        c.fillRect(251,94,7,160);c.fillRect(178,171,155,8)
        c.fillStyle='#fffbf2';c.fillRect(149,73,212,10);c.fillRect(147,84+h,217,12)
        if(i===1) {
          c.fillStyle='#704338';c.fillRect(177,185,157,181)
          c.fillStyle='#422722';c.fillRect(195,200,120,145)
          c.fillStyle='#ecb968';c.fillRect(305,230,13,10)
        }
      }
      const shade=c.createLinearGradient(0,0,0,384)
      shade.addColorStop(0,'#21180ec4');shade.addColorStop(.14,'#22180e00')
      shade.addColorStop(.8,'#22180e00');shade.addColorStop(1,'#291b1457')
      c.fillStyle=shade;c.fillRect(0,0,w,384)
      c.restore()
    }
  })
  return new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
}

const walls=['#f6e9d1','#9ca9a2','#cb8b69','#e5dfc8','#f6edda','#ad6651','#dbc6a4','#c6d1da']
const roofs=['#758284','#993c2f','#bcc0bc','#526064','#9f6246','#adb6b3','#3e5b52']
const vertex=new T.Vector3(),normal=new T.Vector3()
function triangle(buffer,a,b,c,color) {
  normal.subVectors(b,a).cross(vertex.subVectors(c,a)).normalize()
  const i=buffer.p.length/3
  const reverse=normal.y<0
  if(reverse) normal.negate()
  for(const v of [a,b,c]) {
    buffer.p.push(v.x,v.y,v.z);buffer.n.push(normal.x,normal.y,normal.z)
    buffer.uv.push(0,0);buffer.c.push(color.r,color.g,color.b)
  }
  buffer.idx.push(i,i+(reverse?2:1),i+(reverse?1:2))
}

export function cottage(batch,trim,building,vertices,ground,street) {
  const {p,points,estimate,id}=building
  const seed=Number(id.match(/\d+/)?.[0])||1, rand=random(seed*7919)
  const shed=['garage','carport','shed'].includes(p.building)
  const wall=new T.Color(walls[Math.floor(rand()*walls.length)])
  const roof=new T.Color(roofs[Math.floor(rand()*roofs.length)])
  const levels=Number(p['building:levels'])||(!shed && estimate>=6.6?2:1)
  const total=parseFloat(p.height)||(p['building:levels']?levels*3+1.35:estimate)||(shed?2.9:4.85)
  const heights=vertices.map(v=>ground(v.x,v.y))
  const floor=(Math.min(...heights)+Math.max(...heights))/2
  const hipped=vertices.length===4 && p['roof:shape']!=='flat'
  const rise=hipped?clamp(total*.29,.35,shed?.85:2.65):0
  const top=floor+Math.max(total-rise,shed?2.1:2.75)
  const edge=vertices.map(v=>new T.Vector3(v.x,top,v.y))
  const buffer=batch.buffer('roof')
  if(hipped) {
    if(edge[0].distanceTo(edge[1])>edge[1].distanceTo(edge[2])) edge.push(edge.shift())
    const [a,b,c,d]=edge
    const end=a.clone().lerp(b,.5),far=c.clone().lerp(d,.5)
    const inset=p['roof:shape']==='gabled'||shed?0:Math.min(.43,a.distanceTo(b)*.37/end.distanceTo(far))
    const l=end.clone().lerp(far,inset),r=far.clone().lerp(end,inset)
    l.y+=rise;r.y+=rise
    triangle(buffer,a,b,l,roof);triangle(buffer,c,d,r,roof)
    triangle(buffer,b,c,r,roof);triangle(buffer,b,r,l,roof)
    triangle(buffer,d,a,l,roof);triangle(buffer,d,l,r,roof)
  } else {
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(vertices,[])) triangle(buffer,edge[a],edge[b],edge[c],roof)
  }
  const clockwise=T.ShapeUtils.isClockWise(vertices)
  const front=shed?-1:frontage(points,clockwise,street)
  const panels=batch.buffer('cladding')
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z)
    if(len<.01) continue
    const angle=Math.atan2(v-z,u-x)+(clockwise?0:Math.PI)
    const cx=(x+u)/2,cz=(z+v)/2
    if(p.building==='carport') {
      trim.box('iron',x,(top+heights[i-1])/2,z,.1,top-heights[i-1],.1)
      continue
    }
    const bottom=Math.min(heights[i-1],heights[i%heights.length],floor)-.21
    const count=Math.max(1,Math.round(len/4.1))
    for(let storey=0;storey<levels;storey++) {
      const y=storey?floor+(top-floor)*storey/levels:bottom
      const h=floor+(top-floor)*(storey+1)/levels-y
      const door=front===i && !storey
      const row=shed?2:len<2.4?3:0
      const panel=(offset,width,repeat,style)=>{
        const start=panels.uv.length
        batch.shape('cladding',newPanel,cx+offset*Math.cos(angle),y+h*.5,cz+offset*Math.sin(angle),
          width,h,1,angle,0,0,repeat,1,wall)
        for(let j=start+1;j<panels.uv.length;j+=2) panels.uv[j]=1-(style+.995-panels.uv[j]*.99)/4
      }
      if(!door) panel(0,len,count,row)
      else {
        const width=len/count
        panel((width-len)/2,width,1,1)
        if(count>1) panel(width/2,len-width,count-1,row)
      }
    }
    if(i===front && len>5 && len<27 && top-floor>2.7 && street(cx,cz).d>5) {
      trim.at(cx,floor,cz,angle,()=>{
        trim.box('#607373',0,2.68,.74,len,.13,1.6,0,.17)
        trim.box('#f5e8cb',0,2.54,1.51,len,.18,.1)
        const n=Math.ceil(len/4)
        for(let k=0;k<=n;k++) trim.box('#e6ddc1',(len-.4)*(k/n-.5),1.08,1.4,.105,3,.105)
      })
    }
  }
}
const newPanel=new T.PlaneGeometry()
