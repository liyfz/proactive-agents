// Run from prototype/ with node tests/desktop-check.mjs. No browser automation dependencies.
import {spawn} from 'node:child_process'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'

const url = process.argv[2] || 'http://127.0.0.1:5184/index.html?desk'
const location = new URL(url)
assert(location.protocol === 'file:' || ['127.0.0.1','localhost'].includes(location.hostname))
const profile = await mkdtemp(join(tmpdir(),'kimi-desk-'))
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless','--remote-debugging-pipe','--no-first-run','--no-default-browser-check',
  '--disable-background-networking','--disable-extensions','--disable-sync',
  '--user-data-dir='+profile,'--window-size=1392,900','--force-device-scale-factor=1','about:blank'
],{stdio:['ignore','ignore','ignore','pipe','pipe']})

// CDP uses NUL-delimited JSON on pipes 3 and 4. No debugging port.
let id=0, buffer='', intercepted
const pending = new Map(), errors=[]
chrome.stdio[4].setEncoding('utf8').on('data',chunk=>{
  const messages=(buffer+chunk).split('\0')
  buffer=messages.pop()
  for(const line of messages) {
    if(!line)continue
    const message=JSON.parse(line), {method,params}=message
    if(method==='Runtime.exceptionThrown')errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text)
    if(method==='Runtime.consoleAPICalled' && params.type==='error')errors.push(params.args.map(a=>a.value || a.description).join(' '))
    if(method==='Input.dragIntercepted')intercepted=params.data
    pending.get(message.id)?.(message)
  }
})
function send(method,params={},sessionId) {
  const key=++id
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(key);reject(Error(method+' timed out'))},8000)
    pending.set(key,message=>{
      clearTimeout(timer);pending.delete(key)
      if(message.error)reject(Error(method+': '+message.error.message))
      else resolve(message.result)
    })
    chrome.stdio[3].write(JSON.stringify({id:key,method,params,sessionId})+'\0')
  })
}
async function waitFor(test,description,timeout=8500){
  const end=Date.now()+timeout
  while(Date.now()<end){
    const result=await test()
    if(result)return result
    await sleep(100)
  }
  throw Error('Missing '+description)
}
async function attach(targetId){
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true})
  const command=(method,params)=>send(method,params,sessionId)
  await command('Runtime.enable')
  const query=async expression=>{
    const {result,exceptionDetails}=await command('Runtime.evaluate',{expression,returnByValue:true})
    if(exceptionDetails)throw Error(exceptionDetails.exception?.description || exceptionDetails.text)
    return result.value
  }
  const point=selector=>waitFor(()=>query(`(()=>{
    for(const e of document.querySelectorAll(${JSON.stringify(selector)})){
      const r=e.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2
      if(r.width && r.height && e.contains(document.elementFromPoint(x,y)))return {x,y}
    }
  })()`),selector)
  const mouse=(type,pt,buttons=0)=>command('Input.dispatchMouseEvent',{
    type,...pt,buttons,button:type==='mouseMoved'&&!buttons?'none':'left',clickCount:type==='mouseMoved'?0:1
  })
  const click=async selector=>{
    const pt=await point(selector)
    await mouse('mouseMoved',pt);await mouse('mousePressed',pt,1);await mouse('mouseReleased',pt);await sleep(330)
  }
  const capture=async name=>{
    const {data}=await command('Page.captureScreenshot',{format:'png'})
    await writeFile(new URL('../qa/desk-'+name+'.png',import.meta.url),Buffer.from(data,'base64'))
  }
  return {targetId,command,query,point,mouse,click,capture}
}

const ball='[data-agent-ball]', receiver='[data-work-window]'
const feedback='[data-source="feedback"]', settings='[data-source="settings"]'
async function openDesktop(width=1392,height=900,mobile=false){
  const {targetId}=await send('Target.createTarget',{url:'about:blank'})
  const page=await attach(targetId)
  await page.command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
  if(mobile)await page.command('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
  await page.command('Page.navigate',{url})
  await page.point(ball)
  await sleep(420)
  return page
}
async function drag(source,target=source,frame='drag',destination=receiver){
  const across=source!==target
  const from=await source.point(ball), to=await target.point(destination)
  // Use real pointer movement in a single window. For a second target route Chrome's
  // actual native drag payload between the two independent page sessions.
  if(across){
    intercepted=undefined
    await source.command('Input.setInterceptDrags',{enabled:true})
  }
  await source.mouse('mouseMoved',from)
  await source.mouse('mousePressed',from,1)
  if(!across){
    for(let i=1;i<=24;i++) {
      const pt={x:from.x+(to.x-from.x)*i/24,y:from.y+(to.y-from.y)*i/24}
      await source.mouse('mouseMoved',pt,1)
      await sleep(16)
    }
    await sleep(180)
    await target.capture(frame)
    await source.mouse('mouseReleased',to)
    return
  }
  for(const dx of [3,13,24,36]){
    await source.mouse('mouseMoved',{x:from.x+dx,y:from.y},1)
    await sleep(50)
    if(intercepted)break
  }
  const data=await waitFor(()=>intercepted,'native drag payload',1500)
  assert(data.items?.length,'no native drag items')
  for(const type of ['dragEnter','dragOver','drop']){
    await target.command('Input.dispatchDragEvent',{type,data,...to})
    await sleep(95)
  }
  await source.mouse('mouseReleased',from)
  await source.command('Input.setInterceptDrags',{enabled:false})
}
async function result(page,checks){
  const text=()=>page.query(`Array.from(document.querySelectorAll('[data-agent-result]')).map(el=>el.innerText).join(' ')`)
  await waitFor(async ()=>{
    const value=await text()
    return checks.every(check=>check.test(value))
  },'result '+checks.join(', '))
  await sleep(380)
  console.log('PASS',checks.join(' + '))
}
async function editNotes(page,notes){
  await page.click('[data-edit]')
  await page.click('[data-feedback-edit]')
  await page.command('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'a',code:'KeyA',modifiers:4,commands:['selectAll']})
  await page.command('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',modifiers:4})
  await page.command('Input.insertText',{text:notes})
  assert.equal(await page.query("document.querySelector('[data-feedback-edit]').value"),notes)
  await page.click('dialog .dactions .dprimary')
  assert.equal(await page.query("document.querySelectorAll('.d-comment').length"),notes.split('\n').length)
}
async function countsAre(page,subtitle,exporting){
  const rows=await page.query(`Object.fromEntries(Array.from(document.querySelectorAll('.d-bars>div')).map(row=>[
      row.querySelector('span').innerText,parseInt(row.querySelector('b').innerText)
  ]))`)
  assert.deepEqual(rows,{'找不到字幕工具':subtitle,'以为导出要付费':exporting})
}
async function editAndFollow(page) {
  const notes=['小雨：导出要买会员吗？','小雨：保存真的要付费吗？','春晓：导出为什么要付钱？'].join('\n')
  await editNotes(page,notes)
  await sleep(950)
  await countsAre(page,5,4)
  assert.equal(await page.query("document.querySelector('[data-live]').getAttribute('aria-checked')"),'false')
  assert.ok(await page.query("document.querySelector('.d-connect').innerText.includes('更新')"))
  await page.capture('snapshot')
  console.log('PASS single read keeps the original count after editing')
  await page.click('[data-live]')
  await result(page,[/6\s*(?:个)?人/])
  await countsAre(page,2,6)
  await editNotes(page,notes+'\n小溪：视频导出需要会员吗？')
  await result(page,[/7\s*(?:个)?人/])
  await countsAre(page,2,7)
  await page.capture('live')
  await page.click('[aria-label="移除来源"]')
  await countsAre(page,2,4)
  assert.equal(await page.query("document.querySelectorAll('[data-live],.d-badge,[data-preview]').length"),0)
  assert.ok(await page.query("document.querySelector('.d-connect').innerText.includes('未与 Kimi 共享')"))
  await editNotes(page,'甲：字幕按钮在哪里？')
  await sleep(950)
  await countsAre(page,2,4)
  await page.capture('removed')
  console.log('PASS follow reads changes, deduplicates, disconnect restores initial state')
}
async function reviewAndUndo(page) {
  await page.click('[data-preview]')
  const old=await page.query("document.querySelector('dialog .d-old').textContent")
  const draft=await page.query("document.querySelector('dialog textarea').value")
  assert.notEqual(draft,old)
  assert.match(draft,/720p/i)
  await page.capture('preview')
  await page.click('[data-apply]')
  const report="document.querySelector('dialog .d-sheet p').textContent"
  assert.equal(await page.query(report),draft)
  await page.capture('adopted')
  await page.click('[data-undo]')
  await page.click('.d-report')
  assert.equal(await page.query(report),old)
  assert.equal(await page.query("document.querySelector('[data-undo]')"),null)
  await page.capture('undo')
  await page.click('dialog [aria-label="关闭"]')
  console.log('PASS report preview, adoption, undo and reopened original')
}
async function touchDrag(page) {
  const from=await page.point(ball), to=await page.point(receiver)
  const touch=(type,pt)=>page.command('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]})
  await page.capture('phone')
  await touch('touchStart',from)
  for(let i=1;i<=18;i++){
    await touch('touchMove',{x:from.x+(to.x-from.x)*i/18,y:from.y+(to.y-from.y)*i/18})
    await sleep(12)
  }
  await sleep(150)
  await page.capture('phone-drag')
  await touch('touchEnd')
  await result(page,[/5\s*(?:个)?人/,/4\s*(?:个)?人/])
  await countsAre(page,5,4)
  assert.ok(await page.query('document.documentElement.scrollWidth<=innerWidth'))
  await page.capture('phone-result')
  console.log('PASS 390 × 844 touch drag')
}
let active
try{
  const counts=[/5\s*(?:个)?人/,/4\s*(?:个)?人/]
  const page=active=await openDesktop()
  await page.point(feedback);await page.point(settings)
  await page.capture('start')
  await drag(page)
  await result(page,counts)
  await page.capture('feedback')
  await page.click(settings)
  await drag(page,page,'drag-settings')
  await result(page,[/720p/i])
  await page.capture('settings')
  await reviewAndUndo(page)
  await page.click('[aria-label="移除来源"]')
  await page.click(feedback)
  await page.point(receiver)
  await editAndFollow(page)

  const phone=active=await openDesktop(390,844,true)
  await touchDrag(phone)

  const pricing=active=await openDesktop()
  await drag(pricing,pricing,'drop-on-tab',settings)
  await result(pricing,[/720p/])
  await countsAre(pricing,2,4)
  assert.ok(await pricing.query('document.querySelector("[data-source=settings]").getAttribute("aria-pressed")==="true"'))
  await pricing.click('[data-live]')
  await pricing.click('button[aria-label="720p 会员"]')
  await result(pricing,[/导出确实需要会员/])
  await pricing.capture('no-free')
  await pricing.click('[data-preview]')
  assert.doesNotMatch(await pricing.query("document.querySelector('dialog textarea').value"),/免费/)
  await pricing.click('dialog [aria-label="关闭"]')
  await pricing.click('button[aria-label="1080p 免费"]')
  await result(pricing,[/1080p 可免费保存/])
  await pricing.click('.d-back')
  await pricing.click('.d-enter')
  await result(pricing,[/1080p 可免费保存/])
  console.log('PASS drop on tab, live pricing and return from guided demo')
  const home=active=await openDesktop()
  await home.click('[data-popout]')
  const popup=await waitFor(async()=> (await send('Target.getTargets')).targetInfos.find(
    t=>t.type==='page'&&t.openerId===home.targetId
  ),'separate popup')
  const external=await attach(popup.targetId)
  await external.point(receiver)
  await drag(home,external)
  await result(home,counts)
  await external.capture('popup')
  await home.capture('opener')
  assert.deepEqual(errors,[])
  console.log('PASS separate window, native drag payload, no console or runtime errors')
} catch(error){
  await active?.capture('error').catch(()=>{})
  if(active)console.error(await active.query('document.body.innerText.slice(0,1300)').catch(()=>''),errors)
  throw error
} finally {
  await send('Browser.close').catch(()=>chrome.kill())
}
