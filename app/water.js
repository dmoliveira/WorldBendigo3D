import * as T from 'three'
import { Batch, random, TAU } from './geometry.js'
import { contains } from './city.js'

const chalk='#eadfc8', stone='Harcourt_proxy', dark='#353436'

function lamp(b) {
  b.box(stone,0,.61,0,.53,1.22,.53)
  b.box('#d7c8b0',0,1.18,0,.6,.1,.6)
  b.lathe('iron',[[.2,1.2],[.21,1.31],[.17,1.34],[.11,1.47],[.14,1.51],[.09,1.59],
    [.065,1.74],[.065,2.71],[.12,2.74],[.09,2.83],[.16,2.9]],16)
  b.cyl('gold',0,2.72,0,.11,.036)
  b.ball('globe',0,3.14,0,.255,.315,.255)
  b.cyl('iron',0,3.16,0,.26,.022)
  b.cyl('iron',0,3.45,0,.14,.06,.06)
  b.ball('gold',0,3.53,0,.048,.094,.048)
}

function sculpture(b) {
  b.at(0,2.57,.78,0,()=>{
    b.lathe(chalk,[[.23,0],[.18,.43],[.2,.76],[.14,1.02],[.195,1.26],[.12,1.41],[.059,1.48]],16)
    b.ball(chalk,.02,1.58,0,.116,.15,.118)
    b.ball('#c7b79f',.02,1.64,-.035,.126,.12,.131)
    for(let j=0;j<9;j++) {
      const a=j*TAU/9
      b.rod('#e3d5c0',[.24*Math.sin(a+.3),.01,.24*Math.cos(a+.3)],
        [.14*Math.sin(a),1,.14*Math.cos(a)],.036,.015)
    }
    for(const side of [-1,1]) {
      b.rod(chalk,[0,1.34,0],[.185*side,1.36,0],.095,.066)
      b.rod(chalk,[.18*side,1.36,0],[.3*side,1.59,.05],.066,.043)
      b.rod(chalk,[.3*side,1.59,.05],[.14*side,1.83,0],.046,.033)
      b.ball(chalk,.14*side,1.83,0,.05,.08,.043)
    }
    b.cyl(chalk,0,1.85,0,.08,.1,.21)
  })
  // Stylised cast seahorses rising from the foot of the pedestal.
  b.at(0,.66,1.68,0,()=>{
    b.ball('bronze',0,.41,.03,.18,.19,.45,0,-.28)
    b.ball('bronze',0,.61,.31,.13,.33,.16,0,.37)
    b.ball('bronze',0,.87,.44,.115,.12,.196,0,.27)
    for(const s of [-1,1]) {
      b.rod('bronze',[s*.1,.46,.27],[s*.16,.38,.58],.07,.045)
      b.rod('bronze',[s*.16,.38,.58],[s*.16,.24,.71],.046,.03)
      b.rod('bronze',[s*.075,.92,.38],[s*.094,1.05,.37],.04,.005)
    }
  })
}

function fountain(b,physics) {
  const rand=random(1881)
  physics.wall(0,0,0,0,7.56,false)
  b.lathe(stone,[[0,-.1],[7.62,-.1],[7.62,.12],[7.5,.14],[7.5,.34],[7.55,.35],
    [7.55,.43],[7.28,.43],[7.25,.23],[0,.23]],112)
  b.lathe('#d8c6ad',[[2.5,.24],[2.48,.50],[2.3,.55],[2.24,.69],[2,.71],[1.8,.78],
    [1.5,1.02],[1.25,1.28],[1.08,1.61],[.99,2.09],[1.1,2.2],[1.11,2.34],[1.18,2.41],[1.19,2.47],[1.1,2.55],[0,2.57]])
  b.lathe(dark,[[.66,2.57],[.62,2.72],[.5,2.9],[.49,3.62],[.52,3.67],[.5,3.77],
    [.45,3.8],[.43,4.59],[.55,4.78],[.66,4.85],[.58,4.92],[.56,5.06],[.99,5.19],
    [1.17,5.41],[1.48,5.46],[1.75,5.58],[1.76,5.68],[1.61,5.72],[.5,5.72],
    [.41,5.83],[.37,5.98],[.23,6.11],[.18,6.28],[.33,6.41],[.33,6.47],[.17,6.53],
    [.14,6.75],[.24,6.82],[.15,6.91],[.34,7.08],[.4,7.39],[.43,7.44],[.12,7.53],
    [.1,7.74],[.17,7.89],[.09,7.98],[.14,8.06],[.07,8.2],[.03,8.49],[0,8.53]])
  for(let i=0;i<4;i++) b.at(0,0,0,i*TAU/4,()=>sculpture(b))
  for(let i=0;i<12;i++) b.at(0,0,0,(i+.5)*TAU/12,()=>{
    b.ball('bronze',0,5.63,1.72,.096,.106,.12)
    b.ball('bronze',0,1.38,1.21,.158,.182,.18)
    for(const [y,r,range,rise] of [[5.63,1.77,2.54,2.1],[1.38,1.33,2.96,1.95],[7.44,.4,.9,.5]]) {
      const at=t=>[0,y+rise*t-(y-(y>7 ? 5.7 : .31)+rise)*t*t,r+t*range]
      for(let j=0;j<16;j++) b.rod('jet',at(j/16),at((j+1)/16),.015,.014,5)
    }
  })
  for(let i=0;i<120;i++) b.at(0,0,0,i*TAU/120,()=>{
    b.rod('iron',[0,.43,7.4],[0,1.08,7.4],.019)
    b.cyl('bronze',0,1.11,7.4,.044,.12,0,6)
    for(const h of [.54,.94,1]) b.box('iron',.194,h,7.4,.41,.024,.032)
    for(const s of [-1,1]) {
      b.rod('iron',[0,.63,7.4],[.19*s,.85,7.4],.012)
      b.rod('iron',[0,.96,7.4],[.19*s,.76,7.4],.011)
      b.ball('bronze',s*.12,.72,7.41,.036)
    }
    if(i%30===0) b.at(0,0,7.4,0,()=>lamp(b))
    if(i%30>6 && i%30<23) {
      b.box('#746a54',0,.12,7.86,.45,.24,.67)
      b.ball('#4d6930',0,.29,7.86,.42,.18,.34)
      for(let k=0;k<10;k++) b.ball(['#dc3156','#f37a76','#fff1d9','#ee4862'][k%4],
        rand()*.48-.24,.38+rand()*.14,7.62+rand()*.5,.065,.052,.056)
    }
  })
}

export function water(scene,m,data,physics) {
  const b=new Batch(m)
  fountain(b,physics)
  b.emit(scene)
  const time={value:0}
  const surface=new T.MeshStandardMaterial({color:0x328b94,metalness:.29,roughness:.17,side:T.DoubleSide})
  surface.onBeforeCompile=s=>{
    s.uniforms.seconds=time
    s.vertexShader='varying vec3 place;\n'+s.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nplace=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='uniform float seconds; varying vec3 place;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      float t=seconds;
      vec2 p=place.xz;
      float r=length(p);
      float rings = sin(r*16.+t*5.)*exp(-abs(r-4.34)*1.9);
      vec2 ripple=vec2(sin(p.x*7.+p.y*11.+t*1.2)+cos(p.y*23.+t*3.),
        sin(p.x*17.+p.y*13.-t*2.)+sin(p.y*5.+t*1.6))*.066 + normalize(p+.0001)*rings*.19;
      normal=normalize(mat3(viewMatrix)*vec3(ripple.x,1.,ripple.y));
    `)
  }
  const basin=new T.Mesh(new T.CircleGeometry(7.27,112),surface)
  basin.rotation.x=-Math.PI/2
  basin.position.y=.33
  basin.receiveShadow=true
  scene.add(basin)
  const [shore,...islands]=data.lake
  const ring=r=>r.map(([x,z])=>new T.Vector2(x,-z))
  const outline=new T.Shape(ring(shore))
  for(const island of islands) outline.holes.push(new T.Path(ring(island)))
  const lake=new T.Mesh(new T.ShapeGeometry(outline),surface)
  lake.rotation.x=-Math.PI/2
  lake.position.y=physics.elevation(...shore[0])+.35
  scene.add(lake)
  for(const line of data.lake) for(let i=1;i<line.length;i++) physics.wall(...line[i-1],...line[i],.2,true)
  const rand=random(46), spray=new Float32Array(1800*3)
  const mist=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(spray,3)),
    new T.PointsMaterial({color:0xe8fdff,transparent:true,opacity:.65,size:.039,depthWrite:false}))
  mist.frustumCulled=false
  scene.add(mist)
  return {
    level:lake.position.y,
    wet(x,z) { return z<-1000 && contains(shore,x,z) && !islands.some(r=>contains(r,x,z)) },
    update(t,x,z) {
      time.value=t
      mist.visible=x*x+z*z<110*110
      if (!mist.visible) return
      for(let i=0;i<1800;i++) {
        const a=(i%12+.5)*TAU/12,f=(i*.618+t*.91)%1
        const r=1.77+f*2.54+rand()*.09
        spray.set([-Math.sin(a)*r+rand()*.075,5.63+2.1*f-7.4*f*f+rand()*.12,Math.cos(a)*r+rand()*.075],3*i)
      }
      mist.geometry.attributes.position.needsUpdate=true
    }
  }
}
