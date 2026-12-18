import * as T from 'three'
import engine from './engine/world.wasm?url'
import { base } from './geometry.js'
import { buildings, localData, ground, nature, rails } from './city.js'
import { textures, lighting, materials } from './lighting.js'
import { water } from './water.js'
import { landmarks, hallLocal } from './landmarks.js'
import { places } from './places.js'
import { soundscape } from './sound.js'
import { ui } from './interface.js'
import { tramway } from './tram.js'
import { pedestrians, streets } from './street.js'
import { liftAt } from './station.js'

const status=document.querySelector('#status')
async function main() {
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.085,735)
  const renderer=new T.WebGLRenderer({canvas:document.getElementById('view'),antialias:true,powerPreference:'high-performance'})
  camera.rotation.order='YXZ'
  let low=false
  function resize(quality=low) {
    low=quality
    renderer.setPixelRatio(Math.min(low?1:1.6,devicePixelRatio,Math.sqrt((low?980000:2600000)/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    camera.fov=innerWidth/innerHeight<.85 ? 76 : 61
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize',()=>resize())
  const [module,raw,maps,infill]=await Promise.all([
    fetch(engine).then(r=>r.arrayBuffer()).then(bytes=>WebAssembly.instantiate(bytes)),
    fetch(base+'atlas/data/city.geojson').then(r=>r.json()),textures(),
    fetch(base+'map/infill.json').then(r=>r.json()),
  ])
  const physics=module.instance.exports,data=localData(raw,infill),m=materials(maps)
  const sites=await places(data), sound=soundscape()
  status.textContent='Building the streets…'
  document.querySelector('progress').value=54
  ground(scene,m,maps,physics)
  const lit=lighting(scene,renderer,camera,maps,m)
  const {door,replaced}=landmarks(scene,m,physics,sites,data)
  const lake=water(scene,m,data,physics)
  buildings(scene,m,data,physics,replaced)
  rails(scene,m,data,physics)
  nature(scene,m,data,physics)
  streets(scene,m,data,physics)
  const crowd=pedestrians(scene,m,data,physics)
  const sectors=scene.children.filter(o=>Number.isFinite(o.userData.range))
  for(const o of sectors) o.geometry.computeBoundingSphere()
  const lights=await lit
  status.textContent='Lighting the city…'
  document.querySelector('progress').value=90
  const p={x:0,y:0,z:0,yaw:0,pitch:0}
  const game={p,sites,data,door,lights,sound,resize,warp,swim:false,wet:false,atDoor:false,dry:()=>warp(18),
    pace:0,walked:0,hour:16,lift:()=>liftAt(p,data.station,physics)}
  const tram=game.tram=tramway(scene,m,game,physics)
  function warp(i) {
    const site=sites[i],[x,z,tx,tz,aim]=site.spawn
    physics.warp(x,z)
    p.x=x;p.z=z;p.y=physics.elevation(x,z)+1.67
    p.yaw=Math.atan2(tx-x,z-tz)+(i===1 && innerWidth>850?.19:0)
    p.pitch=Math.atan2(physics.elevation(tx,tz)+aim-p.y,Math.hypot(tx-x,tz-z))
    game.wet=false
    tram.reset()
  }
  const hud=ui(game)
  warp(1)
  const step=1/60
  let time=0,acc=0,last=0,inside=false,ready=false
  function move(input) {
    if(tram.riding) {
      sound.update(step,p,0,false,game.rain,tram,game.hour,false)
      return
    }
    const oldX=p.x,oldZ=p.z
    const [before]=hallLocal(p.x,p.z)
    physics.tick(...input,game.swim,game.wet,hud.controls.settings.speed)
    p.x=physics.east();p.z=physics.south()
    const [u,v]=hallLocal(p.x,p.z)
    if(tram.blocked(p.x,p.z,oldX,oldZ) ||
      (door.progress<.84 && Math.abs(u+21)<.39 && Math.abs(v)<.84 && Math.abs(before+21)>Math.abs(u+21))) {
      physics.warp(oldX,oldZ);p.x=oldX;p.z=oldZ
    }
    inside=u>=-21 && u<.5 && Math.abs(v)<9.16
    game.atDoor=Math.hypot(u+21,v)<1.8 && Math.abs(v)<1.21
    door.update(step,u,v)
    game.wet=game.swim && lake.wet(p.x,p.z)
    const target=game.wet?lake.level+.22:physics.floor_height()+1.67
    p.y+=(target-p.y)*(Math.abs(p.y-target)>.25?.1:.48)
    const travelled=Math.hypot(p.x-oldX,p.z-oldZ)
    if(!game.wet) game.walked+=travelled
    game.pace=input[2]
    sound.update(step,p,travelled,inside,game.rain,tram,game.hour??16,game.wet)
  }
  function frame(now) {
    const dt=last?Math.min((now-last)*.001,.15):0
    last=now
    if(hud.paused || document.hidden) return
    time+=dt
    acc+=dt
    const input=hud.controls.read(dt)
    while(acc+1e-9>=step) { move(input);acc-=step }
    tram.update(dt)
    crowd(time,p)
    camera.position.set(p.x,p.y,p.z)
    camera.rotation.set(p.pitch,-p.yaw,0,'YXZ')
    for(const o of sectors) {
      const {center,radius}=o.geometry.boundingSphere
      o.visible=camera.position.distanceToSquared(center)<(o.userData.range+radius)**2
    }
    if(inside) camera.layers.enable(1)
    else camera.layers.disable(1)
    lights.update(dt,inside)
    lake.update(time,p.x,p.z)
    hud.update(time)
    renderer.render(scene,camera)
    if(!ready) {
      document.getElementById('loading').hidden=true
      ready=true
    }
  }
  if(new URLSearchParams(location.search).has('inspect')) {
    window.walk={game,renderer,scene,camera,physics}
  }
  frame(0)
  renderer.setAnimationLoop(frame)
}
main().catch(error=>{
  console.error(error)
  document.querySelector('progress').hidden=true
  status.textContent='Could not start the walk. Check WebGL 2 and reload, or try the atlas.'
})
