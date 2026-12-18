import * as T from 'three'
import { TAU, canvasMap, sign } from './geometry.js'
import { arch, column, gable, pediment, pitched } from './masonry.js'

const stone='#ddc6a6',light='#f6e4c5',shadow='#97785f',slate='#535b60'

function cornice(b,x,y,z,width) {
  b.box(shadow,x,y-.27,z,width,.22,.48)
  b.box(stone,x,y,z,width+.15,.42,.56)
  b.box(light,x,y+.27,z,width+.38,.16,.87)
  for(let t=.28;t<width;t+=.54) b.box(light,x-width/2+t,y-.23,z+.29,.24,.31,.29)
}

function playbills(m) {
  // Original abstract banners in the spaces between the portico columns.
  for(const [i,paper] of ['#872c3b','#164a52'].entries()) {
    m['banner'+i]=new T.MeshStandardMaterial({map:canvasMap(256,768,c=>{
      c.fillStyle=paper;c.fillRect(0,0,256,768)
      c.strokeStyle='#ddaf65';c.lineWidth=3
      for(let j=0;j<22;j++) {
        c.beginPath()
        c.ellipse(i?42:214,504,49+j*16,130+j*13,j*.055,0,TAU)
        c.stroke()
      }
      c.fillStyle='#f6d499';c.beginPath();c.arc(128,496,60,0,TAU);c.fill()
      c.fillStyle='#fff0d9';c.font='30px Georgia';c.textAlign='center'
      c.fillText('T H E',128,77)
      c.font='bold 46px Georgia';c.fillText('CAPITAL',128,136,232)
      c.font='23px Georgia';c.fillText('B E N D I G O',128,730)
    })})
  }
}

export function capital(b) {
  // The OSM node is inside the vestibule. The principal axis sits four
  // metres to its south-east, between the Engine Room and the gallery.
  b.box('sandstone',3.5,6.3,-6,39,16.6,20)
  b.box('brick',0,5.15,-25.5,24,14.3,19)
  pitched(b,0,12.3,-25.5,24,19,2.35,'brick')
  b.box(slate,3.5,14.65,-6,38.5,.3,19.5)
  b.box(stone,3.5,1.1,4,39.15,.42,.66)
  cornice(b,3.5,13.3,4.14,39.3)
  for(const x of [-14.6,-11.3,-8,16,19.3,21.7]) {
    arch(b,x,.82,4.08,1.68,3.76,shadow)
    arch(b,x,6.75,4.08,1.72,4.85,stone)
    b.box(light,x,11.85,4.29,2.68,.24,.64)
  }
  b.at(4,0,4,0,()=>{
    b.box('#827769',0,.41,1.12,20,2.12,2.35)
    for(let i=0;i<10;i++) {
      const z=2.46+i*.36
      b.box('#807e7a',0,.36-i*.155,z,19.96,2,.39)
      b.box('#b0a99b',0,1.34-i*.155,z+.17,19.98,.052,.08)
    }
    for(const side of [-1,1]) {
      const x=side*9.5
      b.box('Harcourt_proxy',x,.4,3.5,.98,2.34,4.57)
      b.box(stone,x,1.6,3.5,1.08,.16,4.66)
      b.cyl('iron',x,2.21,5.37,.071,1.24)
      b.ball('globe',x,3,5.37,.245,.35,.245)
      b.cyl('iron',x,3.36,5.37,.33,.26,.04,6)
    }
    for(let i=-2;i<=2;i++) {
      const x=i*3.38
      arch(b,x,1.49,.11,1.96,4.13,shadow)
      b.box('timber',x,2.98,.24,1.92,2.99,.13)
      for(const s of [-1,1]) {
        b.box('glass',x+s*.46,3.48,.311,.72,1.36,.04)
        b.box('gold',x+s*.13,2.58,.38,.053,.46,.09)
      }
      b.box(shadow,x,9,.05,2.12,4.7,.28)
      b.box('window',x,9,.22,1.73,4.41,.1)
      b.box(stone,x,8.57,.3,1.81,.09,.08)
    }
    // The venue records six 10 m Corinthian columns above the bluestone steps.
    for(let i=0;i<6;i++) {
      const x=(i-2.5)*3.38,z=1.93
      b.box('#a39685',x,1.97,z,1.69,1.08,1.64)
      b.box(light,x,2.47,z,1.83,.18,1.77)
      b.cyl('#c2a68b',x,7.51,z,.635,10,.52,20)
      for(let j=0;j<16;j++) {
        const a=j*TAU/16,s=Math.sin(a),c=Math.cos(a)
        b.rod('#dec2a3',[x+.586*s,2.87,z+.586*c],[x+.484*s,11.58,z+.484*c],.075,.065,5)
        if(j%2===0) b.rod(stone,[x+.48*s,11.41,z+.48*c],[x+.79*s,12.16,z+.79*c],.07,.19)
      }
      for(const [y,r] of [[2.66,.81],[2.83,.7],[11.46,.61],[12.16,.84]]) b.cyl(light,x,y,z,r,.17,r,16)
      b.box(stone,x,12.39,z,1.72,.27,1.71)
      for(const s of [-1,1]) b.ball(light,x+s*.66,12.06,z+.63,.21,.19,.18)
    }
    playbills(b.materials)
    for(const i of [-2,-1,1,2]) b.face('banner'+(Math.abs(i)-1),i*3.38,8.58,1.85,2.05,6.43)
    b.box('sandstone',0,13.61,1.39,19.74,2.21,3.04)
    cornice(b,0,12.74,2.82,19.65)
    cornice(b,0,14.73,2.84,20.21)
    b.face(sign(b.materials,'capital','T H E    C A P I T A L','#a08060','#fff1d6'),0,13.83,3.04,8.7,.97)
    pediment(b,0,15.12,2.72,20.49,4.39)
    for(const s of [-1,1]) {
      for(let j=1;j<20;j++) b.box(light,s*j*.5,19.29-j*.214,3.08,.29,.31,.36)
    }
    b.ball(stone,0,19.66,2.94,.41,.34,.29)
  })
}

export function engineRoom(b) {
  b.at(-23.4,.28,8.14,0,()=>{
    pitched(b,0,9.8,-10.62,12.16,21,2.67,'brick')
    for(const x of [-5.75,0,5.75]) {
      b.box('brick',x,5,.07,.61,10,.37)
      for(const y of [1,3.95,5.13,8.36,9.69]) b.box(light,x,y,.21,.84,.25,.62)
      b.cyl(stone,x,10.37,.11,.38,1.17,.06,4)
    }
    for(const x of [-2.85,2.85]) {
      arch(b,x,.05,.12,4.1,4.41,stone)
      for(const side of [-1,1]) {
        const u=x+side*1.02
        b.box('#8e2423',u,1.51,.27,1.99,3.28,.18)
        b.box('#b6402e',u,1.49,.38,1.72,2.99,.055)
        b.box('glass',u,2.25,.41,1.46,1.07,.05)
        b.rod('#8e2423',[u-.8,.14,.45],[u+.8,1.51,.45],.08)
        arch(b,x+side*.98,5.74,.13,1.31,2.89)
      }
    }
    cornice(b,0,9.31,.12,12.19)
    b.face(sign(b.materials,'engine','FIRE  STATION','#832f26'),0,4.94,.36,5.3,.8)
  })
}

export function dudley(b) {
  b.at(-40.5,.26,1.12,0,()=>{
    b.cyl(slate,0,9.87,-7,8.45,2.12,1.25,4,Math.PI/4)
    b.box(slate,0,8.83,-7,11.72,.31,14.75)
    for(const x of [-2.27,0,2.27]) {
      arch(b,x,5.81,.02,1.11,2.29)
      arch(b,x,.23,.02,1.4,3.55)
      b.box('timber',x,1.37,.17,1.31,2.69,.12)
    }
    for(const x of [-3.57,-1.19,1.19,3.57]) column(b,x,.16,1.94,4.15,.37)
    b.box(stone,0,4.49,1.05,8.37,.6,2.68)
    cornice(b,0,4.65,2.26,8.43)
    b.face(sign(b.materials,'dudley','DUDLEY HOUSE'),0,4.26,2.79,3.32,.55)
    for(const s of [-1,1]) b.at(s*5.58,0,-7,-s*Math.PI/2,()=>{
      for(const x of [-4.3,0,4.3]) for(const y of [.8,5.6]) arch(b,x,y,0,1.21,2.43)
    })
  })
}

export function gallery(b) {
  // Older red-brick gallery on the lawn, glazed link, then the tall, narrow
  // entrance wing which reaches much closer to View Street than the main hall.
  b.at(26.1,0,24.59,0,()=>{
    b.at(0,0,-15,Math.PI/2,()=>pitched(b,0,9.6,0,29.6,25.2,3.14,'brick','#8b9394'))
    for(const x of [-11.98,-11.1,-3.15,3.15,11.1,11.98]) {
      b.box(stone,x,4.72,.12,.53,9.38,.48)
      b.box(light,x,8.66,.25,.81,.42,.68)
      b.box(shadow,x,.41,.15,.84,1.29,.58)
    }
    for(const y of [1,5.62,8.48]) b.box(stone,0,y,.12,25.18,.19,.32)
    cornice(b,0,9.19,.27,25.34)
    b.box('brick',0,4.48,.37,5.64,10.14,.43)
    arch(b,0,.01,.71,3.58,7.53,light)
    b.box('glass',0,2.93,.86,3.28,5.57,.12)
    for(const x of [-1.42,0,1.42]) b.box(shadow,x,2.91,.97,.084,5.71,.11)
    for(const x of [-2.51,2.51]) b.box(light,x,4.37,.59,.48,9.35,.71)
    cornice(b,0,9.84,.73,6.18)
    pediment(b,0,10.11,.74,6.33,1.54)
    b.face(sign(b.materials,'gallery','BENDIGO  ART  GALLERY','#723f2e'),0,8.36,1,5.51,.7)
  })
  b.box('#46454a',.5,4.25,24.58,25.77,10.22,.33)
  for(let j=0;j<10;j++) b.box('glass',-11+j*2.53,4.27,24.8,2.38,9.27,.16)
  b.box('#5a3831',-17.35,4.24,43.17,9.69,10.16,.26)
  for(const x of [-20.36,-17.35,-14.34]) b.box('glass',x,3.75,43.34,2.84,8.96,.17)
  b.box('#373a3b',-17.35,3.94,44.15,9.74,.23,2.16)
  b.face('gallery',-17.35,4.85,43.49,8.7,1.13)
  for(let i=0;i<3;i++) pitched(b,-28.7+i*6.5,9.64,-20,6.2,34,1.41,'brick')
}

export function rifle(b) {
  // Follow the two road edges and the short diagonal corner of w1059815492.
  const red='#9b352b',lace='#383938',paper='#b3a07d'
  for(const [x,z,w,angle,n] of [[6.76,-1.73,14.79,Math.PI-.005,5],
    [-1.42,-.58,2.66,2.22,1],[-3.02,4.55,8.34,1.752,3]]) {
    b.at(x,0,z,angle,()=>{
      const corner=n===1,span=w+(corner?2.2:1.11)
      b.box(paper,0,4.01,0,w,8.46,.21)
      b.box('#4a4540',0,.22,.06,w,.48,.25)
      for(let j=0;j<n;j++) {
        const u=w*((j+.5)/n-.5)
        arch(b,u,.64,.19,1.43,2.67,stone)
        if(corner||j===1) b.box('#542d24',u,1.21,.36,1.53,2.63,.17)
        b.box(stone,u,5.85,.16,1.64,2.71,.23)
        b.box('window',u,5.79,.31,1.29,2.42,.09)
        b.box(light,u,7.25,.24,1.92,.17,.46)
        b.box(light,u,5.87,.38,1.36,.068,.08)
      }
      b.box(lace,0,3.73,1.07,span,.16,2.31)
      b.box(red,0,3.7,2.26,span,.26,.18)
      b.box(slate,0,7.8,1.07,span,.2,2.62,0,.22)
      b.box(red,0,7.48,2.3,span,.26,.19)
      for(const y of [3.96,4.83,7.2]) b.box(lace,0,y,2.1,span,.078,.09)
      for(let t=-span/2;t<span/2;t+=.25) {
        b.box(lace,t,4.38,2.11,.044,.92,.052)
        b.box(lace,t,7.31,2.11,.044,.39,.052)
      }
      for(let j=0;j<=n;j++) {
        const u=span*(j/n-.5)
        b.cyl(red,u,3.49,2.15,.094,7.86,.075,8)
        for(const y of [.17,3.16,4.88,7.02]) b.cyl(red,u,y,2.15,.15,.18,.13,8)
        for(const s of [-1,1]) b.rod(lace,[u,6.93,2.16],[u+s*.47,7.43,2.16],.046)
      }
      if(corner) {
        b.face(sign(b.materials,'rifle','Rifle  Brigade  Hotel','#322e2c','#fff8df','italic bold 76px Georgia'),0,4.37,2.27,4.29,1.08)
        b.ball(paper,0,7.6,2.1,1.45,1.15,.14)
        b.face(sign(b.materials,'rifleCrest','R I F L E','#a99673','#48352e'),0,7.99,2.26,1.94,.56)
        for(let j=0;j<12;j++) {
          const p=t=>[1.5*Math.cos(t),7.6+1.2*Math.sin(t),2.31]
          b.rod(red,p(j*Math.PI/12),p((j+1)*Math.PI/12),.092)
        }
      }
    })
  }
}
