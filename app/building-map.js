import { contains, coordinates, mapLink } from './city.js'

const sources={
  osm:['OpenStreetMap','#376464','w37555667'],
  vic:['Vicmap','#695793','vic:1156779:0'],
  ms:['Aerial estimates','#ae582d','ms:72005'],
  study:['View Street studies','#a72d59','study:H0119'],
}
const studies={'study:H0119':'The Capital Theatre','study:H1334':'The Engine Room','study:H0793':'Dudley House'}
const number=value=>value.toLocaleString('en-AU')

// Only allocate vector paths when the player opens the building layer. Keep
// coordinates in local metres for both hit testing and zooming.
export function buildingMap(buildings,sites) {
  const totals={osm:0,vic:0,ms:0,study:0}
  const destinations=new Map(sites.map(s=>[s.id,s]))
  // Some landmarks are mapped independently of their roof.
  for(const [plan,poi] of [['study:H0119','n8079517217'],['ms:72005','w1349121202'],
      ['w1059815492','n8080501117'],['w329659393','w179560109'],
      ['w33119552','n2345142628'],['w222244324','n2345142628']]) {
    destinations.set(plan,destinations.get(poi))
  }
  const plans=buildings.map(b=>{
    const source=b.id.includes(':')?b.id.split(':')[0]:'osm'
    totals[source]++
    const path=new Path2D()
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,twiceArea=0
    for(let i=1;i<b.points.length;i++) {
      const [x,z]=b.points[i-1],[u,v]=b.points[i]
      left=Math.min(left,x);right=Math.max(right,x)
      top=Math.min(top,z);bottom=Math.max(bottom,z)
      twiceArea+=x*v-u*z
      path.lineTo(x,z)
    }
    path.closePath()
    return {b,source,path,left,right,top,bottom,area:Math.round(Math.abs(twiceArea)/2)}
  })
  let selected
  function draw(ctx,[cx,cz],zoom) {
    const dx=ctx.canvas.width/(2*zoom),dz=ctx.canvas.height/(2*zoom)
    ctx.save()
    ctx.scale(zoom,zoom);ctx.translate(dx-cx,dz-cz)
    ctx.lineJoin='round';ctx.lineWidth=1.15/zoom;ctx.strokeStyle='#fff2d6'
    for(const p of plans) {
      if(p.left>cx+dx || p.right<cx-dx || p.top>cz+dz || p.bottom<cz-dz) continue
      ctx.fillStyle=sources[p.source][1]
      ctx.fill(p.path)
      if(zoom>.8) ctx.stroke(p.path)
    }
    if(selected) {
      ctx.strokeStyle='#182b2b';ctx.lineWidth=9/zoom;ctx.stroke(selected.path)
      ctx.strokeStyle='#ffda71';ctx.lineWidth=5/zoom;ctx.stroke(selected.path)
    }
    ctx.restore()
  }
  function select(p,info,showPlace) {
    selected=p
    if(!p) {
      info.textContent='Select a coloured outline to see its source, area and height data.'
      return
    }
    const {b:{id,p:tags,estimate,fitted},area,source}=p
    const site=destinations.get(id)
    const title=document.createElement('strong'),details=document.createElement('div'),link=document.createElement('a')
    title.textContent=tags.name||studies[id]||site?.name||({ms:'Estimated roof outline',vic:'Vicmap building'})[source]||'Mapped building'
    const levels=tags['building:levels']
    const height=tags.height?`${tags.height} m mapped height`:levels?`${levels} mapped level${levels==='1'?'':'s'}`:
      estimate?`${estimate} m estimated height`:'Height unknown'
    const from=source==='ms'?'Microsoft':sources[source][0]
    details.textContent=`${from} · ${id}${fitted?' · Edge adjusted':''}\n≈ ${number(area)} m² · ${height}`
    link.href=mapLink(id,coordinates((p.left+p.right)/2,(p.top+p.bottom)/2))
    link.target='_blank';link.rel='noopener'
    link.textContent=source==='osm'?'OpenStreetMap record ↗':'View area on OpenStreetMap ↗'
    info.replaceChildren(title,details,link)
    if(site) {
      const visit=document.createElement('button')
      visit.textContent='View place →'
      visit.onclick=()=>showPlace(site.i)
      info.append(visit)
    }
  }
  function mount(panel,focus,showPlace) {
    panel.innerHTML=`<strong>${number(plans.length)} building outlines</strong>
      <p>Choose a source to see an example.</p>
      <div class="source-keys">${Object.entries(sources).map(([key,[label,color,id]])=>`<button data-example="${id}">
        <span><b style="background:${color}"></b>${label}</span><em>${number(totals[key])}</em></button>`).join('')}</div>
      <div id="building-info" aria-live="polite"></div>`
    const info=panel.querySelector('#building-info')
    select(null,info,showPlace)
    for(const btn of panel.querySelectorAll('[data-example]')) {
      const p=plans.find(p=>p.b.id===btn.dataset.example)
      btn.disabled=!p
      btn.onclick=()=>{
        select(p,info,showPlace)
        focus((p.left+p.right)/2,(p.top+p.bottom)/2)
      }
    }
    function pick(x,z) {
      const plan=plans.findLast(p=>x>=p.left && x<=p.right && z>=p.top && z<=p.bottom && contains(p.b.points,x,z))
      select(plan,info,showPlace)
    }
    return {draw,pick}
  }
  return {mount}
}
