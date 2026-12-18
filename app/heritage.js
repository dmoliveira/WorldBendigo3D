import { Batch, TAU, sign } from './geometry.js'
import { arch, column, envelope, gable, pediment, pitched } from './masonry.js'
import { capital, dudley, engineRoom, gallery, rifle } from './view-street.js'
import { daiGumSan } from './dai-gum-san.js'
import { railwayStation } from './station.js'
import { railwayPlace } from './railway-place.js'

const half=Math.PI/2,cream='#f1dfbb',stone='#dbbf97',slate='#555d60'

function memorialHall(b) {
  // The front loggia and rooftop band rotunda share an axis. The rear
  // extension turns towards the creek, away from the Pall Mall frontage.
  b.at(-5,0,18.98,.016,()=>{
    b.box(stone,0,3.23,-.14,23.73,7.36,.58)
    for(let j=-3;j<=3;j++) {
      const x=j*3.3
      arch(b,x,.45,.27,2.64,5.16,cream)
      b.box('bronze',x,2.38,.39,2.02,3.36,.16)
      for(const s of [-1,1]) b.box('gold',x+s*.93,2.37,.48,.036,3.25,.036)
      for(let k=0;k<13;k++) b.box('#aa884c',x,1.1+k*.19,.481,1.65,.021,.025)
    }
    for(let i=0;i<8;i++) {
      const x=(i-3.5)*3.3
      column(b,x,.16,.61,5.76,.32)
      b.cyl(cream,x,7.28,.42,.27,1.11)
      b.ball(cream,x,7.95,.42,.26)
    }
    for(const y of [5.92,6.89,7.71]) b.box(cream,0,y,.54,24.16,.24,1.12)
    for(let i=0;i<58;i++) b.box(cream,(i-28.5)*.41,7.34,.64,.16,.63,.16)
    b.face(sign(b.materials,'rsl','SOLDIERS   MEMORIAL   INSTITUTE','#a18b69'),0,6.41,1.08,12.32,.76)
  })
  b.at(-5,6.95,12.5,0,()=>{
    const copper='#506e69'
    b.cyl(stone,0,.39,0,6.47,.78,6.47,8,Math.PI/8)
    for(let j=0;j<8;j++) b.at(0,0,0,j*TAU/8,()=>{
      column(b,0,.77,5.41,4.47,.31)
      b.box(cream,0,5.26,5.56,4.74,.36,.88,Math.PI/8)
    })
    b.cyl(cream,0,5.38,0,6.45,.4,6.45,8)
    for(const [r,top,y,h] of [[6.6,5.76,5.6,2.4],[5.76,4.22,8,1.86],[4.22,1.22,9.86,1.44]]) {
      b.cyl(copper,0,y+h/2,0,r,h,top,8)
      for(let j=0;j<8;j++) {
        const a=j*TAU/8,c=Math.cos(a),s=Math.sin(a)
        b.rod('#9daca0',[r*s,y,r*c],[top*s,y+h,top*c],.085)
      }
    }
    for(let j=0;j<8;j++) b.at(0,0,0,(j+.5)*TAU/8,()=>{
      gable(b,0,5.57,5.64,2.32,1.78,cream)
      b.box('window',0,6.13,6.02,.62,.75,.11)
    })
    b.cyl(cream,0,12,0,1.08,1.45,1.08,8)
    b.cyl(copper,0,13.46,0,1.4,1.61,.11,8)
    b.cyl('gold',0,15.58,0,.058,3.42)
  })
  for(const s of [-1,1]) b.at(s>0?7.27:-16.91,0,4,-s*half,()=>{
    for(const x of [-8,-4,0,4,8]) arch(b,x,1,.1,1.86,3.96)
  })
}

function beehive(b) {
  // The nine-bay elevation spans both adjoining street lots. The passage
  // through to the mall is considerably narrower than the Pall Mall end.
  b.at(-6.27,0,47.91,.007,()=>{
    for(const y of [4.4,8.72,13.12]) {
      b.box(stone,0,y-.18,0,29.48,.18,.41)
      b.box(cream,0,y,.06,29.53,.24,.68)
    }
    for(let i=-4;i<=4;i++) {
      const x=i*3.24
      for(const y of [5.12,9.51]) arch(b,x,y,.21,1.39,2.97)
      b.box('window',x,1.64,.18,3.14,3.86,.32)
      b.box('#564038',x-1.56,1.86,.42,.19,4,.16)
      b.box('gold',x,2.75,.38,3.16,.083,.1)
      if(i%2===0) b.rod('iron',[x,5,.38],[x,3.57,2.57],.037)
    }
    for(const s of [-1,1]) for(const x of [4.88,14.3]) for(const y of [4.53,8.9]) column(b,s*x,y,.41,4.02,.19)
    for(let x=-14.35;x<=14.35;x+=.46) b.box(cream,x,13.64,.1,.19,.82,.18)
    b.box(cream,0,14,.14,29.38,.24,.46)
    pediment(b,0,13.39,.29,11.85,2.13)
    b.box('#4b3c32',0,3.52,1.44,29.44,.24,2.83)
    b.box('#c4a372',0,3.58,2.82,29.52,.47,.18)
    b.face(sign(b.materials,'beehive','BEEHIVE   PLAZA','#40372b'),0,3.57,2.94,7.57,.77)
  })
}

function depot(b) {
  const green='#17463f',iron='#adc0bb'
  // Five mapped sidings enter the paired gables, with a sixth in the
  // eastern shed. In this frame the arrival yard is at negative Z.
  for(const [x,z,w,d] of [[-6.24,-34,11.1,67],[4.78,-34.05,10.96,67],[14.29,-37.4,7.65,70.5]]) {
    pitched(b,x,6,z+d/2,w,d,2.49,x>10?'brick':cream,iron)
    b.at(x,0,z,Math.PI,()=>{
      for(const s of [-1,1]) {
        b.rod(green,[s*w*.52,6,.31],[0,8.51,.31],.154)
        b.box(green,s*w*.491,3.04,.19,.21,6.38,.4)
        b.box('window',s*.77,6.97,.15,1.36,1.14,.18)
        for(let k=1;k<4;k++) b.box(cream,s*(.16+k*.33),6.97,.26,.037,1.14,.06)
      }
      b.box(green,0,6.19,.17,w,.25,.4)
      b.box(green,0,7.61,.18,3.33,.14,.34)
    })
  }
  for(const x of [-7.31,-3.41,0,3.25,7.42,14.6]) b.at(x,0,x>10?-37.51:-34.24,Math.PI,()=>{
    b.box(green,0,2.43,0,3.24,5.78,.2)
    b.box('#343b3b',0,2.13,.15,2.96,5.1,.18)
    for(let i=0;i<13;i++) b.box('#84928d',0,.04+i*.36,.28,2.84,.324,.07)
    b.box('window',0,2.13,.33,2.84,.48,.08)
    for(const s of [-1,1]) b.box(cream,s*.44,2.14,.38,.052,.54,.035)
  })
  b.face(sign(b.materials,'workshop','BENDIGO   TRAMWAYS','#126056','#fff5d9','bold 64px Arial'),0,5.48,-34.72,10.81,1.45,Math.PI)
  for(const s of [-1,1]) {
    b.at(s>0?18.69:-12.42,0,-4,-s*half,()=>{
      for(let i=-2;i<=2;i++) {
        b.box(green,i*4.23,3.16,0,3.73,2.76,.21)
        for(let j=-1;j<=1;j++) b.box('window',i*4.23+j*1.2,3.17,.13,1.09,2.49,.08)
      }
    })
  }
  b.box('brick',-14,3,-31,4.25,6.01,29.53)
  pitched(b,-14,6,-31,4.43,29.5,1.68,'brick',iron)
}

function cross(b,x,y,z) {
  b.box(cream,x,y,z,.16,1.68,.16)
  b.box(cream,x,y+.23,z,1.21,.14,.16)
}

function stPaul(b) {
  b.at(-10.79,0,-.25,half,()=>pitched(b,0,11.78,0,14.16,26.5,5.17,'brick'))
  pitched(b,9.18,11.78,.28,13.45,23.72,5.17,'brick')
  b.at(18.11,0,0,half,()=>pitched(b,0,11.78,0,17.41,4.33,3.63,'brick'))
  for(const s of [-1,1]) {
    b.at(-10,0,s*7.3-.25,s<0?Math.PI:0,()=>{
      for(let j=-3;j<=2;j++) {
        const x=j*3.83
        arch(b,x,2.01,.12,1.49,6.7,stone,true)
        b.box('brick',x+1.83,4.27,.27,.62,10.34,.76)
        b.box(stone,x+1.83,9.47,.31,.74,.24,.92)
      }
    })
    b.at(9.24,0,s*11.95+.27,s<0?Math.PI:0,()=>{
      for(const x of [-3,0,3]) arch(b,x,1.87,.22,2.24,9.69,stone,true)
      cross(b,0,17.51,.02)
    })
  }
  // Square clock tower at the Myers Street end, not over the crossing.
  b.at(-20.66,0,-.22,half,()=>{
    b.box('brick',0,14.24,0,8.48,31.42,8.48)
    for(const y of [6.76,14.12,21.85,29.58]) b.box('#995f47',0,y,0,8.99,.35,8.99)
    for(let j=0;j<4;j++) b.at(0,0,0,j*half,()=>{
      b.box('brick',3.94,14,3.93,1.19,31.65,1.19)
      b.cyl('brick',3.95,31.18,3.94,.89,3.27,.23,4,Math.PI/4)
      for(const y of [.32,6.75,14.11,21.86]) b.box(stone,3.94,y,3.93,1.35,.17,1.33)
      for(const s of [-1,1]) {
        arch(b,s,15.02,4.31,1.08,3.33,stone,true)
        arch(b,s,23.18,4.31,1.47,4.98,stone,true)
      }
      b.face('clock',0,19.93,4.31,2.44,2.44)
      for(let i=-5;i<=5;i++) b.box('#714236',i*.46,28.94,4.3,.2,.41,.1)
    })
    arch(b,0,7.76,4.38,3.12,5.77,stone,true)
    arch(b,0,.11,4.41,3.54,5.91,cream,true)
    b.box('timber',0,1.61,4.6,3.28,3.31,.23)
    for(const s of [-1,1]) {
      b.rod(cream,[s*2.18,2.65,4.51],[0,6.28,4.51],.18)
      b.box(cream,s*2.18,1.24,4.48,.37,2.91,.31)
      b.box('#492920',s*.86,1.59,4.73,1.43,2.91,.09)
      for(let k=0;k<6;k++) b.box('#855141',s*(.22+k*.245),1.57,4.8,.07,2.85,.06)
      b.box('gold',s*.18,1.47,4.88,.065,.53,.1)
    }
    cross(b,0,30.68,4.21)
  })
}

function stAndrew(b) {
  const render='#eee2c8'
  b.at(-10.07,0,-.76,half,()=>pitched(b,0,9.46,0,11.1,15.52,5.11,render,'#844c38'))
  pitched(b,2.34,9.46,0,9.21,20.34,4.51,render,'#844c38')
  b.at(-17.98,0,-.75,half,()=>{
    arch(b,0,5.21,.22,3.65,6.91,stone,true)
    for(let i=-2;i<=2;i++) b.box(render,i*.58,7.52,.37,.08,4.64,.14)
    cross(b,0,15.01,0)
    for(const x of [-5.18,5.18]) {
      b.box(render,x,4.71,0,.68,10.93,.84)
      b.cyl(cream,x,10.81,.01,.56,1.36,0,4,Math.PI/4)
    }
    b.box(render,0,2.15,.39,6.28,5.33,1)
    gable(b,0,4.8,.62,6.34,1.11,render)
    for(const x of [-1.83,0,1.83]) {
      const h=x?3.11:3.87
      b.box('timber',x,h/2+.23,1,x?1.24:2.01,h,.14)
      gable(b,x,h+.22,.77,x?1.22:2,.51,'#60302a')
    }
    for(let j=0;j<4;j++) b.box('#a69c87',0,.24-.15*j,1.12+.28*j,6.31,.27,.34)
    b.box('#dfd4bc',-4.14,5.66,-1.52,3.31,13.57,3.99)
    for(const x of [-5.68,-2.67]) b.box(render,x,6.52,.54,.39,13.97,.45)
    for(const y of [5,11.33,12.54]) b.box(stone,-4.14,y,.52,3.68,.25,.55)
    arch(b,-4.14,6.41,.7,1.62,3.72,render,true)
    for(let j=0;j<9;j++) b.box(slate,-4.14,6.69+j*.22,.83,1.38,.11,.17)
    arch(b,-4.14,.93,.68,1.12,3.34,render,true)
    arch(b,4.16,.93,.28,1.02,3.34,stone,true)
  })
  for(const s of [-1,1]) b.at(-9.86,0,s*5.65-.76,s<0?Math.PI:0,()=>{
    for(const x of [-5,-1.7,1.7,5]) arch(b,x,1.74,.14,1.44,5.54,cream,true)
  })
}

function forest(b) {
  pitched(b,-1,9.71,-3.44,14,25.41,5.21,'#958269')
  pitched(b,-1,9.71,11.51,10.32,6.34,3.49,stone)
  b.at(-1,0,-16.27,Math.PI,()=>{
    for(const x of [-2.12,0,2.12]) arch(b,x,5.14,.22,1.48,x?5.48:6.97,cream,true)
    for(const x of [-6.5,-3.8,3.8,6.5]) {
      b.box('#ab967a',x,4.44,.28,.78,10.19,1.05)
      b.cyl(cream,x,10.67,.26,.61,2.43,.08,4,Math.PI/4)
    }
    arch(b,0,.01,.39,2.63,4.66,cream,true)
    b.box('timber',0,1.23,.56,2.41,2.63,.21)
    cross(b,0,15.13,0)
  })
  for(const s of [-1,1]) b.at(-1+s*7.05,0,-7,-s*half,()=>{
    for(const x of [-6,-2,2,6]) arch(b,x,2,.16,1.42,6.23,cream,true)
  })
}

function bridgeHotel(b) {
  // The map joins the hotel to its much larger, lower rear additions.
  // Reserve the two-storey Edwardian treatment for Bridge and Water streets.
  b.box('brick',-5.22,5.86,3.64,17.15,4.18,18.51)
  b.box('brick',-6.26,5.86,-6.6,15.09,4.18,2.08)
  const white='#f5e9d2',grey='#8b8b81'
  for(const [x,z,w,a,n] of [[-6.31,-7.77,15.16,Math.PI,4],[2.32,-6.61,3,Math.PI*1.25,1],[3.51,3.68,18.66,-half,5]]) {
    b.at(x,0,z,a,()=>{
      b.box('brick',0,3.51,0,w,9.17,.36)
      b.box('#574338',0,.04,.16,w,.88,.18)
      b.box(white,0,8.46,.18,w,1.43,.52)
      for(const y of [3.83,7.78,9.15]) b.box(grey,0,y,.38,w+.08,.17,.4)
      for(let i=0;i<n;i++) {
        const u=w*((i+.5)/n-.5)
        for(const y of [1.94,5.87]) {
          b.box(white,u,y,.23,1.71,2.52,.14)
          b.box('window',u,y,.33,1.5,2.27,.1)
          b.box(white,u,y+.35,.4,1.52,.073,.07)
          b.box(white,u,y-1.31,.31,1.89,.21,.42)
        }
        if(i===1||n===1) {
          b.box('timber',u,1.34,.47,2.04,3.38,.14)
          for(const s of [-1,1]) b.box('glass',u+s*.47,1.82,.56,.78,1.94,.08)
        }
      }
      if(n===1) {
        b.ball(white,0,9.14,.24,1.47,1.05,.19)
        b.face(sign(b.materials,'bridgeDate','1913','#928879'),0,9.38,.46,1.31,.58)
      } else {
        b.face(sign(b.materials,'bridge','THE   BRIDGE   HOTEL','#ece4cf','#2e3a34'),0,8.47,.47,8.43,.99)
        for(const s of [-1,1]) b.box(white,s*(w/2-.28),8.83,.38,.51,1.65,.49)
      }
    })
  }
  for(let j=0;j<12;j++) {
    b.box('window',3.52,2.13,16+j*6, .16,1.81,3.38)
    b.box(stone,3.51,1.13,16+j*6,.39,.17,3.74)
  }
}

function ulumbarra(scene,m,physics) {
  // The footway w1075234574 cuts through wall w1075234576. Its intersection
  // fixes the axis for the gate, terrace and the ramp in world.rs.
  const b=new Batch(m),x=182,z=-616.9,angle=2.964,y=physics.elevation(x,z)
  const world=(u,v)=>[x+u*Math.cos(angle)-v*Math.sin(angle),z+u*Math.sin(angle)+v*Math.cos(angle)]
  b.at(x,y,z,angle,()=>{
    for(const s of [-1,1]) {
      const end=s<0?-18.78:23.25
      b.box('brick',(end+1.21*s)/2,1.78,0,Math.abs(end)-1.21,6.53,.62)
      b.box('#774333',(end+1.21*s)/2,5.06,0,Math.abs(end)-1.21,.19,.82)
      physics.wall(...world(s*1.21,0),...world(end,0),.31,false)
      const u=s<0?-24.8:25
      b.cyl('brick',u,2.91,0,1.87,10.12,1.87,8)
      for(const h of [4.96,7.71]) b.cyl(cream,u,h,0,1.98,.23,1.98,8)
      b.cyl('slate',u,8.65,0,2.21,1.56,.1,8)
      for(const h of [2.49,6.46]) {
        b.box(cream,u,h,1.84,.79,1.36,.2)
        b.box('window',u,h,1.96,.27,.98,.12)
      }
      for(const j of [3.17,10.13]) {
        arch(b,s*j,.07,.42,2.59,3.61,'#b27a54')
        for(let k=-3;k<=3;k++) b.box('iron',s*j+k*.32,1.53,.59,.041,3.37,.05)
      }
      b.box('brick',s*5.51,2.72,.29,.99,5.74,.96)
      b.box(cream,s*5.51,5.62,.3,1.25,.25,1.21)
    }
    b.box('brick',0,4.37,0,11.26,1.48,.73)
    b.face(sign(m,'ulumbarra','U L U M B A R R A','#703322'),0,4.36,.39,7.13,.86)
    pitched(b,0,6.74,-17.64,11.91,23.13,3.66,'sandstone')
    b.box('sandstone',0,3.21,-6.09,11.97,6.92,.27)
    for(const j of [-1,0,1]) arch(b,j*1.28,5.26,-5.82,.86,j?1.74:2.55)
    for(const s of [-1,1]) b.box('timber',s*.71,1.36,-5.78,1.38,3.43,.23)
    // Leave the east–west path on the landing open between the two flights.
    const floor=(u,v)=>physics.elevation(...world(u,v))-y
    for(const [start,end,n] of [[0,10.2,16],[13.1,21.4,13]]) {
      const run=(end-start)/n
      for(let j=0;j<n;j++) {
        const v=start+(j+.5)*run,top=floor(0,v)+.14
        b.box('#807c72',0,top-.33,v,11.64,.66,run+.01)
        b.box('#b4afa1',0,top,v+run/2-.04,11.62,.037,.073)
        for(const s of [-1,1]) {
          b.box('brick',s*5.97,top-.14,v,.58,.88,run+.012)
          b.box('#935d47',s*5.97,top+.31,v,.62,.075,run+.02)
          if(j%3===0) b.box('globe',s*5.67,top+.17,v,.06,.08,.18)
        }
      }
      for(const u of [-5.61,0,5.61]) {
        const a=start+.27,c=end-.27
        for(let j=0;j<=6;j++) {
          const v=a+(c-a)*j/6
          b.cyl('iron',u,floor(u,v)+.47,v,.046,1.22)
        }
        b.rod('iron',[u,floor(u,a)+1.08,a],[u,floor(u,c)+1.08,c],.058)
        physics.wall(...world(u,a),...world(u,c),.06,false)
      }
    }
  })
  b.emit(scene,true,360)
}

export function heritage(scene,m,physics,sites,data) {
  const buildings=new Map(data.buildings.map(b=>[b.id,b.points]))
  const replaced=new Set(['w379003061','ms:72005'])
  daiGumSan(scene,m,physics,data,buildings)
  railwayStation(scene,m,physics,data,buildings,replaced)
  railwayPlace(scene,m,physics,data,buildings,replaced)
  // The block-level outline omits the Bridge Hotel's documented chamfer.
  // Join points on its two mapped street edges, retaining the original map.
  const hotel=buildings.get('w351839525')
  const corner=hotel.findIndex(([x,z])=>Math.hypot(x-466.2,z+768.8)<.2)
  if(corner<=0 || corner>=hotel.length-1) throw new Error('Review the Bridge Hotel street corner')
  const along=step=>{
    const [x,z]=hotel[corner],[u,v]=hotel[corner+step]
    const t=2.15/Math.hypot(u-x,v-z)
    return [x+t*(u-x),z+t*(v-z)]
  }
  buildings.set('w351839525',[...hotel.slice(0,corner),along(-1),along(1),...hotel.slice(corner+1)])
  // Index into the handoff for the datum; the point and the building way
  // need not have the same ID. Only the mapped walls block movement.
  function model(i,angle,draw,h,material,ids=[sites[i].id],dy=0) {
    const {x,z,ground}=sites[i],y=ground+dy
    const b=new Batch(m)
    for(const id of ids) {
      const points=buildings.get(id)
      for(let j=1;j<points.length;j++) physics.wall(...points[j-1],...points[j],0,false)
      if(h) envelope(b,physics,points,y,h,material)
      replaced.add(id)
    }
    b.at(x,y,z,angle,()=>draw(b))
    b.emit(scene,true,490)
  }
  model(4,.818,gallery,9.55,'brick')
  model(5,.818,capital,0,null,['study:H0119'])
  model(5,.818,engineRoom,10,'brick',['study:H1334'])
  model(5,.818,dudley,9,'brick',['study:H0793'])
  model(6,.818,rifle,8.41,'#b3a07d',['w1059815492'])
  model(7,.76,forest,9.7,'sandstone',undefined,-.9)
  model(12,-.74,memorialHall,6.94,'sandstone',undefined,.39)
  model(16,0,()=>{},10.1,'brick',['w329659393'])
  model(16,0,()=>{},6.54,'brick',['w1075234577','w1075239015'])
  ulumbarra(scene,m,physics)
  model(17,-.117,depot,6,'#c5c1ad',undefined,-.26)
  model(21,.839,stPaul,11.76,'brick',undefined,-.45)
  model(22,.84,stAndrew,9.44,'#e5dcc6',undefined,-.52)
  model(25,0,()=>{},5.52,'#aaa79b',['w276152471','w1414032105'])
  model(27,.405,bridgeHotel,4.27,'brick',['w351839525'])
  model(29,2.403,beehive,13.1,'sandstone',[sites[29].id,'w838398584'],-.57)
  return replaced
}
