// Original Web Audio effects. The entire mix is opt-in.
export function soundscape() {
  let ctx,master,stream,filter,on=false,foot=0,call=2
  function tone(hz,level,length,offset=0,end=hz) {
    if(!on) return
    const osc=ctx.createOscillator(),env=ctx.createGain(),start=ctx.currentTime+offset
    osc.frequency.setValueAtTime(hz,start)
    osc.frequency.exponentialRampToValueAtTime(end,start+length)
    env.gain.setValueAtTime(0,start)
    env.gain.linearRampToValueAtTime(level,start+.01)
    env.gain.exponentialRampToValueAtTime(.0001,start+length)
    osc.connect(env).connect(master)
    osc.start(start);osc.stop(start+length)
  }
  function toggle() {
    if(!ctx) {
      ctx=new AudioContext()
      master=ctx.createGain()
      master.connect(ctx.destination)
      const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
      const samples=buffer.getChannelData(0)
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
      const source=ctx.createBufferSource()
      source.buffer=buffer;source.loop=true
      stream=ctx.createGain();stream.gain.value=0
      filter=ctx.createBiquadFilter()
      source.connect(filter).connect(stream).connect(master)
      source.start()
    }
    ctx.resume()
    on=!on
    master.gain.setTargetAtTime(on?.68:0,ctx.currentTime,.024)
    return on
  }
  return {toggle,
    chime() {tone(660,.09,.48);tone(990,.064,.76,.12)},
    bell() {for(const hz of [770,1148,1590]) {tone(hz,.086,1.2);tone(hz,.06,1.6,.22)}},
    update(dt,p,travel,inside,rain) {
      if(!on) return
      const d=Math.hypot(p.x,p.z)
      const water=Math.max(0,1-d/65)
      stream.gain.setTargetAtTime(inside?.006:.036+water*.11+(rain?.074:0),ctx.currentTime,.16)
      filter.frequency.setTargetAtTime(680+water*2900,ctx.currentTime,.26)
      foot+=travel
      if(foot>.77 && travel>0) {
        foot=0
        tone(123,.085,.108,0,52);tone(310,.016,.038,0,102)
      }
      call-=dt
      if(call<0 && !inside) {
        call=6+Math.random()*10
        tone(1800,.018,.14,0,2670);tone(2100,.016,.21,.16,1420)
      }
    }}
}
