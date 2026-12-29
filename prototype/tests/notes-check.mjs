import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const tmp=mkdtempSync('/private/tmp/notes-kimi-')
const notes=readFileSync('../设计说明与走查.html','utf8')
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const test=`<script>
window.addEventListener('load',()=>{
 const assert=(b)=>{if(!b)throw new Error('notes check failed')};
 const childImages=[...document.images].filter(i=>!i.closest('dialog'));
 assert(childImages.length===22&&childImages.every(i=>i.complete&&i.naturalWidth>0));
 for(const mode of modes) {
  mode.click()
  for(const button of steps) {
   button.click()
   const frames=panels.filter(p=>!p.hidden);assert(frames.length===1)
   const image=frames[0].querySelector(modes[0]===mode?'.html':'.figma')
   assert(image.offsetWidth>0)
   frames[0].querySelector('.shot').click()
   assert(zoom.open&&zoom.firstElementChild.src===image.src)
   zoom.close()
  }
 }
 modes[0].click();steps[0].click();scrollTo(0,0)
 assert(document.documentElement.scrollWidth<=document.documentElement.clientWidth)
 document.documentElement.dataset.check='pass'
})
</script>`
writeFileSync(tmp+'/notes.html',notes.replace('</body>',()=>test+'</body>'))
execFileSync(chrome,['--headless','--disable-extensions','--no-first-run','--disable-background-networking','--no-default-browser-check','--user-data-dir='+tmp+'/user','--force-device-scale-factor=1','--window-size=1308,940','--virtual-time-budget=3000','--screenshot='+process.cwd()+'/qa/design-notes.png','--dump-dom',pathToFileURL(tmp+'/notes.html').href],{timeout:30000,maxBuffer:14800000,encoding:'utf8',stdio:['ignore','pipe','pipe']}).includes('data-check="pass"')?console.log('PASS notes, 7 steps x 2 views, full-size preview, 22 embedded screenshots'):process.exit(1)
