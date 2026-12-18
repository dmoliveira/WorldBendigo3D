import { createIcons, Sun, Cloud, CloudRain, CloudFog, Moon, VolumeX, Volume2, Settings2, ChevronDown,
  Maximize, Minimize, Map, BookOpen, MapPin, Mouse, X, CheckCircle2, Compass, ArrowRight } from 'lucide'
import { cartography, trail, distance, near } from './places.js'
import { TAU, base, clamp } from './geometry.js'
import { controls } from './input.js'
import { buildingMap } from './building-map.js'
import { version } from '../package.json'

const icons={ Sun, Cloud, CloudRain, CloudFog, Moon, VolumeX, Volume2, Settings2, ChevronDown,
  Maximize, Minimize, Map, BookOpen, MapPin, Mouse, X, CheckCircle2, Compass, ArrowRight }
const icon=name=>`<i data-lucide="${name}"></i>`
const refresh=()=>createIcons({icons,attrs:{'aria-hidden':'true'}})
const el=id=>document.getElementById(id)
const times=h=>`${Math.floor(h)%12||12}:${String(Math.round(h%1*60)).padStart(2,'0')} ${h<12?'am':'pm'}`
const metres=d=>d>=1000?`${(d/1000).toFixed(1)} km`:`${Math.round(d)} m`
const weather={clear:'sun',cloud:'cloud',rain:'cloud-rain',mist:'cloud-fog'}
const safe=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

function compass(ctx,yaw,to) {
  const deg=yaw*360/TAU
  ctx.clearRect(0,0,780,92)
  ctx.textAlign='center'
  for(let i=Math.floor(deg/5)-14;i<Math.floor(deg/5)+15;i++) {
    const x=390+(i*5-deg)*5.7
    ctx.fillStyle='#fff9e8'
    if(i%9===0) {
      ctx.font=i%18===0?'bold 27px Sans':'600 22px Sans'
      ctx.fillText(['N','NE','E','SE','S','SW','W','NW'][((i/9)%8+8)%8],x,45)
    }
    ctx.fillStyle=i%3===0?'#ffffffde':'#ffffff89'
    ctx.fillRect(x,57,2,i%3===0?16:8)
  }
  ctx.fillStyle='#ffda91'
  ctx.beginPath();ctx.moveTo(380,2);ctx.lineTo(400,2);ctx.lineTo(390,15);ctx.fill()
  if(to!==null) {
    const x=390+Math.atan2(Math.sin(to-yaw),Math.cos(to-yaw))*327
    ctx.save();ctx.translate(x,73);ctx.rotate(Math.PI/4);ctx.fillRect(-9,-9,18,18);ctx.restore()
  }
}

export function ui(game) {
  const {p,sites,data,lights,sound}=game
  const panel=el('panel'), content=el('content'), ctx=el('compass').getContext('2d')
  const paint=cartography(data,sites)
  const visited=new Set()
  try {
    for(const i of JSON.parse(localStorage.getItem('bendigo:stamps')||'[]')) if(trail.includes(i)) visited.add(i)
  } catch {}
  let goal=null, hour=16, sky='clear', low=false, toastTimer, action, last=-1, lastTramPrompt='', mapObserver, plans
  function toast(text) {
    el('toast').textContent=text;el('toast').hidden=false
    clearTimeout(toastTimer)
    toastTimer=setTimeout(()=>el('toast').hidden=true,3200)
  }
  function show(label,title,html,wide=false,discovery=false) {
    controlsState.reset()
    mapObserver?.disconnect()
    document.exitPointerLock?.()
    panel.classList.toggle('wide',wide)
    panel.classList.toggle('discovery',discovery)
    content.innerHTML=`<div class="eyebrow">${label}</div><h2 id="title">${title}</h2>${html}`
    if(!panel.open) panel.showModal()
    panel.scrollTop=0
    refresh()
  }
  const close=()=>panel.close()
  panel.onclick=e=>{if(e.target===panel) close()}
  el('close').onclick=close
  function guide(i) {
    goal=i
    close()
    if(i!==null) toast('Follow the gold compass marker')
  }
  function travel(i) {
    close()
    goal=null
    action=null
    last=-1
    game.warp(i)
    toast(sites[i].name)
  }
  function stamp(i) {
    visited.add(i)
    try {localStorage.setItem('bendigo:stamps',JSON.stringify([...visited]))} catch {}
    el('count').textContent=`${visited.size} / 8`
    if(goal===i) goal=null
  }
  function note(i,discover=false) {
    if(discover && trail.includes(i)) stamp(i)
    const s=sites[i],next=trail.find(j=>!visited.has(j))
    const title=visited.has(i)?`Field note ${String(trail.indexOf(i)+1).padStart(2,'0')} · ${s.district}`:s.district
    const text=s.note||`A mapped stop at ${Math.abs(s.lat).toFixed(4)}° S, ${s.lon.toFixed(4)}° E.`
    show(safe(title),safe(s.name),`
      <div class="filigree"><img src="${base}compass.svg" alt=""></div>
      <p>${safe(text)}</p>
      ${discover?'':`<a class="source-map" href="${safe(s.osm)}" target="_blank" rel="noopener">
        ${icon('map-pin')} ${s.id.startsWith('study:')?'Approx. ':''}${Math.abs(s.lat).toFixed(5)}° S, ${s.lon.toFixed(5)}° E · OpenStreetMap ↗</a>`}
      ${discover && visited.has(i)?`<div class="stamps" role="img" aria-label="${visited.size} of 8 notes collected">
        ${trail.map(j=>`<b class="${visited.has(j)?'collected':''}"></b>`).join('')}
        <span>${visited.size===8?'Trail complete':visited.size+' / 8 collected'}</span></div>`:''}
      <div class="note-actions">
        <button id="back" title="City map" aria-label="City map">${icon('map')}</button>
        ${discover?`${next!==undefined?`<button id="next">${icon('compass')} Guide to ${safe(sites[next].name)}</button>`:''}
          <button id="continue" class="primary">Continue ${icon('arrow-right')}</button>`:
        `<button id="trace">${icon('compass')} ${goal===i?'Remove marker':'Show on compass'}</button>
          <button id="travel" class="primary">Travel here ${icon('arrow-right')}</button>`}
      </div>`,false,true)
    if(discover) {
      el('continue').onclick=close
      if(el('next')) el('next').onclick=()=>guide(next)
    } else {
      el('travel').onclick=()=>travel(i)
      el('trace').onclick=()=>guide(goal===i?null:i)
    }
    el('back').onclick=map
  }
  function list(items,journal=false) {
    const box=el('places')
    box.innerHTML=items.map(s=>`<button data-site="${s.i}"><span>
      ${visited.has(s.i)?icon('check-circle-2'):trail.includes(s.i)?`${trail.indexOf(s.i)+1}.`:icon('map-pin')}
      ${safe(s.name)}</span><em>${metres(distance(s,p.x,p.z))}</em></button>`).join('') || '<p>No places found.</p>'
    box.querySelectorAll('button').forEach(button=>{
      const i=Number(button.dataset.site)
      button.onclick=()=>note(i,journal && near(sites[i],p.x,p.z))
    })
    refresh()
  }
  function map() {
    show(`Bendigo · ${sites.length} places`,'City map',`<div id="worldmap">
      <div class="map-sheet">
        <canvas id="overview" aria-label="Map of Bendigo, north up. Drag to pan or select a place in the list."></canvas>
        <div class="map-tools">
          <button id="nearby">Around me</button><button id="extent">All sites</button>
          <button id="buildings" aria-pressed="false">Buildings</button>
          <button id="minus" aria-label="Zoom out">−</button><button id="plus" aria-label="Zoom in">+</button>
        </div>
      </div>
      <section id="destinations"><input type="search" id="find" placeholder="Find a landmark…" aria-label="Find a landmark">
      <div id="places" class="list"></div></section>
      <section id="sources" hidden></section></div>
      <small><span id="map-help">Drag to pan. Select a pin to travel or set a marker. Green numbers mark the trail, orange numbers the bus bays and red dots the tram stops.</span><br>
       © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · ODbL ·
       Vicmap & Victorian Heritage Register © State of Victoria · Microsoft · <a href="https://github.com/dmoliveira/WorldBendigo3D/blob/main/NOTICE.md" target="_blank" rel="noopener">Sources</a> ·
       <a href="${base}atlas/" target="_blank" rel="noopener">Aerial atlas ↗</a></small>`,true)
    const ordered=[...trail.map(i=>sites[i]),...sites.filter(s=>!trail.includes(s.i)).sort((a,b)=>distance(a,p.x,p.z)-distance(b,p.x,p.z))]
    list(ordered)
    el('find').oninput=e=>list(ordered.filter(s=>s.name.toLowerCase().includes(e.target.value.toLowerCase())))
    const canvas=el('overview')
    const center=[p.x,p.z]
    let range=760,drag=null,layer=null
    const draw=()=>{
      const rect=canvas.getBoundingClientRect()
      if(!rect.width || !rect.height) return
      canvas.width=Math.round(rect.width*2);canvas.height=Math.round(rect.height*2)
      paint(canvas,p,range,center,visited,goal,game.tram?.position,layer)
    }
    function zoom(factor) {
      range=clamp(range*factor,140,6200)
      draw()
    }
    el('nearby').onclick=()=>{center[0]=p.x;center[1]=p.z;range=420;draw()}
    const hint=el('map-help'),normal=hint.textContent
    el('buildings').onclick=()=>{
      if(layer) layer=null
      else {
        plans??=buildingMap(data.buildings,sites)
        layer=plans.mount(el('sources'),(x,z)=>{center[0]=x;center[1]=z;range=185;draw()},note)
      }
      el('buildings').setAttribute('aria-pressed',String(!!layer))
      el('destinations').hidden=!!layer
      el('sources').hidden=!layer
      el('extent').textContent=layer?'Full map':'All sites'
      hint.textContent=layer?'Outlines and heights are approximate. The three View Street plans use heritage site boundaries. Choose Buildings again to return to places.':normal
      canvas.setAttribute('aria-label',layer?'Building sources. Drag to pan or select a coloured outline.':'Map of Bendigo, north up. Drag to pan or select a place in the list.')
      draw()
    }
    el('extent').onclick=()=>{
      center[0]=layer?460:250;center[1]=layer?-900:-630
      range=layer?Math.max(3140,3900*canvas.width/canvas.height):Math.max(2440,3670*canvas.width/canvas.height)
      draw()
    }
    el('plus').onclick=()=>zoom(.65)
    el('minus').onclick=()=>zoom(1/.65)
    canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?.8:1.25)}
    canvas.onpointerdown=e=>{
      if(!e.isPrimary) return
      canvas.setPointerCapture(e.pointerId)
      drag={x:e.clientX,y:e.clientY,from:[...center],scale:range/canvas.clientWidth,moved:false}
    }
    canvas.onpointermove=e=>{
      if(!drag || !e.isPrimary) return
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(!drag.moved && Math.hypot(dx,dy)<5) return
      drag.moved=true
      center[0]=clamp(drag.from[0]-dx*drag.scale,-1040,1960)
      center[1]=clamp(drag.from[1]-dy*drag.scale,-2780,980)
      draw()
    }
    canvas.onpointerup=e=>{
      if(!drag || !e.isPrimary) return
      if(!drag.moved) {
        const x=center[0]+(e.offsetX-canvas.clientWidth/2)*drag.scale
        const z=center[1]+(e.offsetY-canvas.clientHeight/2)*drag.scale
        if(layer) {layer.pick(x,z);drag=null;draw();return}
        const gap=s=>Math.hypot(s.x-x,s.z-z)
        const closest=sites.reduce((a,b)=>gap(a)<gap(b)?a:b)
        if(gap(closest)<drag.scale*15) note(closest.i)
      }
      drag=null
    }
    canvas.onpointercancel=()=>{drag=null}
    draw()
    mapObserver=new ResizeObserver(draw)
    mapObserver.observe(canvas)
    panel.addEventListener('close',()=>mapObserver.disconnect(),{once:true})
  }
  function journal() {
    show('Heritage trail','Field journal',`<p>${visited.size} of 8 notes collected. Explore a landmark on foot and interact to add its story.</p>
      <div class="row"><span>On foot this session</span><strong id="distance">${metres(game.walked)}</strong></div>
      <div id="places" class="list"></div>
      <div class="row"><button id="start" class="primary">Start at the cathedral</button></div>
      <button id="all">All ${sites.length} places ${icon('map')}</button>`)
    list(trail.map(i=>sites[i]),true)
    el('start').onclick=()=>travel(0)
    el('all').onclick=map
  }
  function daylight() {
    game.rain=sky==='rain'
    game.hour=hour
    lights.set(hour,sky,low)
    el('sky').innerHTML=`${icon(sky==='clear' && (hour<6.5||hour>=19.7)?'moon':weather[sky])}<span id="clock">${times(hour)}</span>${icon('chevron-down')}`
    el('now').textContent=times(hour)
    for(const btn of el('choices').children) btn.classList.toggle('on',btn.dataset.sky===sky)
    refresh()
  }
  function climate() {
    show('14 October · bendigo time','Time & weather',`
      <label for="hour">Time of day <strong id="now">${times(hour)}</strong></label>
      <input type="range" id="hour" min="0" max="23.75" step=".25" value="${hour}">
      <div id="choices">${Object.entries(weather).map(([name,glyph],i)=>`<button data-sky="${name}" class="${name===sky?'on':''}">${icon(glyph)}${['Clear','Cloudy','Rain','Mist'][i]}</button>`).join('')}</div>
      <div class="row"><button id="done" class="primary">Return to the city</button></div>`)
    el('hour').oninput=e=>{hour=Number(e.target.value);daylight()}
    for(const btn of el('choices').children) btn.onclick=()=>{sky=btn.dataset.sky;daylight()}
    el('done').onclick=close
  }
  function settings() {
    const {settings}=controlsState
    show('On foot','Controls & settings',`<div class="controls">
      <span>Walk / run / sprint</span><span>WASD · Shift · Space</span>
      <span>Look around</span><span>Drag / arrows</span>
      <span>Lock / free mouse</span><span>Double-click / Esc</span>
      <span>Interact</span><span>E</span>
      <span>City map / journal</span><span>M / J</span>
      <span>Weather / sound</span><span>T / V</span>
      <span>Reset to fountain</span><span>R</span></div>
      <label for="speed">Movement speed <strong id="multiplier">${settings.speed}×</strong></label>
      <input type="range" min="1" max="3" value="${settings.speed}" step=".25" id="speed">
      <label for="sensitivity">Look sensitivity</label><input type="range" min=".3" max="2" value="${settings.sensitivity}" step=".1" id="sensitivity">
      <label for="volume">Ambient sound <strong id="volumeLabel">${sound.volume}%</strong></label>
      <input type="range" min="0" max="100" value="${sound.volume}" id="volume">
      <label>Always run<input type="checkbox" id="always" ${settings.run?'checked':''}></label>
      <label>Lightweight graphics<input type="checkbox" id="low" ${low?'checked':''}></label>
      <label>Fictional lake swimming<input type="checkbox" id="swim" ${game.swim?'checked':''}></label>
      <button id="reset">Return to Alexandra Fountain ${icon('arrow-right')}</button>
      <small>Mixed-date reconstruction on Dja Dja Wurrung Country. Buildings and terrain are approximate. The hall is an imagined interior. Game paths and water do not represent real-world access.</small>
      <small>© OpenStreetMap contributors · Terrain © Commonwealth of Australia (Geoscience Australia) 2017 · USGS / Mapzen.
      <a href="https://github.com/dmoliveira/WorldBendigo3D/blob/main/NOTICE.md" target="_blank" rel="noopener">Credits & sources</a> · <a href="${base}atlas/">Field atlas</a></small>
      <footer>v${version} · <a href="https://github.com/dmoliveira/WorldBendigo3D" target="_blank" rel="noopener">GitHub</a> · Made by Diego Marinho</footer>`)
    el('sensitivity').oninput=e=>settings.sensitivity=Number(e.target.value)
    el('volume').oninput=e=>{
      sound.setVolume(Number(e.target.value))
      el('volumeLabel').textContent=sound.volume+'%'
      if(!sound.enabled && sound.volume) audio()
    }
    el('speed').oninput=e=>{
      settings.speed=Number(e.target.value)
      el('multiplier').textContent=settings.speed+'×'
      try {localStorage.setItem('bendigo:speed',String(settings.speed))} catch {}
    }
    el('always').onchange=e=>settings.run=e.target.checked
    el('low').onchange=e=>{low=e.target.checked;lights.set(hour,sky,low);game.resize(low)}
    el('swim').onchange=e=>{game.swim=e.target.checked;if(game.wet) game.dry()}
    el('reset').onclick=()=>travel(1)
  }
  function audio() {
    const on=sound.toggle()
    el('audio').innerHTML=icon(on?'volume-2':'volume-x')
    el('audio').setAttribute('aria-label',on?'Mute sound':'Enable sound')
    refresh()
  }
  if(sound.enabled) {
    el('audio').innerHTML=icon('volume-2')
    el('audio').setAttribute('aria-label','Mute sound')
  }
  function fullscreen() {
    if(document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.()?.catch(()=>toast('Fullscreen unavailable'))
  }
  const act=()=>action?.()
  const controlsState=controls(p,{Escape:settings,KeyE:act,KeyJ:journal,KeyM:map,KeyR:()=>travel(1),
    KeyH:settings,KeyT:climate,KeyF:fullscreen,KeyV:audio},()=>panel.open)
  for(const [key,fn] of Object.entries({map,journal,interact:act,settings,sky:climate,audio,screen:fullscreen})) el(key).onclick=fn
  if(!document.fullscreenEnabled) el('screen').hidden=true
  document.onfullscreenchange=()=>{el('screen').innerHTML=icon(document.fullscreenElement?'minimize':'maximize');refresh()}
  refresh()
  el('count').textContent=`${visited.size} / 8`
  return {controls:controlsState,toast,get paused(){return panel.open},update(t){
    const target=sites[goal],dx=target?target.spawn[0]-p.x:0,dz=target?target.spawn[1]-p.z:0
    compass(ctx,p.yaw,target?Math.atan2(dx,-dz):null)
    // Keep call, board and exit in sync with the carriage, even between map redraws.
    if(t-last<.085 && lastTramPrompt===game.tram.prompt) return
    lastTramPrompt=game.tram.prompt
    last=t
    el('pace').hidden=game.tram.riding||game.wet
    el('pace').textContent=['Walk','Run','Sprint'][game.pace]
    paint(el('mini'),p,338,[p.x,p.z],visited,goal,game.tram?.position)
    let closest=sites.reduce((a,b)=>distance(a,p.x,p.z)<distance(b,p.x,p.z)?a:b)
    const featured=trail.map(i=>sites[i]).find(s=>near(s,p.x,p.z))
    if(featured && !game.tram.prompt) closest=featured
    el('location').textContent=closest.name
    el('district').textContent=data.street(p.x,p.z)?.name||closest.district
    const hint=el('guide')
    hint.hidden=!target
    if(target) hint.textContent=`${target.name} · ${metres(Math.hypot(dx,dz))}`
    const prompt=el('interact')
    const lift=game.lift()
    let label=''
    action=null
    if(game.wet) { label='Return to shore';action=game.dry }
    else if(game.tram?.prompt) { label=game.tram.prompt;action=game.tram.toggle }
    else if(lift) {
      label=lift.label
      action=()=>{lift.use();sound.chime();last=-1}
    }
    else if(game.atDoor) {
      label=game.door.open?'Close Town Hall doors':'Open Town Hall doors'
      action=()=>{game.door.toggle();stamp(11);sound.chime()}
    } else if(featured) {
      label=visited.has(featured.i)?'Read field note':'Discover '+featured.name
      action=()=>{sound.chime();note(featured.i,true)}
    } else if(distance(closest,p.x,p.z)<16) {
      label='Explore '+closest.name
      action=()=>note(closest.i)
    }
    prompt.hidden=!label
    if(prompt.lastElementChild.textContent!==label) prompt.lastElementChild.textContent=label
  }}
}
