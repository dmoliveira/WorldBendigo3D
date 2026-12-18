import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

export const url=process.env.BASE_URL||'http://127.0.0.1:4173/WorldBendigo3D/'
export const mobile=process.env.MOBILE==='1'

export async function browserSession(run) {
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
  try {
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:860},
      isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.stack))
    page.on('response',r=>{ if(r.status()>=400) errors.push(`${r.status()} ${r.url()}`) })
    page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()) })
    await mkdir('captures',{recursive:true})
    await page.goto(url+'?inspect',{waitUntil:'domcontentloaded',timeout:60000})
    await page.waitForFunction(()=>window.walk||document.querySelector('progress')?.hidden,null,{timeout:90000})
    assert.deepEqual(errors,[])
    await page.locator('#loading').waitFor({state:'hidden',timeout:15000})
    await page.evaluate(()=>document.fonts.ready)
    const capture=async name=>{
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
      await page.screenshot({path:`captures/${mobile?'mobile-':''}${name}.jpg`,quality:94,animations:'disabled'})
    }
    await run(page,capture)
    assert.deepEqual(errors,[])
  } finally {
    await browser.close()
  }
}

if (import.meta.main) await browserSession(async(page,capture)=>{
  const args=process.argv.slice(2)
  for(const i of args.length?args:['1']) {
    await page.evaluate(i=>walk.game.warp(+i),i)
    await capture(i)
    console.log(await page.evaluate(()=>{
      const r=walk.renderer,gl=r.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
      return {gpu:dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),camera:walk.game.p,render:r.info.render,
        memory:r.info.memory,bytes:performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0)}
    }))
  }
})
