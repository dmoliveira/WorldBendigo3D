import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { base, clamp, random } from './geometry.js'

export async function textures() {
  const loader = new T.TextureLoader()
  const keys = ['sky','centre','region','lawn','asphalt','path','sandstone','sandstone-n','timber',
    'brick','brick-n','slate','Harcourt_proxy','Harcourt_proxy-n','leaves0','leaves1','leaves2']
  const maps = {}
  await Promise.all(keys.map(async key => {
    const tex = await loader.loadAsync(`${base}art/${key}.webp`)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 4
    if (key === 'region' || key === 'centre') tex.flipY = false
    else if (!key.endsWith('-n')) tex.colorSpace = T.SRGBColorSpace
    maps[key] = tex
  }))
  return maps
}

export function materials(maps) {
  const standard = opts => new T.MeshStandardMaterial({vertexColors:true, ...opts})
  const m = {
    solid:standard({roughness:.81}),
    asphalt:standard({map:maps.asphalt,roughness:.96}),
    iron:standard({color:0x243035,metalness:.64,roughness:.36}),
    bronze:standard({color:0x745239,metalness:.65,roughness:.4}),
    gold:standard({color:0xe2ac53,metalness:.7,roughness:.34}),
    glass:standard({color:0x253745,metalness:.47,roughness:.16}),
    globe:standard({color:0xfff0c6,emissive:0xffbb68,emissiveIntensity:.35}),
    window:standard({color:0x263949,roughness:.2,metalness:.28,emissive:0xffae4d,emissiveIntensity:0}),
    jet:standard({color:0xaddff7,roughness:.12,transparent:true,opacity:.67,depthWrite:false}),
    shade:new T.MeshBasicMaterial({color:0x130f0c,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide}),
  }
  for (const [name,tile] of Object.entries({sandstone:4,brick:2,slate:3,Harcourt_proxy:2,timber:2})) {
    m[name]=standard({map:maps[name],normalMap:maps[name+'-n'] || null,roughness:name==='Harcourt_proxy'?.31:.81})
    m[name].userData.tile=tile
  }
  for(let i=0;i<3;i++) {
    m['leaves'+i]=new T.MeshLambertMaterial({map:maps['leaves'+i],vertexColors:true,alphaTest:.43,
      side:T.DoubleSide,emissive:0x101804})
  }
  return m
}

// NOAA fractional-year solar approximation. The clock is Bendigo local time
// on 14 October 2026 (AEDT); changing the hour keeps the same season.
export function sunDirection(hour) {
  const rad = Math.PI / 180, lat = -36.75960689*rad
  const g = 2*Math.PI/365*(286+(hour-11-12)/24)
  const c = Math.cos, s = Math.sin
  const eq = 229.18*(.000075+.001868*c(g)-.032077*s(g)-.014615*c(2*g)-.040849*s(2*g))
  const dec = .006918-.399912*c(g)+.070257*s(g)-.006758*c(2*g)+.000907*s(2*g)-.002697*c(3*g)+.00148*s(3*g)
  const ha = ((hour-11)*15 + 144.278283493 + eq/4 - 180)*rad
  return new T.Vector3(-c(dec)*s(ha), s(lat)*s(dec)+c(lat)*c(dec)*c(ha), s(lat)*c(dec)*c(ha)-c(lat)*s(dec))
}

export async function lighting(scene,renderer,camera,maps,m) {
  const hdr = await new HDRLoader().loadAsync(base+'art/light.hdr')
  hdr.mapping=T.EquirectangularReflectionMapping
  scene.environment=hdr
  scene.fog=new T.FogExp2(0xd2e5f1,.0029)
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.96
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const sun=new T.DirectionalLight(), fill=new T.HemisphereLight(0xc3deff,0xffcca2)
  sun.castShadow=true
  sun.shadow.autoUpdate=false
  sun.shadow.mapSize.setScalar(innerWidth<700 ? 1024 : 2048)
  Object.assign(sun.shadow.camera,{near:1,far:285,left:-72,right:72,top:72,bottom:-72})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00022
  sun.shadow.normalBias=.045
  scene.add(sun,sun.target,fill)
  const uniforms = {
    panorama:{value:maps.sky}, sunlight:{value:new T.Vector3()},
    overcast:{value:0}, horizon:{value:new T.Color()},
  }
  const dome = new T.Mesh(new T.SphereGeometry(680,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 ray;
      void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 ray;
      uniform vec3 sunlight,horizon;
      uniform sampler2D panorama;
      uniform float overcast;
      void main(){
        vec3 d=normalize(ray);
        vec2 uv=vec2(.60+(atan(d.z,d.x)-atan(sunlight.z,sunlight.x))*.159155,
          .5+asin(max(d.y,0.))*.31831);
        vec3 cloud=texture2D(panorama,uv).rgb;
        float day=smoothstep(-.17,.17,sunlight.y);
        vec3 tint=mix(vec3(.045,.058,.12),vec3(.36,1.24,2.45),day);
        vec3 sky=cloud*tint + vec3(.018,.09,.24)*day;
        sky+=smoothstep(.14,.52,cloud.b)*vec3(1.4,1.,.84)*day;
        float l=max(0.,dot(d,sunlight));
        sky+=vec3(1.,.68,.35)*(pow(l,14.)*.5+pow(l,350.)*3.+pow(l,3600.)*50.)*day;
        sky+=vec3(1.9,.48,.09)*pow(l,4.)*(1.-smoothstep(-.02,.35,sunlight.y))*day;
        sky=mix(sky,horizon*(.45+cloud.g*1.65),overcast);
        gl_FragColor=vec4(mix(horizon,sky,smoothstep(-.025,.23,d.y)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  dome.renderOrder=-100
  scene.add(dome)
  const drops = new Float32Array(3600*3), rand=random(841)
  for(let i=0;i<drops.length;i++) drops[i]=(rand()-.5)*40
  const rain=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(drops,3)),
    new T.PointsMaterial({size:.045,color:0xbad5e9,opacity:.62,transparent:true,depthWrite:false}))
  scene.add(rain)
  const dir = new T.Vector3()
  let dirty=true, reduced=false, hour=16, weather='clear'
  function set(h=hour,w=weather,low=reduced) {
    hour=h; weather=w; reduced=low
    const v=sunDirection(h), day=clamp((v.y+.14)*3.6,0,1)
    const grey=({clear:0,cloud:.83,rain:.95,mist:.76})[w]
    uniforms.sunlight.value.copy(v)
    uniforms.overcast.value=grey
    dir.copy(v)
    if(v.y<0) dir.negate()
    dir.y=Math.max(.09,dir.y)
    dir.normalize()
    sun.intensity=(.29+3.28*day)*(1-grey)
    sun.color.set(v.y<0 ? 0xaac4ff : 0xff9950).lerp(new T.Color(0xfff2d8),clamp(v.y*1.28,0,1))
    fill.intensity=.17+day*(.87+grey*.72)
    scene.environmentIntensity=.05+day*.34
    scene.fog.color.set(0x172038).lerp(new T.Color(grey ? 0xb4c1c9 : 0xc1d7e5),day)
    uniforms.horizon.value.copy(scene.fog.color)
    scene.fog.density=({clear:.00255,cloud:.0036,rain:.006,mist:.014})[w]
    m.globe.emissiveIntensity=.25+4*(1-day)
    m.window.emissiveIntensity=.48*(1-day)
    m.ground.roughness=w==='rain'?.26:.9
    sun.castShadow=!low
    dirty=true
  }
  set()
  return {set, update(dt,indoors) {
    const p=camera.position
    dome.position.copy(p)
    if(dirty || sun.target.position.distanceToSquared(p)>14*14) {
      sun.target.position.copy(p)
      sun.position.copy(dir).multiplyScalar(150).add(p)
      sun.shadow.needsUpdate=true
      dirty=false
    }
    rain.visible=weather==='rain' && !indoors
    if (rain.visible) {
      rain.position.copy(p)
      for(let i=1;i<drops.length;i+=3) {
        drops[i]-=dt*14
        if(drops[i]<-20) drops[i]+=40
      }
      rain.geometry.attributes.position.needsUpdate=true
    }
  }}
}
