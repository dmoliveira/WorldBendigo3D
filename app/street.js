import * as T from 'three'
import { Batch, TAU, canvasMap, clamp, random, sign } from './geometry.js'
import { contains } from './city.js'

function bench(b) {
  for(const x of [-.76,.76]) {
    b.box('iron',x,.22,0,.072,.49,.59)
    b.box('iron',x,.59,-.25,.067,.83,.064,0,-.12)
    b.box('iron',x,.52,.21,.059,.29,.059)
    b.box('iron',x,.67,0,.064,.063,.51)
  }
  for(let i=0;i<4;i++) {
    b.box('#975c38',0,.48,i*.126-.16,1.89,.065,.11)
    b.box('#985e37',0,.58+i*.12,-.225-i*.014,1.89,.1,.061)
  }
}

function lookout(b) {
  for(let side=0;side<4;side++) b.at(0,0,0,side*Math.PI/2,()=>{
    b.rod('iron',[3,-.7,3],[2.5,23,2.5],.13)
    for(let level=0;level<5;level++) {
      const r=3-level*.1,y=level*4.6
      for(const s of [-1,1]) b.rod('#5e625e',[r*s,y,r],[-s*(r-.1),y+4.6,r-.1],.056)
      b.box('#a89d88',0,y+4.6,r-.1,2*r,.24,.21)
    }
    for(let x=-3.2;x<=3.2;x+=.43) b.box('iron',x,23.57,3.2,.05,1.2,.05)
    b.box('iron',0,24.14,3.2,6.4,.12,.12)
  })
  b.box('#747875',0,23,0,6.6,.22,6.6)
}

function memorial(b) {
  const ivory='#e7dfc6'
  b.lathe('Harcourt_proxy',[[2.9,-.34],[2.9,.23],[2.47,.23],[2.47,.45],[1.94,.45],
    [1.86,.72],[1.24,.85],[1.19,1.24],[1.08,1.38],[.94,3.32],[1.15,3.44],[1.15,3.75],[0,3.75]],8)
  b.lathe(ivory,[[.77,3.72],[.62,4.22],[.45,4.85],[.34,5.15],[.44,5.62],[.16,5.87]],14)
  b.ball(ivory,0,6.05,0,.226,.267,.23)
  b.cyl(ivory,0,6.32,0,.19,.146,.226)
  for(const s of [-1,1]) b.rod(ivory,[s*.39,5.6,0],[s*.15,5.18,.37],.13,.088)
  b.box('bronze',0,2.19,.969,.81,1.26,.062)
}

export function streets(scene,m,data,physics) {
  const g=physics.elevation,b=new Batch(m),rand=random(1851)
  m.contact=new T.MeshBasicMaterial({
    map:canvasMap(128,128,c=>{
      const a=c.createRadialGradient(64,64,0,64,64,64)
      a.addColorStop(0,'#100e0be0');a.addColorStop(.46,'#1a130f65');a.addColorStop(1,'#12130e00')
      c.fillStyle=a;c.fillRect(0,0,128,128)
    }),transparent:true,opacity:.56,depthWrite:false,
  })
  const disc=new T.PlaneGeometry()
  function shadow(x,z,w,d,yaw) {
    b.shape('contact',disc,x,g(x,z)+.045,z,w,d,1,yaw,-Math.PI/2)
  }
  for(let i=0;i<48;i++) {
    const a=i*TAU/48
    shadow(Math.cos(a)*7.52,Math.sin(a)*7.52,2,2.26,a)
  }
  for(const [x,z] of [[-15,-30],[-26,-35],[7,-35],[20,-42],[46,-46],[2,32],[-21,44],[30,23],[71,-5],[-32,-17],[-46,11]]) shadow(x,z,6,6,0)
  b.at(43.52,g(43.52,-68.52),-68.52,.52,()=>memorial(b))
  physics.wall(43.52,-68.52,43.52,-68.52,2.81,false)
  for(let i=0;i<58;i++) {
    const a=i*TAU/58,x=43.52+Math.sin(a)*5.9,z=-68.52+Math.cos(a)*5.9
    b.ball(i%3===0?'#57762c':'#3a5b27',x,g(x,z)+.29,z,.54,.43,.57)
    for(let j=0;j<4;j++) b.ball(j%2?'#dd4c55':'#ffd397',x+rand()*.8-.4,g(x,z)+.68,z+rand()*.4-.2,.074)
  }
  for(const [x,z,a] of [[24,-56,1.06],[54,-63,-2],[36,-83,0],[-10,-41,.31],[96,-105,-.74],
    [150,-155,-.76],[178,-183,-.76],[-157,-217,.82],[-185,-224,.8],[-365,114,.3],[1034,-1198,2.95],[1015,-1217,2.45]]) {
    b.at(x,g(x,z),z,a,()=>bench(b))
    shadow(x,z,2.92,1.21,a)
    const u=.92*Math.cos(a),v=.92*Math.sin(a)
    physics.wall(x-u,z-v,x+u,z+v,.24,false)
  }
  for(const [x,z,text,a] of [[-11,-8.5,'VIEW ST',.49],[18,-29,'PALL MALL',-.67],
    [13,16,'HIGH ST',-.41],[40,16,'MITCHELL ST',.81],[177,-129,'PALL MALL',-.74],
    [232,-186,'PALL MALL',-.74],[342,-120,'HARGREAVES ST',-.72]]) {
    b.at(x,g(x,z),z,a,()=>{
      b.cyl('iron',0,1.77,0,.073,3.54)
      b.cyl('gold',0,3.44,0,.104,.18)
      b.box('#1d473c',0,3.18,0,2.04,.39,.092)
      for(const s of [-1,1]) b.face(sign(m,text,text,'#154331','#f8f6dc','bold 84px Arial'),0,3.18,s*.05,2,.36,s<0?Math.PI:0)
      b.box('#202426',0,2.29,.08,.34,.84,.22)
      for(const [j,c] of ['#603428','#5c4931','#49d68c'].entries()) b.ball(c,0,2.55-j*.25,.19,.094,.094,.044)
    })
    physics.wall(x,z,x,z,.08,false)
  }
  b.emit(scene,true,170)

  const paint=new Batch(m)
  for(const {p,points} of data.roads) {
    const [sx,sz]=points[0]
    if(Math.abs(sx)>505||Math.abs(sz)>410) continue
    const crossing=p.footway==='crossing'
    if(!crossing && !['primary','secondary','trunk','tertiary'].includes(p.highway)) continue
    const interval=crossing?1.05:6
    let t=interval*.45
    for(let j=1;j<points.length;j++) {
      const [x,z]=points[j-1],[u,v]=points[j]
      const len=Math.hypot(u-x,v-z),a=Math.atan2(v-z,u-x)
      for(;t<len;t+=interval) {
        const px=x+t*Math.cos(a),pz=z+t*Math.sin(a)
        const slope=Math.atan((g(px+1,pz)-g(px-1,pz))*.5)
        const tilt=-Math.atan((g(px,pz+1)-g(px,pz-1))*.5)
        const r=new T.Quaternion().setFromEuler(new T.Euler(tilt,0,slope))
        r.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-a))
        if(Math.hypot(px,pz)>9) paint.box('#e9e5d8',px,g(px,pz)+.026,pz,crossing?.4:2.61,.015,crossing?2.52:.108,r)
      }
      t-=len
    }
  }
  paint.emit(scene,false)
  const tower=new Batch(m)
  tower.at(-55.62,g(-55.62,-324.18),-324.18,.56,()=>lookout(tower))
  physics.wall(-55.62,-324.18,-55.62,-324.18,3.18,false)
  tower.emit(scene)
  const mine=new Batch(m)
  mine.at(-716, g(-716,580),580,.92,()=>{
    for(const s of [-1,1]) {
      for(const k of [-1,1]) mine.rod('#875431',[s*5,-1,k*6],[s*2,23,k*1.7],.23)
      for(let j=0;j<6;j++) {
        const x=s*(5-j*.5)
        mine.box('#865934',x,4*j,0,.35,.32,11-j*1.4)
        mine.rod('#63402c',[x,j*4,5-j*.7],[x-.5*s,j*4+4,-4.3+j*.7],.11)
      }
      mine.cyl('iron',s*1.6,24,0,2.54,.41,2.54,24,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2))
    }
    mine.box('#664534',0,22,0,6,.57,5.8)
    mine.face(sign(m,'mine','CENTRAL   DEBORAH'),0,18,3.45,7.3,1.45)
  })
  mine.emit(scene)
}

// Small, seeded groups of walkers on mapped footways. Out-and-back paths
// avoid inventing road crossings or cutting across the lake.
export function pedestrians(scene,m,data,physics) {
  const rand=random(1983),actors=[]
  const colors=['#e2bc79','#a75439','#3e716b','#45516a','#b9c5ca','#9c6358']
  for(const {p,points} of data.roads) {
    if(p.highway!=='footway' || p.footway==='crossing' || ['private','no'].includes(p.access)) continue
    const [x,z]=points[0]
    if(Math.hypot(x,z)>450 && Math.hypot(x-1178,z+1458)>380) continue
    const path=new T.CurvePath()
    for(let j=1;j<points.length;j++) path.add(new T.LineCurve(new T.Vector2(...points[j-1]),new T.Vector2(...points[j])))
    const length=path.getLength()
    if(length<41 || rand()>.6 || actors.length>=65) continue
    const group=new T.Group(),body=new Batch(m),legs=[]
    const shirt=colors[Math.floor(rand()*colors.length)],skin=rand()>.5?'#b98463':'#d9a883'
    body.cyl(shirt,0,1.15,0,.182,.59,.208,8)
    body.cyl(skin,0,1.47,0,.069,.17)
    body.ball(skin,0,1.61,0,.109,.148,.112)
    body.ball('#533528',0,1.69,-.027,.118,.097,.108)
    for(const s of [-1,1]) {
      body.rod(shirt,[s*.17,1.38,0],[s*.24,1.1,.032],.073,.061)
      body.rod(skin,[s*.24,1.1,.032],[s*.22,.85,.09],.062,.041)
      const leg=new T.Group(),part=new Batch(m)
      part.cyl('#384052',s*.088,-.42,0,.068,.81,.097,7)
      part.box('#433830',s*.088,-.827,.043,.154,.109,.243)
      part.emit(leg,false)
      leg.position.y=.906
      legs.push(leg);group.add(leg)
    }
    body.shape('contact',new T.PlaneGeometry(),0,.054,0,.79,1.24,1,0,-Math.PI/2)
    body.emit(group,false)
    group.scale.setScalar(.92+rand()*.15)
    scene.add(group)
    actors.push({group,legs,path,length,offset:rand()*2,speed:1.05+rand()*.46})
  }
  return (t,p)=>{
    for(const {group,legs,path,length,offset,speed} of actors) {
      const cycle=(offset+t*speed/length)%2
      const phase=cycle<1?cycle:2-cycle
      const pos=path.getPoint(phase)
      const gap=Math.hypot(pos.x-p.x,pos.y-p.z)
      group.visible=gap>.83 && gap<145 && !(pos.y<-1000 && contains(data.lake[0],pos.x,pos.y))
      if(!group.visible) continue
      const aim=path.getPoint(clamp(phase+.006,0,1))
      group.rotation.y=Math.atan2(aim.x-pos.x,aim.y-pos.y)+(cycle>1?Math.PI:0)
      group.position.set(pos.x,physics.elevation(pos.x,pos.y),pos.y)
      legs[0].rotation.x=.365*Math.sin(t*speed*5.13)
      legs[1].rotation.x=-legs[0].rotation.x
    }
  }
}
