import * as T from 'three'
import { Batch, TAU, canvasMap, clamp, sign } from './geometry.js'

const cream='#f1deb9', cap='#ffe8c2', base='#aa8965', roof='#39424a'
export const hallAngle=.829
export const hallPosition=[374.38,1.15,-88.8]
const half=Math.PI/2

export function hallLocal(x,z) {
  const dx=x-hallPosition[0],dz=z-hallPosition[2]
  return [dx*Math.cos(hallAngle)+dz*Math.sin(hallAngle),-dx*Math.sin(hallAngle)+dz*Math.cos(hallAngle)]
}

function dial(m) {
  m.clock=new T.MeshBasicMaterial({map:canvasMap(384,384,c=>{
    c.translate(192,192)
    c.fillStyle='#252526';c.fillRect(-192,-192,384,384)
    for (const [r,color] of [[188,'#b38b48'],[179,'#3c302c'],[164,'#fff5d4']]) {
      c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,TAU);c.fill()
    }
    c.fillStyle='#312a24';c.font='bold 39px Georgia';c.textAlign='center';c.textBaseline='middle'
    for(let i=0;i<60;i++) {
      c.fillRect(-2,-162,4,i%5===0?14:7)
      if(i%5===0) c.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,-125)
      c.rotate(TAU/60)
    }
    c.rotate(-1.047);c.fillRect(-7,-96,14,110)
    c.rotate(2.094);c.fillRect(-5,-140,10,155)
  })})
}

function arch(b,x,y,z,width,height,trim=cream,pointed=false) {
  const r=width/2,h=height-(pointed?width:r)
  b.box('window',x,y+h/2,z,width,h,.12)
  if(pointed) {
    for(let i=0;i<10;i++) b.box('window',x,y+h+width*(i+.5)/10,z,width*(1-i/10),width/10,.11)
  } else b.ball('window',x,y+h,z,r,r,.069)
  b.box(trim,x,y-.05,z,width+.33,.15,.4)
  for(const side of [-1,1]) {
    const edge=x+side*(r+.075)
    b.box(trim,edge,y+h/2,z,.16,h,.25)
    if(pointed) b.rod(trim,[edge,y+h,z],[x,y+height,z],.13)
    else for(let j=0;j<6;j++) {
      const at=t=>[x+side*(r+.065)*Math.cos(t),y+h+(r+.065)*Math.sin(t),z]
      b.rod(trim,at(j*half/6),at((j+1)*half/6),.118)
    }
    b.box(base,x+side*r*.37,y+h/2,z+.088,.048,h,.06)
  }
  for(let j=1;j<=3;j++) b.box(base,x,y+j*h/3,z+.09,width,.065,.065)
  b.box(trim,x,y+height,z,.26,.32,.25)
}

function column(b,x,y,z,h,r=.26) {
  b.cyl(cream,x,y+h/2,z,r,h,r*.83)
  for(const [dy,w,t] of [[0,1.68,.34],[.36,1.34,.14],[h-.51,1.05,.12],[h-.32,1.39,.21],[h-.1,1.62,.2]]) {
    b.box(cap,x,y+dy,z,r*w*2,t,r*w*2)
  }
}

function pediment(b,x,y,z,width,h) {
  const r=width*.5
  const tri=new T.Shape()
  tri.moveTo(-r,0);tri.lineTo(0,h);tri.lineTo(r,0);tri.closePath()
  const g=new T.ExtrudeGeometry(tri,{depth:.35,bevelEnabled:false})
  b.shape('sandstone',g,x,y,z)
  g.dispose()
  b.box(cap,x,y,z,width+.5,.31,.95)
  for(const side of [-1,1]) {
    b.rod(cap,[x+side*(r+.16),y,z+.34],[x,y+h+.13,z+.34],.21,.21,8)
    b.rod(base,[x+side*r*.81,y+.16,z+.37],[x,y+h*.88,z+.37],.086)
  }
  b.ball(cream,x,y+h*.39,z+.4,.35,.36,.14)
}

function tower(b,x,y,z,h=1) {
  b.at(x,y,z,0,()=>{
    b.box('sandstone',0,7*h,0,6.4,14*h,6.4)
    for(let j=0;j<4;j++) b.at(0,0,0,j*half,()=>{
      for(const s of [-1,1]) {
        column(b,s*2.58,.2,3.25,6*h,.34)
        column(b,s*2.67,7*h,3.21,5.6*h,.29)
        arch(b,s*.78,.84,3.25,1.04,4.58*h)
      }
      b.face('clock',0,9.94*h,3.243,4.48,4.48)
      pediment(b,0,13*h,3.01,6.2,1.83)
    })
    for(const y of [.32,6.32,6.86,12.77,13.39]) {
      b.box(cream,0,y*h,0,7.21,.34,7.21)
      b.box(base,0,y*h-.28,0,6.86,.21,6.86)
    }
    b.cyl(roof,0,15.7*h,0,4.32,4.4*h,2.36,4,Math.PI/4)
    b.box(cream,0,18*h,0,3.52,.28,3.52)
    b.cyl(roof,0,18*h+.45,0,2.6,.88,.28,4,Math.PI/4)
    b.cyl('gold',0,18*h+2.5,0,.073,4.6)
    b.box('#27486a',.77,18*h+4.11,0,1.52,.92,.032)
    b.box('#eee8ce',.42,18*h+4.11,0,.12,.83,.035)
  })
}

function civic(b,width,depth,h,bays,hotel=false) {
  b.box('sandstone',0,(h-4)/2,0,width,h+4,depth)
  const levels=hotel?4:2
  for(let j=0;j<=levels;j++) {
    const y=j*h/levels
    b.box(cream,0,y,0,width+.65,.38,depth+.65)
    b.box(cap,0,y-.33,0,width+.89,.15,depth+.89)
  }
  b.box(roof,0,h+.42,0,width-.94,.83,depth-.94)
  for(let side=0;side<4;side++) b.at(0,0,0,side*half,()=>{
    const length=side%2?depth:width,z=(side%2?width:depth)/2
    const n=side%2?Math.round(depth/4.2):bays
    const w=length/n
    for(let j=0;j<n;j++) {
      const x=(j+.5)*w-length/2
      for(let floor=0;floor<levels;floor++) {
        const ht=h/levels
        const y=floor*ht
        arch(b,x,y+.68,z+.085,Math.min(w*.56,2.6),ht-1.58)
        if(j || side===0) column(b,x-w*.5,y+.24,z+.23,ht-.57,hotel?.145:.245)
      }
      if(hotel) {
        b.box('iron',x,4.53,z+2.61,.098,8.9,.098)
        b.box('gold',x,4.04,z+2.61,.22,.28,.23)
        if(j%3===0) pediment(b,x,h+.28,z,w*1.37,2.84)
      }
    }
    if(hotel) {
      for(const y of [4.46,8.9]) {
        b.box('#432928',0,y,z+1.48,length+5.6,.38,2.95)
        b.box('#f3bc6c',0,y+.13,z+2.96,length+5.6,.064,.055)
      }
      b.box('iron',0,5.68,z+2.67,length+.6,.12,.12)
      for(let x=-length/2;x<length/2;x+=.32) b.box('iron',x,5.12,z+2.68,.047,1.12,.047)
      b.face(sign(b.materials,'hotel','HOTEL  SHAMROCK','#482425'),0,4.46,z+3.02,8,.98)
    }
    for(let x=-length*.5;x<=length*.5;x+=2.4) {
      b.box(cream,x,h+.38,z,.43,.94,.43)
      b.ball(cap,x,h+.98,z,.26)
    }
    b.box(cream,0,h+.64,z,length,.19,.3)
  })
}

function spire(b,x,z,r,y,h) {
  b.cyl('slate',x,y+h*.5,z,r,h,.1,8)
  b.cyl('gold',x,y+h+.63,z,.08,2.16)
  b.box('gold',x,y+h+.98,z,1.34,.13,.115)
  for(let i=0;i<8;i++) {
    const a=i*TAU/8
    b.rod(cream,[x+Math.sin(a)*r,y,z+Math.cos(a)*r],[x,y+h,z],.13,.03)
  }
}

function cathedral(b) {
  // Nave, transept, crossing and west lanterns are independent assemblies.
  for(const [x,width,depth,yaw] of [[0,75.68,21.34,0],[13,43.47,13,half]]) {
    b.at(x,0,0,yaw,()=>{
      b.box('sandstone',0,10,0,width,28,depth)
      for(const side of [-1,1]) {
        const z=side*depth*.5
        b.box('slate',0,27.02,z*.5,width+.62,.48,Math.hypot(depth/2,6.2),0,side*Math.atan2(6.2,depth/2))
        b.box(cream,0,23.94,z,width+.72,.58,.64)
        b.box(cream,0,13.84,z,width+.91,.38,.93)
        b.box('Harcourt_proxy',0,-1.15,z,width+.5,5,1.47)
        b.at(0,0,z,side<0?Math.PI:0,()=>{
          const n=Math.round(width/6.3)
          for(let j=0;j<n;j++) {
            const u=width*(j/n-.5)
            for(const y of [2.7,15.4]) arch(b,u+width/n/2,y,.14,2.32,y<8?9.8:7.25,cream,true)
            b.box('sandstone',u,5.8,.84,.97,16,1.96)
            b.box(cream,u,13.5,.81,1.2,.43,2.3)
            b.rod(cream,[u,13,1.4],[u,19,0],.46)
            b.box('sandstone',u,21,.29,.62,7.2,.73)
            b.cyl(cream,u,25.56,.37,.52,2.8,0,4,Math.PI/4)
          }
        })
      }
      for(const s of [-1,1]) b.at(s*width/2,0,0,-s*half,()=>{
        arch(b,0,.32,.25,4.92,10.5,cream,true)
        arch(b,0,11.54,.22,6.75,11.8,cream,true)
        pediment(b,0,24,0,depth,6.2)
        for(const dx of [-1.4,0,1.4]) b.box(cream,dx,15.4,.42,.13,7.5,.32)
      })
    })
  }
  b.at(-37.91,0,0,half,()=>{
    for(const x of [-8.55,-5.76,5.76,8.55]) {
      b.box('sandstone',x,10,.53,1.16,25,1.65)
      for(const y of [2.5,8,13.5,19]) b.box(cream,x,y,.62,1.43,.42,1.96)
      b.cyl(cream,x,24.65,.57,1.06,5.12,0,4,Math.PI/4)
    }
    for(const x of [-1.07,1.07]) {
      b.box('timber',x,2.42,.49,2.06,4.9,.3)
      b.box('#4b2d25',x,2.35,.66,1.64,4.2,.14)
      b.box('gold',x*.26,2.05,.84,.09,.65,.16)
    }
    for(let j=0;j<3;j++) {
      const edge=2.52+j*.41
      for(const s of [-1,1]) {
        column(b,s*edge,0,.75+j*.17,5.1,.21)
        b.rod(cap,[s*edge,5.08,.72+j*.17],[0,10.59+j*.54,.72+j*.17],.23,.23,8)
      }
    }
    for(let j=0;j<7;j++) b.box('#94857a',0,-.15-j*.15,1.55+j*.28,8.8,.34,.42)
  })
  for(const [x,z,r,top,spireHeight] of [[13,0,6,48.94,36],[-34,-8.4,3,31.6,7.23],[-34,8.4,3,31.6,7.23]]) {
    b.box('sandstone',x,(top-4)/2,z,r*2,top+4,r*2)
    b.box(cream,x,top-.38,z,r*2+.68,.77,r*2+.68)
    b.box(cream,x,top-12,z,r*2+.58,.48,r*2+.58)
    spire(b,x,z,r*1.12,top,spireHeight)
    for(let j=0;j<4;j++) b.at(x,0,z,j*half,()=>{
      b.box('sandstone',r,top/2,r,1.36,top+2,1.36)
      b.cyl(cream,r,top+2.5,r,1.32,6,0,4,Math.PI/4)
      for(const dx of [-.4,.4]) arch(b,r*dx,top-11,r+.1,r*.52,9.4,cream,true)
    })
  }
}

function hall(b,scene,physics) {
  const [cx,y,cz]=hallPosition, c=Math.cos(hallAngle),s=Math.sin(hallAngle)
  const point=(x,z)=>[cx+x*c-z*s,cz+x*s+z*c]
  function wall(x,z,w,d) {
    b.box('sandstone',x,5.67,z,w,15.34,d)
    if(w>d) physics.wall(...point(x-w/2,z),...point(x+w/2,z),d/2,false)
    else physics.wall(...point(x,z-d/2),...point(x,z+d/2),w/2,false)
  }
  // A speculative public room, using the venue table's 21.5 x 18.3 m dimensions.
  b.at(cx,y,cz,hallAngle,()=>{
    wall(10.76,0,20.5,23)
    for(const side of [-1,1]) {
      wall(-10.25,side*10.325,21.5,2.35)
      wall(-20.86,side*4.935,.3,8.43)
      for(let i=0;i<5;i++) {
        const x=-18.86+i*4.24
        b.at(x,0,side*9.08,side>0?Math.PI:0,()=>{
          arch(b,0,1.15,.07,2.35,5.98,cap)
          column(b,2.02,.28,.18,8.4,.21)
          b.box('gold',0,7.83,0,4.24,.1,.21)
          b.box(cream,0,.46,.04,4.24,.91,.13)
        })
      }
      for(let i=0;i<9;i++) b.at(-18+i*4.5,0,side*11.51,side<0?Math.PI:0,()=>{
        arch(b,0,1,.05,2,4.25)
        arch(b,0,7,.05,2,4.63)
        column(b,-2.25,.36,.25,12)
      })
    }
    b.box('sandstone',-20.86,7.985,0,.3,10.83,1.46)
    b.box('timber',-10.25,-.071,0,21.5,.18,18.3)
    b.box(cream,-10.25,9.5,0,21.5,.36,18.3)
    b.box(roof,0,13.46,0,42.7,.44,23.72)
    b.box(cream,-.13,12.8,0,42.64,.36,23.53)
    for(let j=-2;j<=2;j++) {
      b.box('gold',-10.25,9.19,j*3.8,21.4,.14,.13)
      b.box(cream,-10.25+j*4.2,9.14,0,.42,.32,18.3)
    }
    for(const x of [-5,-10.25,-15.5]) {
      b.cyl('gold',x,8.59,0,.045,1.33)
      b.cyl('gold',x,8.07,0,.87,.11)
      for(let j=0;j<10;j++) b.ball('globe',x+.78*Math.cos(j*TAU/10),7.91,.78*Math.sin(j*TAU/10),.12,.26,.12)
      const light=new T.PointLight(0xffb66c,58,15)
      light.position.set(...[point(x,0)[0],y+7.88,point(x,0)[1]])
      light.layers.set(1)
      scene.add(light)
    }
    b.at(.49,0,0,half,()=>{
      for(const x of [-6,-3,0,3,6]) arch(b,x,.62,.1,1.98,6.94)
      b.face(sign(b.materials,'interior','BENDIGO   •   TOWN HALL'),0,7.83,.41,6,.85)
    })
    b.at(-21.02,0,0,half,()=>{
      for(const x of [-10.8,-7,-3,3,7,10.8]) column(b,x,.32,.41,12.32,.36)
      for(const x of [-8.8,-5,0,5,8.8]) {
        if(x) arch(b,x,.57,.12,2.1,4.38)
        arch(b,x,6.22,.14,2.38,5.38)
      }
      pediment(b,0,12.99,0,10,2.84)
      b.face(sign(b.materials,'hall','TOWN   HALL'),0,3.41,.27,4.36,.7)
      for(const side of [-1,1]) b.box('gold',side*.81,1.29,.22,.16,2.58,.35)
    })
    tower(b,-16,13,-7,.77)
  })
  const hinges=[]
  for(const side of [-1,1]) {
    const leaf=new Batch(b.materials)
    leaf.box('timber',0,1.28,-side*.36,.105,2.56,.72)
    leaf.box('window',-.056,1.78,-side*.36,.026,1.06,.54)
    leaf.box('gold',-.078,1.78,-side*.36,.04,.044,.53)
    leaf.ball('gold',-.09,1.08,-side*.61,.065)
    const pivot=new T.Group()
    const [px,pz]=point(-21,side*.72)
    pivot.position.set(px,y,pz)
    scene.add(pivot)
    leaf.emit(pivot,false)
    hinges.push({pivot,side})
  }
  let target=0, amount=0
  const doorway=(x,z)=>Math.abs(x+21)<.59 && Math.abs(z)<1.14
  return {
    get open() {return target===1},
    get progress(){return amount},
    toggle() { target=1-target },
    update(dt,x,z) {
      if(!target && amount>0 && doorway(x,z)) target=1
      amount=clamp(amount+Math.sign(target-amount)*dt/.8,0,1)
      for(const {pivot,side} of hinges) pivot.rotation.y=-hallAngle-side*amount*95*Math.PI/180
    }
  }
}

export function landmarks(scene,m,physics,sites) {
  dial(m)
  const replaced=new Set()
  let door
  for(const [i,angle,draw] of [
    [0,-.55,b=>cathedral(b)],
    [4,.82,b=>{
      b.box('brick',0,4,0,48,16,33)
      b.box(base,0,.36,0,49,1,34)
      b.box(cap,0,11.84,0,49,.64,34)
      b.box(roof,0,12.49,0,47,1.12,32)
      for(let x=-23;x<=23;x+=4.6) {
        if(Math.abs(x)>2.5) column(b,x,.52,16.74,11.1,.32)
        b.box(cap,x,11.06,16.78,4.66,.38,.86)
      }
      pediment(b,0,12,16.73,12.22,3.13)
      arch(b,0,.6,16.72,5,8.1)
      b.face(sign(m,'gallery','BENDIGO   ART   GALLERY'),0,10.26,17.24,12.7,1.23)
    }],
    [7,.76,b=>{
      b.box('brick',0,4.7,0,18,15.4,26)
      for(const side of [-1,1]) {
        b.box('slate',side*4.6,14.85,0,10.7,.48,27,0,0,-side*.53)
        for(let j=0;j<4;j++) b.at(side*9,0,j*5.9-9,-side*half,()=>arch(b,0,1.7,.11,2.49,9,cream,true))
      }
      pediment(b,0,12.4,13,18.3,5.3)
      arch(b,0,.01,13.15,4,10.7,cream,true)
      b.box('brick',-6.44,9.1,13,5.03,23.4,5.12)
      spire(b,-6.44,13,3.48,20.7,12.3)
    }],
    [8,-.739,b=>{
      civic(b,43.66,22.68,15.68,9)
      pediment(b,0,16,11.34,14,3.62)
      tower(b,-17.62,15.76,7.14,1.21)
      b.face(sign(m,'post','POST    OFFICE'),0,7.72,11.99,9.2,.92)
    }],
    [9,-.74,b=>{civic(b,35.61,20,14.1,7);pediment(b,0,14.52,10,17.32,3.81)}],
    [10,Math.PI-.74,b=>{
      civic(b,34.1,52,18.3,9,true)
      for(const x of [-14,14]) for(const z of [-23,23]) {
        b.box(cream,x,19.16,z,4.56,2.21,4.56)
        b.cyl('slate',x,21.3,z,3.32,2.71,.91,4,Math.PI/4)
        b.cyl('gold',x,23.36,z,.065,2.3)
      }
    }],
    [11,0,()=>{}],
    [12,-.74,b=>{
      b.box('sandstone',0,3,0,21,12,15)
      for(let x=-9;x<=9;x+=3) column(b,x,0,9,8.53,.37)
      b.box(cap,0,8.87,8,22,.98,4.1)
      pediment(b,0,9.35,9.77,22.4,4.17)
      b.box(roof,0,9.4,0,21,.88,15.5)
      for(let x=-7;x<=7;x+=3.5) b.box('window',x,3.2,7.6,1.8,6.1,.16)
    }],
    [13,-.74,b=>{
      b.box('glass',0,1.95,0,21.8,4.5,7.8)
      for(let j=-10;j<=10;j++) b.box(cream,j,2,0,.11,4.64,7.92)
      for(const s of [-1,1]) b.box('slate',0,4.94,s*1.9,22,.18,4.28,0,s*.41)
    }]
  ]) {
    const site=sites[i], b=new Batch(m)
    replaced.add(site.id)
    if(i===11) door=hall(b,scene,physics)
    else {
      b.at(site.x,site.ground,site.z,angle,()=>draw(b))
      const walls=(u,v,w,d)=>{
        const pt=(x,z)=>[site.x+x*Math.cos(angle)-z*Math.sin(angle),site.z+x*Math.sin(angle)+z*Math.cos(angle)]
        const p=[pt(u-w,v-d),pt(u+w,v-d),pt(u+w,v+d),pt(u-w,v+d)]
        for(let i=0;i<4;i++) physics.wall(...p[i],...p[(i+1)%4],.15,false)
      }
      if(i===0) { walls(0,0,38,11.66);walls(13,0,6.96,22) }
      if(i===4) walls(0,0,24.36,17.04)
      if(i===7) walls(0,0,9.2,13.34)
      if(i===8) walls(0,0,22,11.76)
      if(i===9) walls(0,0,18,10.52)
      if(i===10) walls(0,0,17.22,26)
      if(i===12) walls(0,0,10.63,7.65)
      if(i===13) walls(0,0,11,4)
    }
    b.emit(scene)
  }
  return {replaced,door}
}
