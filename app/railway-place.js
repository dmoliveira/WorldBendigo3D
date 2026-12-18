import * as T from 'three'
import { Batch, canvasMap, sign } from './geometry.js'
import { envelope, pitched } from './masonry.js'

const half=Math.PI/2, cream='#ebc999', iron='#363839', trim='#ac8767'

// The old goods shed has two parallel gables. Each end has paired arched
// openings within a larger relieving arch, with an oculus between them.
function shedEnd(b,x,z,angle,entrance) {
  b.at(x,0,z,angle,()=>{
    const ring=(x,y,r,w,whole=false)=>{
      const geo=new T.RingGeometry(r,r+w,48,1,0,whole?2*Math.PI:Math.PI)
      b.shape(cream,geo,x,y,.27)
      geo.dispose()
    }
    for(const mid of [-6.33,6.33]) {
      ring(mid,3.86,4.63,.42)
      ring(mid,6.73,.74,.45,true)
      b.ball('glass',mid,6.73,.17,.8,.8,.09)
      for(let k=0;k<6;k++) {
        const dx=Math.sin(k*Math.PI/6)*.77,dy=Math.cos(k*Math.PI/6)*.77
        b.rod(iron,[mid-dx,6.73-dy,.29],[mid+dx,6.73+dy,.29],.026)
      }
      b.ball(trim,mid,6.73,.29,.21,.21,.054)
      for(const side of [-1,1]) {
        const u=mid+side*2.23
        ring(u,3.86,1.72,.44)
        b.box('window',u,1.92,.12,3.5,3.91,.14)
        b.ball('window',u,3.86,.12,1.79,1.79,.086)
        for(const v of [-1,1]) b.box('brick',u+v*1.94,1.83,.13,.42,4.04,.22)
        b.box('#86796b',u,5.85,.28,.32,.67,.24)
        b.box(iron,u,2.76,.25,.069,5.5,.08)
        for(const y of [2.42,3.2,3.86,4.52,5.11]) {
          const width=2*Math.sqrt(1.72**2-Math.max(0,y-3.86)**2)
          b.box(iron,u,y,.24,width,.083,.092)
        }
        if(entrance && side<0) {
          for(const dx of [-1.19,-.12,.12,1.19]) b.box(iron,u+dx,1.19,.28,.072,2.39,.09)
          for(const dx of [-.29,.29]) b.box('#ccc6ab',u+dx,1.19,.41,.051,.67,.05)
          b.face(sign(b.materials,'discovery','DISCOVERY','#12523d','#fff','bold 84px Arial'),u,2.84,.32,3.31,.65)
        } else {
          for(const dx of [-1.1,1.1]) b.box(iron,u+dx,1.18,.26,.065,2.35,.072)
          b.box('#756654',u,.37,.23,3.48,.73,.25)
        }
      }
      for(const dx of [-5.24,0,5.24]) b.box('#aba08c',mid+dx,3.83,.18,dx?2.06:1.06,.26,.31)
      for(const dx of [-1,1]) b.box(cream,mid+dx*3.17,8.92,.23,6.95,.28,.39,0,0,-dx*.39)
    }
  })
}

function discovery(b,physics,points) {
  const [a,bk,c,d]=points
  const x=(a[0]+d[0])/2,z=(a[1]+d[1])/2,y=physics.elevation(x,z)
  const angle=Math.atan2(d[1]-a[1],d[0]-a[0])
  const length=Math.hypot(bk[0]-a[0],bk[1]-a[1])
  envelope(b,physics,points,y,7.61,'brick')
  for(let i=1;i<points.length;i++) physics.wall(...points[i-1],...points[i],0,false)
  b.at(x,y,z,angle,()=>{
    // The Marketplace end is the entrance. The centreline shifts about
    // 30 cm across the length of the OSM plan.
    shedEnd(b,0,0,0,true)
    shedEnd(b,.3,-length,Math.PI,false)
    for(const side of [-1,1]) {
      pitched(b,.15+side*6.33,7.61,-length/2,12.66,length,2.61,'brick','#c4c4bf')
      for(let i=0;i<12;i++) b.box('#989992',side*6.33,10.21,-4-i*6.5,.69,.29,1.51)
    }
    for(let j=0;j<36;j++) b.box('#354450',4.01,9.46,-6-j*1.97,3.64,.12,1.9,0,0,.389)
  })
  for(const [[x,z],[u,v]] of [[a,bk],[c,d]]) {
    b.at(x,y,z,Math.atan2(v-z,u-x)+Math.PI,()=>{
      b.box(cream,-length/2,7.24,.11,length,.22,.32)
      b.box('#85715f',-length/2,3.81,.09,length,.21,.24)
      for(let j=0;j<12;j++) {
        const k=-(j+.5)*length/12
        b.box('brick',k-3.09,3.21,.16,.69,8.1,.35)
        b.box(cream,k-3.09,6.84,.23,.98,.29,.47)
        b.box('#725d51',k,2.13,.18,3.65,4.24,.13)
        b.ball('glass',k,4.17,.12,1.83,1.83,.097)
        b.box('glass',k,3.81,.22,3.68,.93,.12)
        for(let i=-3;i<=3;i++) b.box(iron,k+i*.48,3.98,.31,.054,1.33,.06)
        for(let i=-6;i<=6;i++) b.box('#634738',k+i*.257,1.71,.26,.225,3.42,.057)
        for(let i=0;i<21;i++) {
          const theta=(i+.5)*Math.PI/21
          b.box(cream,k+1.97*Math.cos(theta),4.17+1.97*Math.sin(theta),.23,.32,.302,.22,0,0,theta)
        }
      }
    })
  }
}

// Park the front of each coach at the mapped stop_position and use the
// incoming one-way service lane for its direction. Bays remain walkable.
function coach(b,physics,point,incoming) {
  const [x,z]=point,[a,d]=incoming
  const angle=Math.atan2(z-d,x-a),c=Math.cos(angle),s=Math.sin(angle)
  const rear=[x-11.5*c,z-11.5*s]
  const h=physics.elevation(x,z),back=physics.elevation(...rear)
  physics.wall(x-c,z-s,rear[0]+c,rear[1]+s,1.21,false)
  b.at(x-5.75*c,(h+back)/2,z-5.75*s,angle,()=>{
    b.box('#f0eddf',0,1.76,0,11.52,2.79,2.48)
    b.box('#c7c5bf',-.72,3.24,0,6.41,.26,2.19)
    b.box('iron',0,.49,0,11.68,.26,2.55)
    b.box('glass',5.79,2.06,0,.11,1.96,2.45)
    b.box('#6f3768',5.79,.95,0,.14,.42,2.49)
    b.face(sign(b.materials,'coach','BENDIGO','#201e28','#ffcb78','bold 88px monospace'),5.86,2.79,0,2.19,.42,-half)
    for(const side of [-1,1]) {
      const v=side*1.26
      b.box('#562752',0,1.12,v,11.54,.45,.05)
      b.box('#855584',-3.21,.94,v*1.01,4.17,.87,.055,0,0,-.19)
      for(let i=0;i<8;i++) b.box('glass',-5.03+i*1.42,2.28,v,1.39,1.32,.066)
      for(const u of [-3.6,3.48]) {
        for(const [r,material,d] of [[.52,'#2c2931',.045],[.31,cream,.16],[.19,iron,.21]]) {
          b.rod(material,[u,.51,v-side*.2],[u,.51,v+side*d],r,r,16)
        }
      }
      b.box('globe',5.81,.72,side*.91,.11,.19,.41)
      b.box('#bc392b',-5.79,.83,side*.93,.11,.45,.22)
      b.box(iron,5.52,2.31,side*1.49,.18,.61,.12)
      b.box(iron,5.49,2.55,side*1.32,.075,.09,.43)
    }
    for(const x of [4.62,5.19]) b.box('glass',x,1.67,-1.32,.53,2.53,.065)
  })
}

export function railwayPlace(scene,m,physics,data,plans,replaced) {
  const b=new Batch(m)
  discovery(b,physics,plans.get('w563005828'))
  replaced.add('w563005828')
  const rows=data.busBays.length
  m.bay=new T.MeshStandardMaterial({map:canvasMap(256,rows*128,ctx=>{
    ctx.fillStyle='#333038';ctx.fillRect(0,0,256,rows*128)
    ctx.font='bold 63px Arial';ctx.textAlign='center'
    for(let i=0;i<rows;i++) {
      ctx.fillStyle='#ec762e';ctx.fillRect(0,i*128,256,16)
      ctx.fillStyle='#ffffff';ctx.fillText(`Bay ${i+1}`,128,i*128+94)
    }
  })})
  for(const {point:[x,z],number} of data.busBays) {
    const stop=data.stops.get(number)
    const angle=stop?Math.atan2(stop[1]-z,stop[0]-x)-half:-.73
    b.at(x,physics.elevation(x,z),z,angle,()=>{
      b.cyl(iron,0,1.5,0,.061,3)
      b.box(iron,0,2.75,0,1.35,.69,.096)
      b.box('#dbd6c8',0,1.55,0,.52,.74,.13)
      for(const side of [-1,1]) {
        const buf=b.buffer('bay'),start=buf.uv.length
        b.face('bay',0,2.75,side*.053,1.32,.66,side<0?Math.PI:0)
        for(let i=start+1;i<buf.uv.length;i+=2) buf.uv[i]=(rows-number+.012+.976*buf.uv[i])/rows
        for(let i=0;i<7;i++) b.box(i?iron:'#b25b22',0,1.83-i*.09,side*.071,.41,i?.013:.06,.014)
      }
    })
    physics.wall(x,z,x,z,.1,false)
    if([3,8,10].includes(number)) {
      const lane=data.roads.find(r=>r.p.oneway==='yes' && r.points.at(-1).every((v,i)=>v===stop[i]))
      coach(b,physics,stop,lane.points.at(-2))
    }
  }
  b.emit(scene,true,330)
}
