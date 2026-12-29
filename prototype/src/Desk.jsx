import React,{useRef,useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowLeft,ArrowRight,Check,ChevronRight,Folder,Info,FileText,RotateCcw,Undo2,X,Columns2,FileSpreadsheet,Link2} from 'lucide-react'
import {theme,colors} from './study'
import {calculate,examples,labels,issueLabels,identify} from './context'
import {Materials,Mask,Lights} from './Materials'
import {Orb} from './Orb'
import logo from './assets/kimi.webp'
import './desk.css'

const mime='application/x-kimi-work-task'
const initial=calculate({})
export function initialDesk(){
 return {source:'feedback',values:examples,sources:{},live:{},draft:initial.draft,undo:null,latest:null}
}
function detach(){
 const left=window.screenX+Math.max(0,window.outerWidth-635),top=window.screenY+85
 const w=window.open('','_blank','popup,width=610,height=720,left='+left+',top='+top)
 if(!w)return null
 const doc=w.document
 doc.title='项目资料 · Kimi Work'
 doc.documentElement.lang='zh-CN'
 for(const style of document.querySelectorAll('style,link[rel=stylesheet]'))doc.head.appendChild(style.cloneNode(true))
 const node=doc.createElement('div')
 node.id='detached-work'
 doc.body.appendChild(node)
 return {w,node}
}
function AgentSource({read,onDrag,setHot,label,active,land,hoverTab}){
 const touch=useRef(null),[point,setPoint]=useState(null)
 const dragRef=useRef()
 function clear(){
  setPoint(null);touch.current=null;onDrag(false);setHot(false)
 }
 function target(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-work-window]')}
 function move(e){
  const start=touch.current
  if(!start||Math.hypot(start.x-e.clientX,start.y-e.clientY)<6&&!start.moved)return
  start.moved=true;onDrag(true);setPoint({left:e.clientX,top:e.clientY});setHot(!!target(e));hoverTab(e)
 }
 function finish(e){
  const start=touch.current
  if(!start)return
  if(start.moved){
    dragRef.current=Date.now()
    if(target(e))land(e)
  }
  clear()
 }
 return <div className={'d-handoff '+(active?'d-lift':'')}>
  <button aria-label="拖动新手剪辑访谈小球" data-agent-ball draggable="true" className="d-ball" title="拖到资料窗口，或点一下读取当前页"
    onDragStart={e=>{
     e.dataTransfer.setData(mime,'interviews')
     e.dataTransfer.setData('text/plain','Kimi Work · 新手剪辑访谈')
     e.dataTransfer.effectAllowed='copy'
     const art=e.currentTarget.querySelector('.orb')
     e.dataTransfer.setDragImage(art,art.offsetWidth/2,art.offsetHeight/2)
     onDrag(true)
    }}
    onDragEnd={()=>{dragRef.current=Date.now();clear()}}
    onPointerDown={e=>{if(e.pointerType!=='mouse'){e.currentTarget.setPointerCapture(e.pointerId);touch.current={x:e.clientX,y:e.clientY}}}}
    onPointerMove={move} onPointerUp={finish} onPointerCancel={()=>{if(touch.current)clear()}}
    onClick={e=>{if(!e.detail||!dragRef.current||Date.now()-dragRef.current>300)read()}}>
     <Orb size={55}/>
  </button>
  <div><b>{label}</b><small>松开后，只读当前页</small></div>
  <svg className="d-flight" viewBox="0 0 83 35" fill="none" aria-hidden="true">
    <path d="M2 24Q26 -4 42 13T78 15" stroke="currentColor" strokeWidth="1.7" strokeDasharray="3 5" strokeLinecap="round"/>
    <path d="M69 15L79 13 78 23" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
  {point&&createPortal(<div className="d-ghost" style={{...point,'--shift':getComputedStyle(document.querySelector('[data-agent-ball]')).getPropertyValue('--shift')}}><Orb size={52}/></div>,document.body)}
 </div>
}
function Findings({report,sources,latest,open,remove,draft,working,stale,live,showSource}){
 const {counts:[a,b],counts,total,free,why,plan,price,priceNote}=report
 const keys=Object.keys(sources)
 const settings=latest==='settings'
 const heading=!keys.length?'4 个人以为导出要付费':
   settings?free?.length?price:'导出确实需要会员':
   a>b?a+' 个人没找到字幕工具':a===b?'两个问题各有 '+a+' 人遇到':b+' 个人以为导出要付费'
 return <div data-agent-result className="d-answer">
   <div className="drow">
    <div className="brand"><img src={logo} alt=""/>Kimi</div>
    <button className="d-evidence" onClick={()=>open('evidence')}><FileSpreadsheet/>{total} 人的反馈<ChevronRight/></button>
   </div>
   <div aria-live="polite" key={latest+counts.join()+price+total} className="d-change">
    <h2>{heading}</h2>
    <div className="d-bars">
     {(a>b?[0,1]:[1,0]).map(i=><div key={i}><span>{issueLabels[i]}</span>
       <progress value={counts[i]} max={Math.max(a,b)+1} aria-label={issueLabels[i]}/>
       <b>{counts[i]} 人</b></div>)}
    </div>
    <div className="d-advice">
      {!keys.length?<p>建议先改导出页。让大家一眼看出，不买会员也能保存视频。</p>:<>
      {why&&<p>{why}</p>}
      {settings&&free?.length>0&&<p>有 {b} 人以为必须买会员。{priceNote}</p>}
      {settings&&free?.length===0&&<p>{priceNote}</p>}
      {!settings&&<p>{a>b?'建议先改字幕。':''}{plan}</p>}
      {sources.settings&&!settings&&a>=b&&<p>{price}。</p>}
      {settings&&a>=b&&<p>{a>b?'优先改字幕，遇到这个问题的人更多。':plan}</p>}
      </>}
    </div>
   </div>
   {keys.length>0&&<div className="d-links">
    {keys.map(key=><div className="d-badge" key={key}><button onClick={()=>showSource(key)}><Link2/>{labels[key]}{live[key]?' · 跟进中':stale(key)?' · 有更新':''}</button>
    <button onClick={()=>remove(key)} aria-label={'移除'+labels[key]}><X/></button></div>)}
   </div>}
   {working?<div role="status" className="d-analyzing"><Orb size={20}/>正在核对{labels[working]}…</div>:keys.length>0&&
    <div className="d-actionrow">{draft===report.draft?<button className="dplain" onClick={()=>open('report')}><Check/>查看评审稿</button>:<button data-preview className="dprimary" onClick={()=>open('preview')}>预览改稿<ArrowRight/></button>}
     <button className="dplain" onClick={()=>open('evidence')}>查看依据</button>
    </div>}
 </div>
}
function DeskModal({mode,close,report,draft,undo,apply,takeBack,reset}){
 const [edit,setEdit]=useState(report.draft)
 const base=useRef(report.draft)
 const changed=base.current!==report.draft
 if(mode==='evidence')return <Mask title="这些人数怎么算的？" close={close}>
   <p>按姓名去重。同一人反复提到同一问题只算一次，提到两个问题则分别计入。内测留言按关键词归类，可以在原窗口更正。</p>
   <div className="d-proof">{report.entries.map((row,i)=><div key={i}>
    <div className="drow"><b>{row.name}</b><small>{row.original?'访谈':'内测'} · {['其他','找不到字幕','导出付费','两个问题'][identify(row)]}</small></div>
    <p>{row.text}</p></div>)}</div>
  </Mask>
 if(mode==='preview')return <Mask title="更新周五评审稿" close={close} footer={<>
    <button className="dgrey" onClick={close}>保留原稿</button>
    <button data-apply className="dprimary" disabled={!edit.trim()||changed} onClick={()=>apply(edit.trim())}>采用修改</button></>}>
    <p>第 3 页　·　现在的内容</p><div className="d-old">{draft}</div>
    <p>修改后</p><textarea aria-label="修改后的评审稿" rows="5" value={edit} onChange={e=>setEdit(e.target.value)}/>
    {changed?<button className="dplain" onClick={()=>{base.current=report.draft;setEdit(report.draft)}}>材料变了，重新拟稿</button>:<small>只更新这份示例文稿。原始留言和设置不会变。</small>}
  </Mask>
 if(mode==='report')return <Mask title="周五评审稿" close={close} footer={<>{undo!=null&&<button className="dplain" data-undo onClick={takeBack}><Undo2/>撤销修改</button>}<span className="flex"/><button className="dprimary" onClick={close}>完成</button></>}>
   <p>第 3 页　·　新手剪辑访谈</p>
   <div className="d-sheet"><h3>第一次剪视频，大家卡在哪儿？</h3><p>{draft}</p></div>
   {undo!=null&&<small>已更新评审稿。后续材料发生变化时，仍需你确认修改。</small>}
  </Mask>
 if(mode==='reset')return <Mask title="恢复示例内容？" close={close} footer={<button className="dprimary" onClick={reset}>恢复示例</button>}><p>这会清除本次在双窗里输入的反馈、设置和评审稿修改。</p></Mask>
 return <Mask title="把小球带到另一个窗口" close={close}>
   <p>试试拖到「内测反馈」，再切换到「导出设置」拖一次。Kimi 会把两份资料和原来的 8 份访谈放在一起看。点小球也能读取当前页。</p>
   <p>点资料窗口右上角的箭头，可在支持弹窗的浏览器里试两个独立窗口。没有授予访问其他应用或浏览器标签的权限。</p>
   <p>默认只读一次。打开「跟进变化」后，修改该页会自动重新核对。点来源旁的 ×，可以停止跟进并移除对应内容。已确认的改稿会保留。</p>
   <p>本地交互原型使用示例访谈和关键词匹配。可以粘贴自己的留言，或更正分类。数据不上传，刷新即清空。双窗和原来的分步演示各自保留进度。</p>
 </Mask>
}
export function Desk({state,set,exit,color}){
 const {values,source,sources,live,draft,undo,latest}=state
 const [hot,setHot]=useState(false),[active,onDrag]=useState(false),[popup,setPopup]=useState(null)
 const [mode,open]=useState(''),[toast,say]=useState(''),[working,work]=useState(null)
 const landing=useRef(null),jobs=useRef({}),frame=useRef(null),pop=useRef(null),timer=useRef(null)
 const report=calculate(sources)
 function message(text){clearTimeout(timer.current);say(text);timer.current=setTimeout(()=>say(''),2900)}
 function patch(fields){set(prev=>({...prev,...fields}))}
 function stale(key){return !!sources[key]&&sources[key]!==values[key]}
 function closePopup(){
  if(pop.current&&!pop.current.closed)pop.current.close()
  pop.current=null;setPopup(null)
 }
 function toggleWindow(){
   if(popup){closePopup();return}
   const child=detach()
   if(!child){message('浏览器未打开新窗口。仍可直接拖到并排的资料页。');return}
   pop.current=child.w
   child.w.addEventListener('pagehide',()=>{if(pop.current===child.w){pop.current=null;setPopup(null);onDrag(false);setHot(false)}})
   setPopup(child)
 }
 useEffect(()=>{
   const cancel=()=>{onDrag(false);setHot(false)}
   for(const key of Object.keys(live))if(live[key]&&stale(key))read(key,values[key],true)
   const close=()=>{pop.current?.close()}
   const key=e=>{if(e.key==='Escape')cancel()}
   window.addEventListener('keydown',key);window.addEventListener('pagehide',close)
   return ()=>{clearTimeout(timer.current);Object.values(jobs.current).forEach(clearTimeout);window.removeEventListener('keydown',key);window.removeEventListener('pagehide',close);close()}
 },[])
 function read(key=source,data=values[key],auto=false){
   onDrag(false);setHot(false)
   clearTimeout(jobs.current[key])
   work(key)
   jobs.current[key]=setTimeout(()=>{
    delete jobs.current[key]
    set(prev=>({...prev,sources:{...prev.sources,[key]:data},latest:key}))
    work(Object.keys(jobs.current)[0]||null)
    if(sources[key]===data)message('这页没有变化，已保留上次的结果。')
    else if(auto)message('「'+labels[key]+'」有变化，已重新核对。')
    requestAnimationFrame(()=>{
     if(!frame.current)return
     const area=frame.current
     const answer=area.querySelector('.d-answer')
     const target=area.scrollHeight-area.clientHeight
     area.scrollTo({top:Math.max(0,Math.min(target,answer.offsetTop-area.offsetTop-5)),behavior:'smooth'})
    })
   },auto?420:770)
 }
 function change(key,v){
  set(prev=>({...prev,values:{...prev.values,[key]:v}}))
  if(live[key])read(key,v,true)
 }
 function follow(){
   if(live[source]&&jobs.current[source]){clearTimeout(jobs.current[source]);delete jobs.current[source];work(Object.keys(jobs.current)[0]||null)}
   if(!live[source]&&stale(source))read()
   patch({live:{...live,[source]:!live[source]}})
   message(live[source]?'已停止跟进，保留上次读取的内容。':'这页有变化时，我会重新核对。')
 }
 function remove(key){
  clearTimeout(jobs.current[key]);delete jobs.current[key];work(Object.keys(jobs.current)[0]||null)
  set(prev=>{
    const next={...prev.sources};delete next[key]
    return {...prev,sources:next,live:{...prev.live,[key]:false},latest:Object.keys(next).at(-1)||null}
  })
  message('已移除「'+labels[key]+'」，评审稿没有改动。')
 }
 function reset(){
  Object.values(jobs.current).forEach(clearTimeout);jobs.current={};work(null);say('');open('');set(initialDesk())
 }
 function hoverTab(e){
   const hit=e.currentTarget.ownerDocument.elementFromPoint(e.clientX,e.clientY)
   const tab=hit?.closest('[data-source]')?.dataset.source
   if(tab&&tab!==source)patch({source:tab})
   return tab||source
 }
 function land(e){
   const which=hoverTab(e)
   landing.current={x:e.clientX,y:e.clientY}
   read(which)
 }
 function indicate(e){
   if(!active&&!Array.from(e.dataTransfer.types).includes(mime))return
   e.preventDefault()
   e.dataTransfer.dropEffect='copy'
   setHot(true)
   hoverTab(e)
 }
 const dropProps={
   onDragEnter:indicate,
   onDragOver:indicate,
   onDragLeave:e=>{if(!e.currentTarget.contains(e.relatedTarget))setHot(false)},
   onDrop:e=>{
    e.preventDefault()
    if(e.dataTransfer.getData(mime)==='interviews'||(active&&e.dataTransfer.getData('text/plain')==='Kimi Work · 新手剪辑访谈'))land(e)
    else {setHot(false);onDrag(false)}
   }
 }
 function showSource(key){patch({source:key});popup?.w.focus()}
 const paper=<Materials {...{source,values,change,dropProps,hot,active,toggleWindow,follow,landing}} remove={()=>remove(source)} detached={!!popup} working={working===source} stale={stale(source)} setSource={showSource} read={()=>read()} connected={sources[source]} live={!!live[source]}/>
 const th=theme(colors[color])
 return <main className="desk" style={th}>
  <div className="d-top">
    <button className="d-back" onClick={exit} title="回到之前的对话演示"><ArrowLeft/>分步演示</button>
    <span className="d-path"><Folder/> 视频剪辑改版<ChevronRight/>双窗工作台</span>
    <span className="flex"/>
    <button className="d-report" onClick={()=>open('report')}><FileText/>周五评审稿 {undo!=null&&<Check/>}</button>
    <button className="icon" onClick={()=>open('reset')} title="重置双窗" aria-label="重置双窗"><RotateCcw/></button>
    <button className="icon" onClick={()=>open('help')} title="双窗说明" aria-label="双窗说明"><Info/></button>
  </div>
  <div className={'d-canvas '+(popup?'d-popped':'')}>
   <section className="d-window d-chat">
    <div className="d-title"><Lights/><span><img src={logo} alt=""/>Kimi Work</span><b><i/>新手剪辑访谈</b></div>
    <div className="d-conversation" ref={frame}>
     <div className="d-prompt">第一次剪视频，大家都卡在哪儿？</div>
     <Findings {...{sources,report,latest,open,remove,draft,working,stale,live,showSource}}/>
    </div>
    <AgentSource {...{active,onDrag,setHot,land,hoverTab}} read={()=>read()} label={active?'放到资料页上':stale(source)?'拖过去，重新核对':Object.keys(sources).length===2?'拖动小球，重新核对':sources[source]?'也可以拖到「'+labels[source==='feedback'?'settings':'feedback']+'」':'拖我到另一个窗口'}/>
   </section>
   {popup?<><div className="d-elsewhere"><Columns2 size={33}/><h3>资料已在独立窗口打开</h3><p>把小球拖到那个窗口，就能带回这页的内容。</p><button className="dgrey" onClick={toggleWindow}>合并窗口</button></div>
   {createPortal(<div className="desk d-external" style={th}>{paper}</div>,popup.node)}</>:paper}
  </div>
  {toast&&<div role="status" className="d-toast">{toast}</div>}
  {mode&&<DeskModal key={mode} {...{mode,report,draft,undo,open,reset,latest}} close={()=>open('')} apply={text=>{patch({draft:text,undo:draft});open('report')}} takeBack={()=>{patch({draft:undo,undo:null});message('已恢复上一版评审稿。');open('')}}/>}
 </main>
}
