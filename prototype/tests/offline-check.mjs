import {readFile,writeFile,mkdtemp} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const exec=promisify(execFile)
const tmp=await mkdtemp('/private/tmp/kimi-standalone-')
const src=await readFile('../Kimi-Work.html','utf8')
const browser='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const runner=`<script>
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const btn=s=>[...document.querySelectorAll('button')].find(b=>b.innerText.trim()===s||b.getAttribute('aria-label')===s)
const click=async s=>{const b=btn(s);if(!b)throw Error('missing '+s);b.click();await wait(220)}
const assert=(cond,msg)=>{if(!cond)throw Error(msg)}
async function test(){
 await wait(550)
 const name=location.hash.substring(1)
 assert(btn('持续跟进'),'no render')
 if(name==='settings'||name==='phone-settings'){
  await click('持续跟进')
 }else if(name==='purple'||name==='cue'){
  await click('持续跟进');await click('开始跟进');await click('周五评审');await wait(name==='cue'?8650:2900)
 }else if(name==='theme'){
  await click('更换任务颜色');await click('橙色')
  assert(document.querySelector('.selected').innerText.includes('新手剪辑访谈'),'task color')
  await click('更换任务颜色')
 }else if(name==='approve'||name==='source'||name==='memory'){
  await click('持续跟进');await click('开始跟进');await wait(8600)
  await click('查看对比')
  if(name==='source')await click('看看原话')
  if(name==='memory')document.querySelector('.recall').click()
  if(name==='approve')await click('预览修改')
 }else if(name==='flow'){
  await click('持续跟进');await click('开始跟进');await click('暂停跟进');await click('继续跟进');await wait(8600)
  await click('稍后');await click('待审阅 · 查看对比');await click('看看原话');assert(document.querySelectorAll('.sources article').length===8,'sources')
  await click('返回对比');await click('预览修改')
  const field=document.querySelector('.diff textarea')
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(field,'已编辑的测试结论')
  field.dispatchEvent(new Event('input',{bubbles:true}));await wait(150)
  await click('采用修改')
  assert(document.querySelector('.claim').innerText.includes('已编辑的测试结论'),'edit')
  assert(document.querySelector('.dataRow b').innerText.includes('4 人'),'updated chart')
  await click('撤销');assert(document.querySelector('.dataRow b').innerText.includes('9 次'),'restored chart')
  assert(document.querySelector('.claim').innerText.includes('放到工具栏'),'undo')
  await click('再看一次');await click('保留原稿')
  assert(document.body.innerText.includes('已保留原稿'),'keep')
  await click('重新开始');await click('持续跟进');await click('只记录');await click('开始跟进');await wait(8400)
  assert(!btn('查看对比')&&document.body.innerText.includes('已核对'),'quiet')
  await click('重新开始')
  let sel=document.querySelector('select.scenarios')
  sel.value='1';sel.dispatchEvent(new Event('change',{bubbles:true}));await wait(80)
  await click('持续跟进');await click('开始跟进');await wait(8500)
  assert(!btn('查看对比')&&document.body.innerText.includes('已核对'),'equal')
  await click('下一步')
  assert(document.body.innerText.includes('6 个人没找到'),'equal sort')
  await click('保留原稿')
 }else if(name==='auto'){
  await click('自动演示');await wait(18200)
  assert(document.querySelector('.page-title').textContent==='周五评审'&&document.querySelector('.context')?.innerText.includes('建议先改导出页'),'cross-task alert')
  await wait(3400);assert(document.querySelector('.returnCue'),'back at source')
  await wait(19300);assert(document.body.innerText.includes('评审稿已更新'),'autoplay')
 }else if(name==='return'||name==='compare'||name==='phone-review'||name==='phone-return'||name==='phone-approve'){
  await click('持续跟进');await click('开始跟进');await wait(8900)
  if(name==='compare'||name==='phone-review'||name==='phone-approve')await click('查看对比')
  if(name==='phone-approve')await click('预览修改')
 }
 assert(document.body.scrollWidth<=window.innerWidth,'body overflow')
 await wait(400)
 document.getAnimations().forEach(a=>{ if(Number.isFinite(a.effect.getComputedTiming().endTime))a.finish() })
 assert(!window.__renderErrors.length,window.__renderErrors.join(' | '))
 document.documentElement.setAttribute('data-result','pass');parent.postMessage('pass','*')
}
test().catch(err=>document.documentElement.setAttribute('data-result',err.message))
</script>`
const url=path.join(tmp,'test.html')
const monitor=`<script>
window.__renderErrors=[]
const recordProblem=error=>window.__renderErrors.push(String(error))
addEventListener('error',e=>recordProblem(e.message))
addEventListener('unhandledrejection',e=>recordProblem(e.reason))
const reportError=console.error.bind(console)
console.error=(...args)=>{recordProblem(args[0]);reportError(...args)}
</script>`
await writeFile(url,src.replace('</head>',()=>monitor+'</head>').replace('</body>',()=>runner+'</body>'))
const preview=path.join(tmp,'small.html')
await writeFile(preview,`<style>body{margin:0}</style><iframe width="320" height="650" style="border:0"></iframe><script>let f=document.querySelector('iframe');f.src='test.html'+location.hash;window.addEventListener('message',e=>{if(e.source===f.contentWindow)document.documentElement.setAttribute('data-result',e.data)})</script>`)
for(const [name,w,h,ms] of [['phone-settings',320,650,2700],['phone-review',320,650,13500],['phone-approve',320,650,13500],['phone-return',320,650,12500],['offline',1308,840,1200],['narrow',320,650,1800],['settings',1308,840,1700],['purple',1308,840,5800],['cue',1308,840,11500],['theme',1308,840,2700],['return',1308,840,11000],['compare',1308,840,11500],['approve',1308,840,13500],['source',1308,840,13500],['memory',1308,840,13500],['flow',1308,840,41000],['auto',1308,840,43500]]){
 if(process.argv.length>2&&!process.argv.includes(name))continue
 const {stdout}=await exec(browser,['--headless','--disable-extensions','--no-default-browser-check','--no-first-run','--disable-background-networking','--user-data-dir='+path.join(tmp,'chrome'), '--force-device-scale-factor=1','--window-size='+w+','+h,'--virtual-time-budget='+ms,'--screenshot='+path.resolve('qa',name+'.png'),'--dump-dom',pathToFileURL(name==='offline'?path.resolve('../Kimi-Work.html'):w===320?preview:url).href+'#'+name],{timeout:30000,maxBuffer:3000000})
 const result=name==='offline'?(stdout.includes('class="follow-row"')?'pass':'blank'):(stdout.match(/data-result="([^"]+)"/)?.[1]||'timeout')
 console.log(name,w,h,result)
 if(result!=='pass')process.exitCode=1
}
