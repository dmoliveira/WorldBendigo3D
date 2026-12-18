import { clamp } from './geometry.js'

export function controls(p,actions,muted) {
  const keys=new Set(), stick=document.querySelector('#stick'), canvas=document.querySelector('#view')
  let mx=0,mz=0,look=null,joy=null,pace=0
  const settings={sensitivity:1,run:false,speed:2}
  try {
    const saved=Number(localStorage.getItem('bendigo:speed'))
    if(saved>=1 && saved<=3) settings.speed=saved
  } catch {}
  function reset() {
    keys.clear()
    mx=mz=0;look=joy=null
    stick.firstElementChild.style.transform=''
  }
  function rotate(x,y) {
    p.yaw+=x*settings.sensitivity
    p.pitch=clamp(p.pitch-y*settings.sensitivity,-1.41,1.48)
  }
  window.addEventListener('keydown',e=>{
    if(muted() || e.metaKey || e.altKey) return
    if(e.ctrlKey && !e.code.startsWith('Control') && !keys.has('ControlLeft') && !keys.has('ControlRight')) return
    const action=actions[e.code]
    if(action || /^(Key[WASD]|Arrow|Shift|Control|Space)/.test(e.code)) {
      e.preventDefault()
      if(!e.repeat && action) action()
      keys.add(e.code)
    }
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',reset)
  document.addEventListener('visibilitychange',reset)
  canvas.onpointerdown=e=>{
    if(look!==null || muted()) return
    canvas.focus()
    look=e.pointerId
    canvas.setPointerCapture(look)
  }
  canvas.onpointermove=e=>{
    if(muted() || (e.pointerId!==look && document.pointerLockElement!==canvas)) return
    const scale=e.pointerType==='touch'?.005:.0034
    rotate(e.movementX*scale,e.movementY*scale)
  }
  canvas.onlostpointercapture=()=>{look=null}
  canvas.ondblclick=()=>{
    if(!matchMedia('(pointer:coarse)').matches) canvas.requestPointerLock?.()?.catch(()=>{})
  }
  stick.onpointerdown=e=>{
    if(joy!==null) return
    joy=e.pointerId
    stick.setPointerCapture(joy)
    stick.onpointermove(e)
  }
  stick.onpointermove=e=>{
    if(joy!==e.pointerId) return
    const box=stick.getBoundingClientRect()
    const x=e.clientX-box.left-box.width/2,z=e.clientY-box.top-box.height/2
    const f=Math.max(box.width*.32,Math.hypot(x,z))
    mx=x/f;mz=z/f
    stick.firstElementChild.style.transform=`translate(${mx*box.width*.32}px,${mz*box.width*.32}px)`
  }
  stick.onlostpointercapture=()=>{mx=mz=0;joy=null;stick.firstElementChild.style.transform=''}
  document.querySelector('#pace').onclick=()=>{
    pace=(pace+1)%3
    settings.run=false
  }
  const key=k=>Number(keys.has(k))
  const dead=n=>Math.abs(n||0)>.16?n:0
  let previous=false
  return {reset,settings,read(dt){
    const pad=navigator.getGamepads?.()[0]
    const press=i=>pad?.buttons[i]?.pressed
    if(press(0) && !previous) actions.KeyE()
    previous=press(0)
    const sx=key('ArrowRight')-key('ArrowLeft')+dead(pad?.axes[2])
    const sy=key('ArrowDown')-key('ArrowUp')+dead(pad?.axes[3])
    rotate(sx*dt*1.76,sy*dt*1.21)
    const fwd=key('KeyW')-key('KeyS')-mz-dead(pad?.axes[1])
    const side=key('KeyD')-key('KeyA')+mx+dead(pad?.axes[0])
    const sprint=key('Space')||key('ControlLeft')||key('ControlRight')||press(7)
    const run=key('ShiftLeft')||key('ShiftRight')||press(6)||settings.run
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    return [side*c+fwd*s,side*s-fwd*c,sprint?2:run?1:pace]
  }}
}
