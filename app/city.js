import * as T from 'three'
import { Batch, TAU, canvasMap, random } from './geometry.js'
import { cladding, cottage, frontage, streetIndex } from './neighbourhood.js'

export function project([lon,lat]) {
  return [(lon-144.278283493)*89295,(-36.75960689-lat)*110979]
}
export function coordinates(x,z) {
  return {lon:144.278283493+x/89295,lat:-36.75960689-z/110979}
}
export function mapLink(id,{lon,lat}) {
  const type={n:'node',w:'way',r:'relation'}[id[0]]
  if(type) return `https://www.openstreetmap.org/${type}/${id.slice(1).split('_')[0]}`
  const y=lat.toFixed(6),x=lon.toFixed(6)
  return `https://www.openstreetmap.org/?mlat=${y}&mlon=${x}#map=19/${y}/${x}`
}
export function localData(data,infill) {
  const result={buildings:[],roads:[],parks:[],trees:[],rails:new Map(),walls:new Map(),lake:null,
    ponds:[],creeks:[],railway:new Map(),platforms:new Map(),busBays:[],stops:new Map(),buffers:[]}
  for (const {id,geometry:g,properties:p} of data.features) {
    const coords=g.coordinates
    if (g.type==='Polygon') {
      const points=coords[0].map(project)
      if (id==='r7324151_0') result.lake=coords.map(ring=>ring.map(project))
      else if(p.natural==='water') result.ponds.push(points)
      if(p.building) result.buildings.push({id,p,points,estimate:infill?.heights[id]})
      else if(['park','pitch','garden'].includes(p.leisure)) result.parks.push(points)
    } else if (g.type==='LineString') {
      if(p.railway==='tram') result.rails.set(id,coords.map(project))
      if(p.railway==='rail') result.railway.set(id,coords.map(project))
      if(p.railway==='platform' && /^Platform [12]$/.test(p.name)) result.platforms.set(id,coords.map(project))
      if(!p.tunnel && ['stream','canal'].includes(p.waterway)) result.creeks.push({p,points:coords.map(project)})
      if(p.barrier==='wall') result.walls.set(id,coords.map(project))
      if(p.highway) result.roads.push({id,p,points:coords.map(project)})
    } else if(g.type==='Point') {
      if(p.natural==='tree') result.trees.push(project(coords))
      if(p.railway==='buffer_stop') result.buffers.push(project(coords))
      if(p.public_transport) {
        const bay=/^Bendigo Station \(Bay (\d+)\)$/.exec(p.name)
        if(bay && p.highway==='bus_stop') result.busBays.push({id,number:+bay[1],point:project(coords)})
        if(bay && p.public_transport==='stop_position') result.stops.set(+bay[1],project(coords))
      }
      if(p.railway==='station') {
        const [x,z]=project(coords),[lon,lat]=coords
        result.station={id,x,z,lon,lat}
      }
    }
  }
  const fitted=new Set(infill?.fitted)
  for(const [id,building,estimate,ring] of infill?.buildings || []) {
    result.buildings.push({id,p:{building},points:[...ring,ring[0]],estimate,fitted:fitted.has(id)})
  }
  return result
}
export function contains(ring,x,z) {
  let inside=false
  for(let i=1;i<ring.length;i++) {
    const [a,b]=ring[i-1],[u,v]=ring[i]
    if((b>z)!==(v>z) && x < (u-a)*(z-b)/(v-b)+a) inside=!inside
  }
  return inside
}
export function ground(scene,m,maps,physics) {
  m.ground=new T.MeshStandardMaterial({roughness:.9})
  m.ground.onBeforeCompile=shader=>{
    for(const key of ['centre','region','lawn','path','asphalt']) shader.uniforms[key+'Map']={value:maps[key]}
    shader.vertexShader='varying vec2 local;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocal=position.xz;')
    shader.fragmentShader=`varying vec2 local;
      uniform sampler2D centreMap,regionMap,lawnMap,pathMap,asphaltMap;\n`+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 pos=local+vec2(0.,80.);
      vec3 coarse=texture2D(regionMap,(local-vec2(460.,-900.))/3800.+.5).rgb;
      vec3 detail=texture2D(centreMap,pos/1024.+.5).rgb;
      vec3 splat=mix(detail,coarse,smoothstep(486.,510.,max(abs(pos.x),abs(pos.y))));
      vec3 lawn=texture2D(lawnMap,local/4.).rgb;
      vec3 paving=texture2D(pathMap,local/3.2).rgb;
      vec3 street=texture2D(asphaltMap,local/3.).rgb;
      float grain=texture2D(lawnMap,local/19.).g;
      vec3 pavement=mix(paving*vec3(.87,.92,1.03),lawn*vec3(.89,1.2,.88),splat.g);
      diffuseColor.rgb=mix(pavement,street,splat.r)*splat.b*(.85+.8*grain);
    `)
  }
  // Adjacent patches share edge samples. Height and movement use the same grid.
  // Keep the 10 m samples when refining the garden, entrance and rail yard.
  function samples(start,length,step,detail) {
    const ticks=[]
    for(let i=start;i<start+length;i+=step) {
      ticks.push(i)
      if(detail && i>=detail[0] && i<detail[1]) {
        for(let j=detail[2]||1;j<step;j+=detail[2]||1) ticks.push(i+j)
      }
    }
    ticks.push(start+length)
    return ticks
  }
  for(let ix=-1040;ix<1960;ix+=250) for(let iz=-2780;iz<980;iz+=250) {
    const h=Math.min(250,980-iz)
    const terrace=(ix===-40 || ix===210) && iz===-780
    const garden=ix===210 && iz===-530
    const station=(ix===210 || ix===460) && (iz===470 || iz===720)
    const step=iz===-280 || iz===-30 ? (ix===-40 || ix===210 ? 2 : 5) : 10
    const xs=samples(ix,250,step,terrace?[140,230]:garden?[390,440]:station?[310,530,2]:null)
    const zs=samples(iz,h,step,terrace?[-650,-580]:garden?[-530,-490]:station?[560,760,2]:null)
    const geo=new T.PlaneGeometry(250,h,xs.length-1,zs.length-1)
    const p=geo.attributes.position
    let k=0
    for(const z of zs) for(const x of xs) p.setXYZ(k++,x,physics.elevation(x,z),z)
    geo.computeVertexNormals()
    const tile=new T.Mesh(geo,m.ground)
    tile.receiveShadow=true
    scene.add(tile)
  }
}

function facadeMap(i) {
  return canvasMap(384,512,(c,w,h)=>{
    const colors=['#f4dbb9','#dba465','#d7cebb','#ad5741','#e0c093','#bd9268','#bcb7ad']
    c.fillStyle=colors[i]; c.fillRect(0,0,w,h)
    const rand=random(280+i)
    for(let row=0;row<32;row++) {
      const y=row*16
      for(let x=-32*(row%2);x<w;x+=64) {
        c.fillStyle=`rgba(50,21,15,${rand()*.10})`
        c.fillRect(x,y,63,15)
      }
    }
    function trim(x,y,a,b) {
      c.fillStyle='#56281060'; c.fillRect(x+4,y+6,a,b)
      c.fillStyle='#d0b799'; c.fillRect(x,y,a,b)
      c.fillStyle='#ffeccc'; c.fillRect(x,y,a,b*.43)
    }
    trim(0,0,w,21);trim(0,33,w,8)
    for (const x of [4,352]) {
      trim(x,49,28,424)
      trim(x-4,59,36,23)
      trim(x-4,445,36,31)
    }
    const left=95, right=w-left, y=196, ry=i%3===0?0:95
    const path=new Path2D()
    path.moveTo(left,410)
    path.lineTo(left,y)
    path.ellipse(192,y,97,ry,0,Math.PI,TAU)
    path.lineTo(right,410);path.closePath()
    c.lineWidth=43;c.strokeStyle='#856041';c.stroke(path)
    c.lineWidth=34;c.strokeStyle='#ebd3af';c.stroke(path)
    c.lineWidth=12;c.strokeStyle='#48352b';c.stroke(path)
    const g=c.createLinearGradient(0,140,0,420)
    g.addColorStop(0,'#1a2227');g.addColorStop(.35,'#597284');g.addColorStop(.45,'#334551');g.addColorStop(1,'#12191e')
    c.fillStyle=g;c.fill(path)
    c.fillStyle='#a08b6a'
    c.fillRect(left,y,194,7);c.fillRect(left,296,194,7)
    c.fillRect(189,y-ry,7,410-y+ry)
    trim(57,421,270,17)
    trim(172,y-ry-30,40,43)
    trim(0,481,w,23)
    const shadow=c.createLinearGradient(0,0,0,100)
    shadow.addColorStop(0,'#2b211c88');shadow.addColorStop(1,'#2b211c00')
    c.fillStyle=shadow;c.fillRect(0,0,w,100)
  })
}

export function buildings(scene,m,data,physics,replaced) {
  const rand=random(71), cells=new Map(), ground=physics.elevation
  const street=streetIndex(data.roads)
  data.street=street
  m.cladding=cladding()
  const facades=Array.from({length:7},(_,i)=>facadeMap(i))
  for(let i=0;i<facades.length;i++) m['street'+i]=new T.MeshStandardMaterial({
    map:facades[i],vertexColors:true,side:T.DoubleSide,roughness:.82,
  })
  m.roof=new T.MeshLambertMaterial({color:0x625a53,vertexColors:true,side:T.DoubleSide})
  const names=data.buildings.filter(({p,points:[[x,z]],id})=>p.name && !replaced.has(id) &&
    Math.abs(x)<460 && Math.abs(z)<380).map(({p})=>p.name)
  const rows=Math.ceil(names.length/4)
  m.signs=new T.MeshLambertMaterial({map:canvasMap(2048,rows*96,c=>{
    c.font='bold 46px Georgia';c.textAlign='center';c.textBaseline='middle'
    names.forEach((name,i)=>{
      const x=i%4*512,y=Math.floor(i/4)*96
      c.fillStyle=['#254b43','#622f26','#344155'][i%3];c.fillRect(x,y,512,96)
      c.fillStyle='#fff0cd';c.fillText(name.toUpperCase(),x+256,y+48,480)
    })
  })})
  for(const building of data.buildings) {
    const {points,p,id,estimate}=building
    if(replaced.has(id) || points.length<4) continue
    const [ox,oz]=points[0]
    const key=`${Math.floor(ox/256)},${Math.floor(oz/256)}`
    if(!cells.has(key)) cells.set(key,[new Batch(m),new Batch(m)])
    const [batch,trim]=cells.get(key)
    const centre=Math.abs(ox)<460 && Math.abs(oz)<380
    const pts=points.slice(0,-1).map(pt=>new T.Vector2(...pt))
    if(!['roof','carport'].includes(p.building)) {
      for(let i=1;i<points.length;i++) physics.wall(...points[i-1],...points[i],0,false)
    }
    if(['house','detached','semidetached_house','shed','garage','carport'].includes(p.building)) {
      cottage(batch,trim,building,pts,ground,street)
      continue
    }
    const floors=Number(p['building:levels']) || (estimate?Math.max(1,Math.round(estimate/3.8)):centre ? 2+Math.floor(rand()*2) : 1)
    const type=Math.floor(rand()*7)
    const h=parseFloat(p.height) || estimate || (floors*3.72+.58)
    const roofY=ground(ox,oz)+h
    const buffer=batch.buffer('roof'), k=buffer.p.length/3
    for(const [x,z] of points.slice(0,-1)) {
      buffer.p.push(x,roofY,z);buffer.n.push(0,1,0)
      buffer.c.push(1,1,1);buffer.uv.push(x,z)
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(pts,[])) buffer.idx.push(k+a,k+c,k+b)
    const clockwise=T.ShapeUtils.isClockWise(pts)
    const front=centre?frontage(points,clockwise,street):-1
    for(let i=1;i<points.length;i++) {
      const [x,z]=points[i-1],[u,v]=points[i]
      const len=Math.hypot(u-x,v-z)
      if(len<.04) continue
      const yaw=Math.atan2(v-z,u-x)+(clockwise?0:Math.PI)
      const a=(x+u)/2,b=(z+v)/2
      if(p.building==='roof') {
        batch.box('#4b5551',a,roofY-.18,b,len,.36,.2,yaw)
        continue
      }
      const storey=h/floors
      const count=Math.max(floors,Math.ceil((roofY-Math.min(ground(x,z),ground(u,v))+.5)/storey))
      const windows=Math.max(1,Math.round(len/3.55))
      batch.face('street'+type,a,roofY-count*storey/2,b,len,count*storey,yaw,windows,count)
      if(!centre || len<3) continue
      trim.at(a,roofY,b,yaw,()=>{
        const batch=trim
        batch.box('#c8b290',0,0,0,len+.08,.27,.42)
        batch.box('#ffebce',0,-.31,0,len,.12,.31)
        if(i===front && len>4 && len<68 && h>3.5) {
          const y=ground(a,b)-roofY+3.35
          batch.box(['#30433a','#693635','#37383c'][type%3],0,y,.72,len,.2,1.65)
          batch.box('#eadcb2',0,y-.15,1.5,len,.11,.1)
          const index=names.indexOf(p.name)
          if(index>=0) {
            const uv=batch.buffer('signs').uv,start=uv.length
            batch.face('signs',0,y,1.58,Math.min(len*.87,6.3),.84)
            for(let j=start;j<uv.length;j+=2) {
              uv[j]=(index%4+.01+.98*uv[j])/4
              uv[j+1]=1-(Math.floor(index/4)+.99-.98*uv[j+1])/rows
            }
          }
          for(let d=-len/2+.6;d<len/2;d+=3.5) {
            batch.box('iron',d,y-2,1.43,.075,4,.075)
            batch.box('#ffe2bb',d,y-.33,1.43,.18,.18,.18)
          }
        }
      })
    }
  }
  for(const [walls,trim] of cells.values()) {walls.emit(scene,true,600);trim.emit(scene,true,135)}
}

export function nature(scene,m,data,physics) {
  const rand=random(1950), cells=new Map(), ground=physics.elevation
  const list=[...data.trees]
  for(let i=0;i<265;i++) {
    const x=-203+rand()*546,z=-53-rand()*481
    if(data.parks.some(poly=>contains(poly,x,z)) && !data.buildings.some(b=>Math.abs(x-b.points[0][0])<85 && contains(b.points,x,z))) list.push([x,z])
  }
  list.push([-15,-30],[-26,-35],[7,-35],[20,-42],[46,-46],[66,-67],
    [2,32],[-21,44],[30,23],[71,-5],[-32,-17],[-46,11],
    [-457,111],[-441,88],[-461,100],[-365,105],[-347,100],[-323,107],[-400,18],
    [1048,-1188],[1010,-1203],[1059,-1189],[1071,-1185],[1008,-1212])
  for(let i=0;i<34;i++) {
    if(i<5 || i>7 && i<12 || i>19) list.push([62+i*7,-53-i*6.35])
  }
  for(let i=0;i<105;i++) {
    const a=rand()*TAU, x=1178+Math.cos(a)*268, z=-1458+Math.sin(a)*372
    if(!contains(data.lake[0],x,z)) list.push([x,z])
  }
  // Interpretive planting along the edges of the two station forecourts.
  list.push([322,631],[340,640],[356,547],[365,548],[378,555],[437,566],[452,601])
  for(const [x,z] of list) {
    if(Math.hypot(x,z)<13 || Math.hypot(x-374,z+89)<25) continue
    const key=`${Math.floor(x/96)},${Math.floor(z/96)}`
    if(!cells.has(key)) cells.set(key,[new Batch(m),new Batch(m)])
    const [b,far]=cells.get(key)
    const viewStreet=x< -118 && x> -224 && z< -175 && z> -275
    const conifer=Math.hypot(x+129.8,z+215)<1 || Math.hypot(x+121.4,z+204.9)<1
    const h=(8+rand()*8)*(viewStreet?.57:1),y=ground(x,z),color=rand()>.38?'leaves1':'leaves2'
    const turn=rand()*Math.PI
    physics.wall(x,z,x,z,.18,false)
    for(let j=0;j<3;j++) far.face(color,x,y+h*.5,z,h*1.08,h,turn+j*Math.PI/3)
    if(conifer) {
      b.cyl('#34432a',x,y+3.3,z,.78,6.5,.12,9)
      for(let j=0;j<30;j++) {
        const a=j*2.4,r=1.07-j*.031
        for(const k of [0,1.57]) b.shape('leaves0',leaf,x+r*Math.sin(a),y+1.21+j*.21,z+r*Math.cos(a),
          .87+r*2.2,2.92,1,a+k,0,.11*Math.sin(a),1,1,0x96b789)
      }
      continue
    }
    if(Math.abs(x)<460 && Math.abs(z)<490 || Math.hypot(x-1030,z+1200)<70 || Math.hypot(x-417,z-664)<165) {
      b.cyl('#605240',x,y+h*.235,z,h*.025,h*.49,h*.012,8)
      for(let j=0;j<11;j++) {
        const a=turn+j*2.4,dist=h*(.13+rand()*.19)*(1-j*.044)
        const dx=Math.cos(a)*dist,dz=Math.sin(a)*dist
        const crown=y+h*(.39+j*.044+rand()*.08)
        b.rod('#514433',[x,y+h*(.21+j*.021),z],[x+dx,crown,z+dz],.105,.034,5)
        const size=h*(.37+rand()*.22)
        const tint=new T.Color().setHSL(.16+rand()*.07,.24+rand()*.26,.49+rand()*.36)
        for(let k=0;k<3;k++) b.shape('leaves0',leaf,x+dx,crown,z+dz,size,size*.85,1,a+k*1.04,
          (rand()-.52)*1.68,rand()*TAU,1,1,tint)
      }
    }
  }
  for(const [b,far] of cells.values()) {
    if(!b.buffers.size) {far.emit(scene,true,510);continue}
    const lod=new T.LOD(),detail=new T.Group(),proxy=new T.Group()
    b.emit(detail)
    far.emit(proxy)
    detail.children[0].geometry.computeBoundingSphere()
    lod.position.copy(detail.children[0].geometry.boundingSphere.center)
    detail.position.copy(lod.position).negate()
    proxy.position.copy(detail.position)
    lod.addLevel(detail,0)
    lod.addLevel(proxy,142,.08)
    scene.add(lod)
  }
}
const leaf=new T.PlaneGeometry()

// Split lines on the ground so rails follow the grade, even across long ways.
export function rails(scene,m,data,physics) {
  const ground=physics.elevation, districts=new Map()
  for(const [id,path] of data.rails) {
    let nextPole=0
    for(let i=1;i<path.length;i++) {
      const [x,z]=path[i-1],[u,v]=path[i]
      const length=Math.hypot(u-x,v-z),yaw=Math.atan2(v-z,u-x)
      if(length<.1) continue
      const key=`${Math.floor(x/256)},${Math.floor(z/256)}`
      if(!districts.has(key)) districts.set(key,new Batch(m))
      const b=districts.get(key)
      const c=Math.cos(yaw),s=Math.sin(yaw)
      const point=(t,d,h)=>{
        const a=x+t*c-d*s,z1=z+t*s+d*c
        return [a,ground(a,z1)+h,z1]
      }
      for(let t=0;t<length;t+=3) for(const side of [-.72,.72]) {
        const end=Math.min(t+3,length)
        b.rod('#56514b',point(t,side,.017),point(end,side,.017),.085,.085,5)
        b.rod('#b2b3ae',point(t,side,.09),point(end,side,.09),.035,.035,5)
      }
      b.rod('iron',point(0,0,5.65),point(length,0,5.65),.018)
      while(nextPole<length) {
        const [px,py,pz]=point(nextPole,-3.8,0)
        const depotYard=px>961 && px<1017 && pz>-622 && pz<-542
        if(!depotYard && Math.hypot(px,pz)>17 && !['w135509564','w388228346'].includes(id)) {
          b.cyl('#2c493d',px,py+3.63,pz,.127,7.26,.075)
          b.cyl('gold',px,py+6.74,pz,.11,.19)
          b.rod('iron',[px,py+6.95,pz],point(nextPole,.5,5.66),.027)
          b.rod('iron',[px,py+5.65,pz],point(nextPole,.6,5.65),.04)
          physics.wall(px,pz,px,pz,.12,false)
        }
        nextPole+=31
      }
      nextPole-=length
    }
  }
  for(const b of districts.values()) b.emit(scene,true,190)
}
