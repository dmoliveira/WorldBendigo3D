import * as T from 'three'
import { Batch, TAU, random, sign } from './geometry.js'
import { envelope } from './masonry.js'

const red='#9f3224',oxblood='#6f231d',stone='#d5cdba',tile='#535558',blue='#275075',jade='#32746b'
const frame=(x,z,a)=>(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]

function lion(b) {
  const pale='#aea99f',grey='#857f75'
  b.box(grey,0,.19,0,1.12,.76,1.27)
  b.box(stone,0,.57,0,1.19,.15,1.34)
  b.ball(pale,0,1.17,-.06,.45,.6,.52)
  b.ball(grey,0,1.86,.1,.53,.53,.52)
  for(let i=0;i<13;i++) {
    const a=i*TAU/13
    b.ball(pale,.45*Math.cos(a),1.88+.45*Math.sin(a),.29,.135,.148,.13)
  }
  for(const s of [-1,1]) {
    b.ball(pale,s*.29,1.09,.31,.13,.41,.17)
    b.ball(pale,s*.3,.77,.42,.21,.14,.26)
    b.ball(stone,s*.21,1.96,.51,.135,.12,.096)
    b.ball('#514f4a',s*.19,1.94,.596,.044)
    b.ball(pale,s*.16,1.77,.6,.23,.14,.14)
  }
  b.ball(grey,0,1.84,.7,.14,.082,.079)
  b.ball(pale,0,1.55,.53,.28,.112,.14)
}

function museum(b,m,physics,plan) {
  // w622573103 terminates at the kink in the south-east wall of w379003061.
  const [x,z]=plan.find(([u,v])=>Math.hypot(u-374,v+499)<.15)
  const y=physics.elevation(x,z),a=-.852,world=frame(x,z,a)
  envelope(b,physics,plan,y,5.1,'#b24638')
  for(let j=1;j<plan.length;j++) physics.wall(...plan[j-1],...plan[j],0,false)
  b.at(x,y,z,a,()=>{
    // The round gallery occupies the western end of the plan.
    b.cyl('#a93d30',.76,6.33,-26.76,13.86,2.56,13.86,32)
    b.cyl('#b8ae93',.76,8.39,-26.76,14.19,1.62,4.04,32)
    b.cyl('#877966',.76,9.35,-26.76,4.11,.33,4.11,32)
    b.box(red,3.1,5.4,0,21.83,1.92,.34)
    b.box('#f5d499',3.1,6.39,0,22.01,.11,.48)
    for(let j=-5;j<11;j++) b.box('#f8e7b6',j*1.33,5.48,.19,.29,.29,.08)
    for(const u of [-6.4,-3.9,3.9,6.4,8.9,11.4]) {
      b.box(oxblood,u,1.72,.26,2.45,3.68,.28)
      b.box('window',u,1.91,.42,2.25,2.89,.12)
      for(const h of [.55,1.55,2.82,3.37]) b.box(stone,u,h,.49,2.35,.044,.067)
      b.box(stone,u,1.97,.49,.052,2.86,.067)
    }
    for(const s of [-1,1]) {
      b.box(oxblood,s*1.26,1.66,.24,2.49,3.88,.25)
      b.box('glass',s*1.98,1.48,.39,.84,3.03,.088)
      for(let j=0;j<5;j++) b.box('#873029',s*.73,.36+j*.62,.39,1.4,.59,.07)
      b.box('gold',s*1.62,1.13,.47,.048,.44,.08)
      const u=s*3.25
      b.at(u,physics.elevation(...world(u,3))-y,3,-s*.21,()=>lion(b))
      physics.wall(...world(u,3),...world(u,3),.61,false)
    }
    b.box(red,3.1,3.61,.34,21.86,.34,.46)
    b.face(sign(m,'dragon','GOLDEN  DRAGON  MUSEUM','#7b2c24','#fff1cc','bold 62px Arial'),0,3.64,.59,5.46,.59)
    b.box('#efd198',3.1,4.49,1.17,22.38,.26,2.95,0,.13)
    for(let j=0;j<8;j++) {
      const u=-7.35+j*2.93
      b.rod('#ffe1a7',[u,3.6,.41],[u,4.22,2.6],.068)
      b.cyl('iron',u,7.59,-.41,.042,2.65)
      b.box('#e9a72a',u+.39,7.88,-.39,.77,1.83,.043)
      b.ball(red,u+.39,7.91,-.34,.24,.24,.035)
    }
    b.at(20.68,0,-1.9,-.27,()=>{
      for(let i=-2;i<=2;i++) b.box('window',i*2.63,2,.29,2.29,2.79,.15)
      b.box('#ead8ab',0,4.24,.74,14.07,.26,2.32,0,.13)
    })
  })
}

// A curved tiled roof with a raised ridge and lifted corners. Use the same
// surface for the tiles, battens and eave ends to keep them joined up close.
function roof(b,w,d,h,rise) {
  const surface=new T.PlaneGeometry(w,d,24,12).rotateX(-Math.PI/2)
  const height=(x,z)=>h+rise*Math.max(0,1-2*Math.abs(z)/d)**1.65+.57*(2*x/w)**6
  const p=surface.attributes.position
  for(let j=0;j<p.count;j++) p.setY(j,height(p.getX(j),p.getZ(j)))
  surface.computeVertexNormals()
  b.shape(tile,surface,0,0,0)
  surface.scale(1,-1,1)
  surface.computeVertexNormals()
  b.shape(oxblood,surface,0,-.12,0,1,1,1,0,0,Math.PI)
  surface.dispose()
  for(let i=0;i<=Math.ceil(w/.28);i++) {
    const x=w*(i/Math.ceil(w/.28)-.5)
    const at=z=>[x,height(x,z)+.025,z]
    for(let j=-4;j<4;j++) b.rod('#75736f',at(j*d/8),at((j+1)*d/8),.067,.067,5)
  }
  for(const z of [-d/2,0,d/2]) {
    const at=x=>[x,height(x,z),z]
    for(let j=-8;j<8;j++) b.rod(tile,at(j*w/16),at((j+1)*w/16),z?.099:.17)
  }
}

function colonnade(b,wall,h,w,d) {
  for(const s of [-1,1]) {
    for(const u of [-w/2,-w/6,w/6,w/2]) {
      if(d<3 && Math.abs(u)<w/3) continue
      const v=s*d/2
      b.cyl(red,u,h/2,v,.17,h,.17,12)
      b.cyl(stone,u,.09,v,.28,.49)
      wall(u,v,u,v,.19)
      for(let j=0;j<3;j++) b.box([jade,blue,red][j],u,h-.72+j*.18,v,.61+j*.3,.19,.59+j*.14)
    }
    b.box(blue,0,h-.46,s*d/2,w+.71,.57,.36)
    for(let i=-9;i<=9;i++) b.box(i%2?jade:stone,i*w/19,h-.46,s*(d/2+.2),.17,.17,.06,0,0,.78)
    b.box(oxblood,s*w/2,h-.19,0,.47,.35,d+.26)
  }
  roof(b,w+1.82,d+1.46,h,1.47)
}

function garden(b,m,physics,boundary,pavilion) {
  // w1349121203 stops on either side of a 6.5 m gap in the garden wall.
  const [left,right]=[boundary[0],boundary.at(-1)]
  const x=(left[0]+right[0])/2,z=(left[1]+right[1])/2
  const a=Math.atan2(right[1]-left[1],right[0]-left[0])
  const wallAt=world=>(u,v,r,t,radius)=>physics.wall(...world(u,v),...world(r,t),radius,false)
  const y=physics.elevation(x,z),rand=random(1991)
  for(let j=1;j<boundary.length;j++) {
    const [u,v]=boundary[j-1],[r,t]=boundary[j],len=Math.hypot(r-u,t-v)
    physics.wall(u,v,r,t,.18,false)
    b.at((u+r)/2,y,(v+t)/2,Math.atan2(t-v,r-u),()=>{
      b.box('#97887a',0,.88,0,len+.18,3.91,.36)
      for(let i=0;i<15;i++) b.box('#887869',0,.04+i*.18,0,len,.018,.375)
      for(const s of [-1,1]) b.box(tile,0,2.97,s*.21,len+.46,.14,.64,0,s*.54)
      b.box('#736e66',0,3.19,0,len+.52,.15,.16)
      for(let i=.25;i<len;i+=4.2) b.box('#847567',i-len/2,1.19,0,.29,3.36,.49)
    })
  }
  const wall=wallAt(frame(x,z,a))
  b.at(x,y,z,a,()=>{
    colonnade(b,wall,3.86,5.96,1.72)
    b.face(sign(m,'garden','Y I    Y U A N','#234f66','#e7c374'),0,3.4,1.09,2.98,.61)
    // The pond and the furniture inside this mapped enclosure are studies.
    b.box('#496c58',0,-.33,-17,10,.55,10)
    for(const s of [-1,1]) {
      b.box(stone,s*5.04,-.26,-17,.28,.67,10.35)
      wall(s*5,-22,s*5,-12,.14)
      wall(s*1.25,-22,s*1.25,-12,.048)
      for(const v of [-22,-12]) {
        b.box(stone,s*3.19,-.26,v,3.91,.67,.32)
        wall(s*1.25,v,s*5,v,.14)
      }
      for(let j=0;j<29;j++) b.box(red,1.25*s,.51,-22+j*10/28,.046,1.02,.045)
      for(const h of [.17,.77,1]) b.box(red,s*1.25,h,-17,.069,.07,10.08)
      for(let i=0;i<12;i++) {
        const z=-3-i*2
        for(let j=0;j<8;j++) {
          const a=j*2.4,u=s*(7+Math.sin(a)*.84),v=z+Math.cos(a)
          b.face('leaves0',u,.49,v,2.03,2.3,a,1,1,i%2?0x9fa44b:0x778454)
          if(i%3===0) b.ball('#c95361',u,.49+rand()*.7,v,.14,.095,.13)
        }
        if(i%4===1) {
          const u=s<0?-10.5:7.82
          b.cyl('#604837',u,1.29,z,.14,3.7,.071)
          for(let k=0;k<17;k++) {
            const a=k*2.4,r=1.88-k*.095
            b.face('leaves0',u+r*Math.cos(a),2.46+rand()+k*.12,z+r*Math.sin(a),3,3.56,a,1,1,0xb8b165)
          }
          wall(u,z,u,z,.16)
        }
        b.cyl('#7d9745',s*(2.97+Math.sin(i*1.7)),-.048,-17+Math.cos(i*2.4)*4,.26,.019)
        if(i%3===0) b.ball('#f3ad98',s*(2.97+Math.sin(i*1.7)),.036,-17+Math.cos(i*2.4)*4,.12,.11,.12)
      }
    }
    b.box('#c2ae91',0,-.15,-17,2.56,.51,10.54)
    for(let i=0;i<17;i++) b.box('#938570',0,.112,-22+i*.625,2.49,.015,.035)
  })
  // Keep the open pavilion passable: only the posts block the player.
  const [[u,v],[r,t],[q,k]]=pavilion
  const angle=Math.atan2(t-k,r-q),cx=(u+q)/2,cz=(v+k)/2
  b.at(cx,physics.elevation(cx,cz),cz,angle,()=>{
    colonnade(b,wallAt(frame(cx,cz,angle)),3.8,8.66,6.72)
    b.box(stone,0,-.23,0,10.42,.68,8.24)
    for(const s of [-1,1]) {
      b.box('#a35c42',s*3.98,.52,0,.56,.18,5.51)
      for(const v of [-2.45,0,2.45]) b.box(red,s*3.98,.3,v,.48,.39,.12)
      wallAt(frame(cx,cz,angle))(s*3.98,-2.75,s*3.98,2.75,.28)
    }
  })
}

export function daiGumSan(scene,m,physics,data,plans) {
  const b=new Batch(m)
  museum(b,m,physics,plans.get('w379003061'))
  garden(b,m,physics,data.walls.get('w1349121203'),plans.get('ms:72005'))
  b.emit(scene,true,310)
}
