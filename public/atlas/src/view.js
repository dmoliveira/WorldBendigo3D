import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
const el=id=>document.getElementById(id), site=el('site'), scene=new T.Scene(), cam=new T.PerspectiveCamera(61,1,.14,9000), r=new T.WebGLRenderer({antialias:true})
document.body.append(r.domElement)
function resize(){r.setSize(innerWidth,innerHeight);r.setPixelRatio(Math.min(1.5,devicePixelRatio));cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize=resize;resize()
const [sites,model,grid]=await Promise.all([fetch('data/sites.json').then(r=>r.json()),new GLTFLoader().loadAsync('data/Bendigo.glb'),fetch('data/ground.f32').then(r=>r.arrayBuffer()).then(b=>new Float32Array(b))])
scene.add(model.scene)
const sun=new T.DirectionalLight(0xffe4bd),hemi=new T.HemisphereLight(0xe5f4ff,0x978275),orb=new T.Mesh(new T.SphereGeometry(30),new T.MeshBasicMaterial())
scene.add(sun,hemi,orb)
const drops=new Float32Array(6000)
for(let i=0;i<drops.length;i++)drops[i]=Math.random()*50-25
let rain=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(drops,3)),new T.PointsMaterial({size:.075,color:0xb5cede,transparent:true,opacity:.7}))
scene.add(rain)
function light(){
 const h=+el('time').value,w=el('sky').selectedIndex,a=(h-6)*Math.PI/12,s=Math.sin(a),d=Math.max(0,s),day=s>=0
 el('hour').textContent=String(Math.floor(h)).padStart(2,'0')+':'+String(Math.round(h*10)%10*6).padStart(2,'0')
 sun.position.set(Math.cos(a),s*.8,-s*.6).multiplyScalar(day?1:-1);sun.color.set(day?0xffe6c6:0x96baff)
 sun.intensity=w?.14:.27+2.1*d;hemi.intensity=.24+d*(w?1.16:1.58)
 scene.background=new T.Color(0x13223b).lerp(new T.Color(w?0xaeaca7:0xadd6ea),Math.sqrt(d))
 scene.fog=new T.FogExp2(scene.background,[.00022,.0005,.001,.0024][w])
 rain.visible=w==2;orb.visible=!w;orb.material.color.set(day?0xfff2bd:0xc7dbff);orb.material.fog=false
}
el('time').oninput=el('sky').onchange=light;light()
for(let [id,p] of Object.entries(sites))site.add(new Option(p.name,id))
let foot=false
cam.rotation.order='YXZ'
function jump(mode){
 const p=sites[site.value];foot=mode===1
 if(foot)cam.position.fromArray(p.view).add(new T.Vector3(0,1.7,0))
 else if(site.value==='w179588234')cam.position.set(-64,69,-99);else cam.position.set(p.x+135,p.ground+152,p.z+178)
 cam.lookAt(p.x,p.ground+(foot?3:0),p.z)
 if(mode===2){cam.position.set(550,2670,980);cam.lookAt(430,0,-870)}
 el('status').textContent=p.lat.toFixed(5)+'°, '+p.lon.toFixed(5)+'° · '+(foot?'Terrain walk, free passage':'Free camera')
}
site.onchange=el('over').onclick=()=>jump(0);el('street').onclick=()=>jump(1);el('wide').onclick=()=>jump(2)
const route=model.scene.getObjectByName('walk')
el('path').onclick=()=>route.visible=!route.visible
site.value='w179588234';jump(0)
const keys=new Set(),clamp=T.MathUtils.clamp
onkeydown=e=>keys.add(e.code);onkeyup=e=>keys.delete(e.code);onblur=()=>keys.clear()
r.domElement.onpointermove=e=>{if(e.buttons){cam.rotation.y-=e.movementX*.004;cam.rotation.x=clamp(cam.rotation.x-e.movementY*.004,-1.56,1.56)}}
r.domElement.onwheel=e=>{if(!foot)cam.translateZ(e.deltaY*.002*Math.max(10,cam.position.y))}
const k=c=>Number(keys.has('Key'+c))
function ground(x,z){
 let u=(x+1040)/10,v=(z+2780)/10,i=Math.floor(u)+301*Math.floor(v)
 return T.MathUtils.lerp(T.MathUtils.lerp(grid[i],grid[i+1],u%1),T.MathUtils.lerp(grid[i+301],grid[i+302],u%1),v%1)
}
let last=performance.now()
r.setAnimationLoop(now=>{
 let dt=Math.min(.06,(now-last)*.001);last=now
 let v=new T.Vector3(k('D')-k('A'),0,k('S')-k('W')).normalize().applyAxisAngle(new T.Vector3(0,1,0),cam.rotation.y)
 let pos=cam.position;pos.addScaledVector(v,dt*(foot?(keys.has('ControlLeft')?6.4:keys.has('ShiftLeft')?3.7:1.55):keys.has('ShiftLeft')?180:42))
 pos.x=clamp(pos.x,-1030,1950);pos.z=clamp(pos.z,-2770,970)
 let g=ground(pos.x,pos.z)+1.7;pos.y=foot?g:Math.max(g,pos.y+(k('E')-k('Q'))*dt*65)
 orb.position.copy(sun.position).multiplyScalar(3400).add(pos)
 if(rain.visible){rain.position.copy(pos);for(let i=1;i<drops.length;i+=3){drops[i]-=dt*13;if(drops[i]<-25)drops[i]+=50}rain.geometry.attributes.position.needsUpdate=true}
 r.render(scene,cam)
})
