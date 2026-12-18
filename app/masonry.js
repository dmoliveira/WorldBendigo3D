import * as T from 'three'

const cream='#f1deb9', cap='#ffe8c2', base='#aa8965', half=Math.PI/2

export function arch(b,x,y,z,width,height,trim=cream,pointed=false) {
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

export function column(b,x,y,z,h,r=.26) {
  b.cyl(cream,x,y+h/2,z,r,h,r*.83)
  for(const [dy,w,t] of [[0,1.68,.34],[.36,1.34,.14],[h-.51,1.05,.12],[h-.32,1.39,.21],[h-.1,1.62,.2]]) {
    b.box(cap,x,y+dy,z,r*w*2,t,r*w*2)
  }
}

export function gable(b,x,y,z,width,h,material) {
  const tri=new T.Shape()
  tri.moveTo(-width/2,0);tri.lineTo(0,h);tri.lineTo(width/2,0);tri.closePath()
  const g=new T.ExtrudeGeometry(tri,{depth:.35,bevelEnabled:false})
  b.shape(material,g,x,y,z)
  g.dispose()
}

export function pediment(b,x,y,z,width,h) {
  const r=width*.5
  gable(b,x,y,z,width,h,'sandstone')
  b.box(cap,x,y,z,width+.5,.31,.95)
  for(const side of [-1,1]) {
    b.rod(cap,[x+side*(r+.16),y,z+.34],[x,y+h+.13,z+.34],.21,.21,8)
    b.rod(base,[x+side*r*.81,y+.16,z+.37],[x,y+h*.88,z+.37],.086)
  }
  b.ball(cream,x,y+h*.39,z+.4,.35,.36,.14)
}

// Ridge parallel to local Z. The near and far end triangles close the loft.
export function pitched(b,x,y,z,w,d,rise,end,roof='slate') {
  const slope=Math.atan2(rise,w/2)
  for(const s of [-1,1]) {
    b.box(roof,x+s*w/4,y+rise/2,z,Math.hypot(w/2,rise)+.49,.21,d+.68,0,0,-s*slope)
    b.box('#524e46',x+s*w/2,y,z,.24,.24,d+.55)
    b.at(x,y,z+s*(d/2-.29),s<0?Math.PI:0,()=>gable(b,0,0,0,w,rise,end))
  }
  b.box('#837c70',x,y+rise+.05,z,.28,.22,d+.78)
}

// Walls, cap and physics all take the same closed plan in projected metres.
export function envelope(b,physics,points,y,height,material) {
  const shape=new T.Shape(points.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z)))
  const cap=new T.ShapeGeometry(shape)
  b.shape('#646362',cap,0,y+height,0,1,1,1,0,-half)
  cap.dispose()
  const clockwise=T.ShapeUtils.isClockWise(shape.getPoints())
  const tile=b.materials[material]?.userData.tile||1
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i-1],[u,v]=points[i],w=Math.hypot(u-x,v-z)
    const angle=Math.atan2(v-z,u-x)+(clockwise?Math.PI:0)
    const cx=(x+u)/2,cz=(z+v)/2
    const bottom=Math.min(physics.elevation(x,z),physics.elevation(u,v),y)-1
    const h=y+height-bottom
    b.face(material,cx,bottom+h/2,cz,w,h,angle,w/tile,h/tile)
    b.box('#e0cdae',cx,y+height,cz,w+.12,.23,.29,angle)
    b.box('#918473',cx,y-.49,cz,w+.12,1.54,.24,angle)
  }
}
