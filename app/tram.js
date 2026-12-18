import * as T from 'three'
import { Batch, sign, clamp } from './geometry.js'
import { contains } from './city.js'

const stopRadius=16

// A return trip along the selected tram centrelines. The depot is a spur;
// the car reverses there en route to the lake, then reverses at Joss House.
export function line(rails) {
  const nodes=[],stops=[]
  let length=0
  function add(id,reverse=false) {
    const points=rails.get('w'+id).slice()
    if(reverse) points.reverse()
    for(const [x,z] of points) {
      const last=nodes.at(-1)
      if(last) {
        const ds=Math.hypot(x-last.x,z-last.z)
        if(ds<.001) continue
        length+=ds
      }
      nodes.push({x,z,length})
    }
  }
  function stop(name,x,z) {
    const nearest=nodes.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b)
    stops.push({name,...nearest})
  }
  add(263942884);add(263942885);add(219631307,true)
  stop('Central Deborah',-744,627)
  stop('Charing Cross',45,-22)
  add(179409963);add(219631310);add(211261344)
  const spur=[211261342,211261347,211261353]
  for(const id of spur) add(id)
  stop('Tramways Depot',951,-608)
  for(const id of spur.reverse()) add(id,true)
  add(211261346,true);add(1025381011);add(1014235162)
  add(796447048);add(796455910);add(796455898)
  stop('Lake Weeroona',1005,-1187)
  stop('Tysons Reef',946,-1532)
  stop('Joss House',1147,-2100)
  function sample(s) {
    let i=1
    while(i<nodes.length-1 && nodes[i].length<s) i++
    const a=nodes[i-1],b=nodes[i],k=(s-a.length)/(b.length-a.length)
    return [a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k]
  }
  return {stops,sample,length}
}

function carriage(m) {
  const group=new T.Group(),b=new Batch(m)
  const paint='#a7231e',cream='#f7e5bd',rail='#723324'
  b.box('iron',0,.49,0,10.35,.33,2.15)
  b.box('timber',0,.73,0,11.34,.16,2.34)
  b.box('#404343',0,3.18,0,11.68,.23,2.55)
  b.box('#625e56',0,3.38,0,9.55,.23,1.81)
  b.box('#ead5a9',0,3.54,0,9.05,.11,1.95)
  b.rod('iron',[-.85,3.58,0],[2.55,5.59,0],.045)
  b.rod('iron',[2.5,5.58,-.5],[2.5,5.58,.5],.056)
  const doors=[]
  for(const side of [-1,1]) {
    b.at(0,0,0,side<0?Math.PI:0,()=>{
      for(const x of [-3.55,-2.55,2.55,3.55]) {
        b.rod('iron',[x,.447,.61],[x,.447,.88],.357,.357,16)
        b.rod('#757369',[x,.447,.84],[x,.447,.89],.214,.214,12)
      }
      b.box(paint,0,1.23,1.16,8.63,1.13,.11)
      b.box(cream,0,2.94,1.16,11.29,.36,.15)
      b.box('gold',0,.82,1.227,8.61,.044,.032)
      b.box('gold',0,1.62,1.227,8.61,.047,.032)
      b.box(cream,0,1.76,1.16,8.66,.11,.15)
      b.face(sign(m,'tram','B E N D I G O','#a7231e','#ffde8f'),0,1.22,1.23,3.33,.56)
      for(let i=-4;i<=4;i++) {
        b.box(cream,i*1.065,2.23,1.16,.102,1.93,.135)
        b.box(rail,i*1.065,2.24,1.245,.05,1.02,.052)
      }
      b.box(rail,0,2.62,1.16,8.61,.044,.101)
      b.box(rail,0,1.08,.84,7.34,.21,.46)
      b.box('#395448',0,1.27,.97,7.34,.34,.2)
      for(const end of [-1,1]) {
        b.box(paint,end*5.49,1.23,1.15,.35,1.12,.13)
        b.box(cream,end*5.52,2.22,1.15,.26,1.34,.14)
        b.box('iron',end*4.83,.54,1.22,1.04,.12,.53)
        const d=new Batch(m),pair=new T.Group()
        d.box(rail,0,1.78,0,1,1.98,.078)
        d.box('glass',0,2.19,0,.78,.9,.09)
        d.box('gold',0,1.49,0,.94,.05,.125)
        d.emit(pair,false)
        pair.position.z=side*1.15
        doors.push({pair,end})
        group.add(pair)
      }
    })
    b.at(side*5.6,0,0,-side*Math.PI/2,()=>{
      b.box(paint,0,1.16,0,2.34,1.12,.18)
      b.box('iron',0,.56,.08,2.44,.23,.27)
      b.box(cream,0,1.69,.03,2.35,.16,.19)
      b.box(cream,0,2.93,0,2.34,.36,.19)
      for(const x of [-1.1,-.37,.37,1.1]) b.box(cream,x,2.27,0,.092,1.16,.12)
      b.face(sign(m,'destination','CITY   •   LAKE','#162827'),0,2.94,.12,1.85,.32)
      b.ball('globe',0,1.27,.18,.146,.146,.1)
      b.face(sign(m,'number','2 8','#a7231e'),.67,1.26,.104,.48,.28)
    })
  }
  b.emit(group,false)
  return {group,doors}
}

export function tramway(scene,m,game,physics) {
  const {sample,stops}=line(game.data.rails)
  const depot=stops[2].length
  const {group,doors}=carriage(m)
  scene.add(group)
  let s=stops[1].length-46,next=1,direction=1,v=0,dwell=0,delay=7
  let riding=false,seatEnd=1,opened=0,request=-1,bearing=0
  const p=game.p
  // The track doubles back on itself at the depot. Keep the cabin and
  // passenger facing the same way when the driver changes ends.
  const leadingEnd=()=>s===depot?-1:s<depot?direction:-direction
  function exitPoint() {
    const point=group.localToWorld(new T.Vector3(0,0,3.45))
    const blocked=game.data.buildings.some(({p,points})=>
      p.building!=='roof' && contains(points,point.x,point.z))
    return blocked ? group.localToWorld(new T.Vector3(0,0,-3.45)) : point
  }
  function call(index) {
    if(index<0 || riding) return
    s=stops[index].length
    direction=index===5?-1:1
    next=index+direction
    delay=0;v=0;dwell=13
  }
  const tram={
    position:group.position,stops,prompt:'',
    get riding(){return riding},
    get speed(){return v},
    get next(){return stops[next].name},
    reset(){riding=false},
    blocked(x,z,oldX,oldZ) {
      if(Math.hypot(x-group.position.x,z-group.position.z)>7) return false
      const gap=(a,b)=>{
        const px=a-group.position.x,pz=b-group.position.z
        const c=Math.cos(bearing),sn=Math.sin(bearing)
        return Math.max(Math.abs(px*c+pz*sn)-6,Math.abs(-px*sn+pz*c)-1.57)
      }
      return gap(x,z)<0 && gap(x,z)<gap(oldX,oldZ)
    },
    toggle() {
      if(riding) {
        riding=false
        const lateral=exitPoint()
        physics.warp(lateral.x,lateral.z)
        p.x=lateral.x;p.z=lateral.z;p.y=physics.elevation(p.x,p.z)+1.67
      } else if(request>=0) {
        call(request);request=-1
      } else if(dwell>0) {
        riding=true
        seatEnd=leadingEnd()
        dwell=Math.min(dwell,2.8)
        p.pitch=-.02
        p.yaw=bearing+seatEnd*Math.PI/2
      }
      game.sound.bell()
    },
    call,
    update(dt) {
      if(delay>0) delay-=dt
      else if(dwell>0) {
        dwell=Math.max(0,dwell-dt)
        if(dwell===0 && (riding || group.position.distanceTo(new T.Vector3(p.x,p.y,p.z))<70)) game.sound.bell()
      } else {
        const dist=Math.abs(stops[next].length-s)
        const rel=group.worldToLocal(new T.Vector3(p.x,p.y,p.z))
        const ahead=rel.x*leadingEnd()
        const pedestrian=!riding && Math.abs(rel.z)<1.78 && ahead>0 && ahead<8+v*v/7
        const desired=pedestrian?0:Math.min(10.8,Math.sqrt(dist*5))
        v+=clamp(desired-v,-dt*3.7,dt*2.3)
        s+=direction*Math.min(dist,v*dt)
        if(dist<.04) {
          s=stops[next].length
          if(next===0||next===5) direction*=-1
          next+=direction
          v=0;dwell=9
          if(riding || Math.hypot(p.x-group.position.x,p.z-group.position.z)<65) game.sound.bell()
        }
      }
      opened=clamp(opened+(dwell>.6?1:-1)*dt*2,0,1)
      for(const {pair,end} of doors) pair.position.x=end*(4.84-opened)
      const [x,z]=sample(s)
      const [a,b]=sample(s<=depot?s-3:s+3)
      const [c,d]=sample(s<=depot?Math.min(s+3,depot):Math.max(s-3,depot))
      const grade=physics.elevation(c,d)-physics.elevation(a,b)
      group.position.set(x,physics.elevation(x,z)+.1,z)
      const angle=Math.atan2(d-b,c-a)
      if(riding) p.yaw+=T.MathUtils.euclideanModulo(angle-bearing+Math.PI,Math.PI*2)-Math.PI
      bearing=angle
      group.rotation.set(0,-bearing,Math.atan2(grade,Math.hypot(c-a,d-b)),'YXZ')
      group.updateMatrixWorld()
      const gap=Math.hypot(x-p.x,z-p.z)
      request=-1
      tram.prompt=''
      if(riding) {
        const seat=group.localToWorld(new T.Vector3(3.76*seatEnd,2.18,.09))
        p.x=seat.x;p.z=seat.z;p.y=seat.y
        tram.prompt=dwell>0?'Leave tram':'Step off · Next: '+tram.next
      } else if(dwell>0 && gap<stopRadius) tram.prompt='Board tram · '+tram.next
      else {
        request=stops.findIndex(stop=>Math.hypot(stop.x-p.x,stop.z-p.z)<stopRadius)
        if(request>=0) tram.prompt='Call heritage tram'
      }
    }
  }
  return tram
}
