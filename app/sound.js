import { base, clamp, random } from './geometry.js'

const layers=['street','park','fountain','shore','rain']
const fade=(d,min,max)=>clamp((max-d)/(max-min),0,1)

// The sound field follows the listener. Beds are stereo recordings of our
// procedural scenes; close effects are synthesised and panned at runtime.
export function soundscape() {
  const rng=random(1232),beds={}
  let ctx,master,noise,reflections,wetBus,foot=0,alternate=0,call=2,clock=0,lastHour=-1
  let enabled=true,volume=70
  try {
    enabled=localStorage.getItem('bendigo:muted')!=='true'
    const saved=localStorage.getItem('bendigo:volume')
    if(saved!==null && Number.isFinite(+saved)) volume=clamp(+saved,0,100)
  } catch {}
  function gain(to,value=0) {
    const node=ctx.createGain()
    node.gain.value=value
    node.connect(to)
    return node
  }
  function mix() {
    if(ctx) master.gain.setTargetAtTime(enabled&&!document.hidden?volume/100:0,ctx.currentTime,.04)
  }
  async function bed(name) {
    const response=await fetch(base+'sound/'+name+'.mp3')
    if(!response.ok) throw new Error(response.statusText)
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
    const source=ctx.createBufferSource(),pan=ctx.createStereoPanner()
    const level=gain(master)
    source.buffer=buffer;source.loop=true
    source.connect(pan).connect(level)
    source.start(0,rng()*buffer.duration)
    beds[name]={level:level.gain,pan:pan.pan}
  }
  function init() {
    if(!enabled || !window.AudioContext) return
    if(ctx) { if(ctx.state==='suspended') ctx.resume();return }
    ctx=new AudioContext()
    ctx.resume()
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-11
    limiter.ratio.value=5
    limiter.connect(ctx.destination)
    master=gain(limiter)
    mix()
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++) samples[i]=rng()*2-1
    // Short stereo impulse response for footsteps and bells in the hall.
    reflections=ctx.createConvolver()
    const ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.7),ctx.sampleRate)
    for(let c=0;c<2;c++) {
      const impulse=ir.getChannelData(c)
      for(let i=0;i<impulse.length;i++) impulse[i]=(rng()*2-1)*(1-i/impulse.length)**3.7
    }
    reflections.buffer=ir
    wetBus=gain(master,.035)
    reflections.connect(wetBus)
    for(const name of layers) bed(name).catch(error=>console.warn('Audio layer unavailable:',name,error.message))
  }
  // Only a real user gesture unlocks audio. The sound button honours mute
  // even if it is the first thing selected.
  function unlock(e) { if(!e.target.closest?.('#audio')) init() }
  window.addEventListener('pointerdown',unlock)
  window.addEventListener('keydown',unlock)
  document.addEventListener('visibilitychange',mix)

  function play(source,level,duration,delay,pan,attack=.009,filter) {
    const t=ctx.currentTime+delay,stereo=ctx.createStereoPanner()
    stereo.pan.value=clamp(pan,-1,1)
    const env=gain(stereo)
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(level,t+attack)
    env.gain.exponentialRampToValueAtTime(.00001,t+duration)
    if(filter) source.connect(filter).connect(env)
    else source.connect(env)
    stereo.connect(master);stereo.connect(reflections)
    source.start(t);source.stop(t+duration)
  }
  function tone(hz,level,length,offset=0,end=hz,pan=0,attack=.011) {
    if(!ctx || !enabled) return
    const osc=ctx.createOscillator(),t=ctx.currentTime+offset
    osc.frequency.setValueAtTime(hz,t)
    osc.frequency.exponentialRampToValueAtTime(end,t+length)
    play(osc,level,length,offset,pan,attack)
  }
  function rustle(freq,level,duration,delay,pan) {
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    source.buffer=noise;source.playbackRate.value=.8+rng()*.4
    filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.78
    play(source,level,duration,delay,pan,.014,filter)
  }
  function birds(green) {
    const pan=rng()*1.7-.85
    const pitch= .88+rng()*.25, level=.012+green*.027
    const song=rng()>.47?[[0,1710,2810,.15],[.19,2450,1640,.24],[.48,1900,2520,.13]]:
      [[0,770,509,.34],[.24,532,916,.42],[.55,892,570,.34],[.76,592,463,.38]]
    for(const [at,hz,end,d] of song) {
      tone(hz*pitch,level,d,at,end*pitch,pan,.038)
      tone(hz*2*pitch,level*.2,d,at,end*2*pitch,pan,.025)
      tone(hz*pitch,level*.13,d,at+.12,end*pitch,pan*.42,.044)
    }
  }
  function bell() {
    for(const [hz,k,d] of [[728,1,1.7],[1104,.58,1.36],[1658,.41,.91],[2886,.21,.56]]) {
      tone(hz,.074*k,d);tone(hz+1,.055*k,d,.21)
    }
  }
  function update(dt,p,travel,inside,rain,tram,hour,wet) {
    if(!ctx || !enabled || document.hidden) return
    const now=ctx.currentTime
    const at=(x,z)=>Math.hypot(p.x-x,p.z-z)
    const panTo=(x,z)=>((x-p.x)*Math.cos(p.yaw)+(z-p.z)*Math.sin(p.yaw))/Math.max(1,at(x,z))
    const park=fade(at(56,-244),106,263)
    const lake=fade(at(1178,-1458),299,492)
    const natural=Math.max(park,lake)
    const fountain=fade(at(0,0),7,59)**2
    const day=hour>=6 && hour<20
    const levels={
      street:(.255-.206*natural)*(inside?.16:1)*(day?1:.47),
      park:(.096+.23*natural)*(inside?.08:1),
      fountain:.66*fountain,shore:.49*lake,rain:rain?(inside?.085:.41):0,
    }
    clock+=dt
    if(clock>=.1) {
      clock=0
      for(const [name,{level,pan}] of Object.entries(beds)) {
        level.setTargetAtTime(levels[name],now,.49)
        if(name==='fountain') pan.setTargetAtTime(panTo(0,0)*.71,now,.15)
      }
      wetBus.gain.setTargetAtTime(inside?.89:.054,now,.2)
    }
    foot+=travel
    if(foot>(wet?.85:Math.max(.77,travel*16))) {
      foot=0;alternate=1-alternate
      const pan=alternate?.15:-.15
      const freq=inside?130:wet?370:87
      tone(freq+rng()*27,.092,.134,0,freq*.48,pan)
      rustle(wet?2700:700,.145,wet?.35:.147,0,pan)
      rustle(1850,wet?.15:.051,.129,.063,pan)
    }
    call-=dt
    if(call<0) {
      call=5+rng()*8-natural*3
      if(!inside && day && !rain) birds(natural)
    }
    const car=tram.position, distance=at(car.x,car.z)
    if(distance<58 && tram.speed>.2 && now>(tram.rattleAt||0)) {
      tram.rattleAt=now+Math.max(.19,2.66/tram.speed)
      const vol=.15*fade(distance,5,58)
      rustle(208,vol,.31,0,panTo(car.x,car.z))
      rustle(525,vol*.53,.18,.086,panTo(car.x,car.z))
      tone(104,vol*.26,.45,0,73)
    }
    if(Math.floor(hour)!==lastHour && (at(169,-180)<96 || at(-378,49)<97)) {
      lastHour=Math.floor(hour)
      for(const f of [261.6,523.1,783.8,1090]) tone(f,.021,3.5,0,f)
    }
  }
  return {
    get volume(){return volume},get enabled(){return enabled},get loaded(){return Object.keys(beds)},
    setVolume(n) {
      volume=n;mix()
      try {localStorage.setItem('bendigo:volume',String(volume))} catch {}
    },
    toggle() {
      enabled=!enabled
      if(enabled && !volume) this.setVolume(70)
      try {localStorage.setItem('bendigo:muted',String(!enabled))} catch {}
      init();mix();return enabled
    },
    chime(){tone(523,.064,.5);tone(784,.053,.85,.096);tone(1046,.038,1.4,.209)},
    bell,update,
  }
}
