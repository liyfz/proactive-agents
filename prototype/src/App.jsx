import React,{useState,useEffect,useRef,useMemo,useCallback} from 'react'
import {Monitor,MessageCircleMore,MessageCirclePlus,PanelsTopLeft,PanelLeft,PanelRight,Plug,AlarmClock,Search,ChevronDown,ChevronRight,ChevronLeft,Folder,FolderOpen,FileText,FileSpreadsheet,Paperclip,ArrowUp,ArrowRight,Plus,Mic,ShieldCheck,MoreHorizontal,Copy,RotateCcw,Check,Pause,Play,Undo2,Info,Compass,BookOpen,Clock3,ChevronsLeft,Settings2,X,BellRing,EyeOff,Expand,ChevronsUp,ArrowLeft,Ellipsis,TriangleAlert,ScanSearch,History,SquarePen,LayoutDashboard,ClipboardCheck,CheckCheck} from 'lucide-react'
import {dataset,guidance,levels,scenarios,goal,oldLine,newLine,tasks,theme,colors} from './study'
import {Companion,Orb} from './Orb'
import {Panel} from './Panels'
import {Desk,initialDesk} from './Desk'
import logo from './assets/kimi.webp'
const preset={level:1,draft:true,until:'周五评审前'}
const statuses=['回看「改版讨论」','按人数重新统计','核对每个人的原话']
function Icon({label,children,...rest}){return <button type="button" title={label} aria-label={label} className="icon" {...rest}>{children}</button>}
function Side({hide,open,other,step,seen,paused,done,sendNotice,palette}){
 const [projects,setProjects]=useState(true),[taskList,setTasks]=useState(true)
 return <aside className="rail">
  <div className="traffic"><span/><span/><span/><Icon label="收起侧栏" onClick={hide}><PanelLeft/></Icon><Icon label="搜索本项目" onClick={()=>open('search')}><Search/></Icon></div>
  <div className="modes"><button className="active" onClick={()=>open('main')}><Monitor/>Work</button><button onClick={()=>sendNotice('原型只展示 Work 模式中的持续跟进。')}><MessageCircleMore/>Chat</button></div>
  <nav>
   {[[MessageCirclePlus,'新建任务','new'],[LayoutDashboard,'看板','dashboard'],[Plug,'插件'],[AlarmClock,'定时任务']].map(([Item,label,to])=><button key={label} onClick={()=>to?open(to):sendNotice('此演示仅包含视频剪辑改版任务。')}><Item/>{label}{to==='new'&&<kbd>⌘ K</kbd>}</button>)}
  </nav>
  <button className="sec" onClick={()=>setProjects(!projects)}>项目{projects?<ChevronDown/>:<ChevronRight/>}</button>
  {projects&&<><button className="rail-item project-name" onClick={()=>open('project')}><Folder/>视频剪辑改版</button>
  <button data-drop="source" className="rail-item file" onClick={()=>open('source')}><FileSpreadsheet/>访谈记录</button>
  <button data-drop="report" className="rail-item file" onClick={()=>open('report')}><FileText/>周五评审稿</button></>}
  <button className="sec" aria-expanded={taskList} onClick={()=>setTasks(!taskList)}>任务{taskList?<ChevronDown/>:<ChevronRight/>}</button>
  {taskList&&tasks.map((task,id)=><button key={task.name} className={'rail-item task '+(+other===id?'selected':'')} style={theme(colors[palette[id]])} onClick={()=>open('task-'+id)} aria-current={+other===id?'page':undefined}>
    <span className="taskDot"/>{task.name}{id===0&&step>=2&&!done&&<span className="running">{paused?<Pause/>:seen||step===6?<Check/>:<Orb size={16}/>}</span>}
  </button>)}
  <button className="user" onClick={()=>open('help')}><img src={logo} alt=""/>Kimi Work <small>概念版</small><MoreHorizontal/></button>
 </aside>
}
function Guide({step,view,go,next,playing,play,hidden,hide,scn,setScn,help,reset,muted,changed,paused,done,other}){
 const [menu,setMenu]=useState(false)
 let [title,hint]=guidance[step]
 if(step===3&&view==='later')[title,hint]=['稍后审阅','从「待审阅」重新查看这条发现。']
 if(step===3&&muted)[title,hint]=['已记在任务里','打开「跟进记录」看结果。']
 if(step===3&&other&&!muted)hint='回到「新手剪辑访谈」看新发现。'
 if(step===4&&!changed)hint='按人数算，还是找不到字幕的人更多。'
 if(step===2&&other)hint='访谈还在核对，可以接着准备评审。'
 if(paused&&step===2)hint='已暂停，点继续就能接着核对。'
 if(done&&step<6)[title,hint]=['已结束跟进','不会再有新提醒。点击重新体验。']
 if(hidden)return <button className="restore" onClick={hide}><ChevronsUp/>演示导航</button>
 return <div className="guide">
  <div className="g-left">
   <button className="chapter" onClick={()=>setMenu(!menu)}><span>0{step+1} <em>/ 07</em></span><ChevronDown/></button>
   <div className="g-text"><b>{title}</b><span>{hint}</span></div>
  </div>
  <div className="g-right">
   <select className="scenarios" value={scn} aria-label="切换演示情境" onChange={e=>setScn(+e.target.value)}>{scenarios.map((n,i)=><option key={i} value={i}>{n}</option>)}</select>
   <Icon label="交互说明" onClick={help}><Info/></Icon>
   <Icon label="重新开始" onClick={reset}><RotateCcw/></Icon>
   <button className="autoplay" aria-label={playing?"暂停演示":"自动演示"} onClick={play}>{playing?<Pause/>:<Play/>}<span>{playing?'暂停演示':'自动演示'}</span></button>
   <div className="navpair"><Icon label="上一步" onClick={()=>go(step-1)} disabled={step===0}><ChevronLeft/></Icon>
   <button className="advance" disabled={step===5} onClick={next}>{step===6||done&&step<6?'再体验':step===5?'待确认':'下一步'}<ChevronRight/></button></div>
   <Icon label="隐藏演示导航" onClick={hide}><X/></Icon>
  </div>
  {menu&&<><button className="veil" onClick={()=>setMenu(false)} aria-label="关闭章节"/><div className="chapters"><h4>演示步骤</h4>{guidance.map(([v],i)=>i===5&&!changed?null:<button key={i} className={i===step?'current':''} onClick={()=>{go(i);setMenu(false)}}>0{i+1}　{v}{i===step&&<Check/>}</button>)}<button onClick={()=>{setMenu(false);setScn(1-scn)}}>切换到「{scenarios[1-scn]}」</button><button onClick={()=>{setMenu(false);help()}}>交互说明</button></div></>}
 </div>
}
function Composer({open,submit,notify,other,step}){
 const [draft,setDraft]=useState(''),[menu,setMenu]=useState(''),[model,setModel]=useState('K3 进阶')
 function send(){if(draft.trim()){submit(draft.trim());setDraft('');setMenu('')}}
 return <div className="composer">
  <textarea rows="1" aria-label="发消息" value={draft} placeholder={step===4?'问问访谈里的细节…':'尽管问，或做个任务…'} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/>
  <div className="compose-actions">
   <Icon label="选择项目资料" onClick={()=>open('project')}><Plus/></Icon>
   <button onClick={()=>open(step>1?'settings':'setup')}><ShieldCheck/>默认 <ChevronDown/></button>
   <div className="flex"/>
   <button onClick={()=>setMenu(!menu?'model':'')}>{model}<ChevronDown/></button>
   <Icon label="语音输入" onClick={()=>notify('演示版不调用麦克风，请用文字输入。')}><Mic/></Icon>
   <button aria-label="发送" disabled={!draft.trim()} className="send" onClick={send}><ArrowUp/></button>
  </div>
  {menu&&<><button className="veil" aria-label="收起" onClick={()=>setMenu('')}/><div className="models">{['K3 进阶','K3 标准','K3 极速'].map(v=><button key={v} onClick={()=>{setModel(v);setMenu('');notify('当前为本地演示，未连接真实模型。')}}>{v}{v===model&&<Check/>}</button>)}</div></>}
 </div>
}
function Chip({open,index}){
 return <button className="attachment" data-drop={index} onClick={()=>open(index)}>{index==='source'?<FileSpreadsheet/>:<FileText/>}{index==='source'?'访谈记录.xlsx':'周五评审稿.docx'}</button>
}
function Thread({open,go,step,other,paused,done,applied,learn,docLine,study,muted,seen,sub,toggle,notify,later,undo,posts,petAction,drop,mainTheme}){
 const swipe=useRef(null),[offset,drag]=useState(0)
 const claim=applied?docLine:oldLine
 const visible=step===3&&!seen&&!muted&&!done
 const pet=(size,label,busy=false)=><Companion label={label} onAction={petAction} onDrop={drop} busy={busy} size={size}/>
 const showCue=visible&&!paused
 function copy(){
  navigator.clipboard?.writeText(claim).then(()=>notify('已复制这条结论')).catch(()=>notify('浏览器限制了剪贴板访问。'))
 }
 return <div className="thread">
  {other?<AltThread {...{open,other,step,done,paused,sub,showCue,mainTheme,study}}/>
   :<>
   <div className="bubble-group">
    <div className="bubble">第一次剪视频，大家都卡在哪儿？帮我看看这 8 份访谈。</div>
    <Chip open={open} index="source"/>
   </div>
   <div className="response">
    <div className="brand"><img src={logo} alt=""/>Kimi</div>
    <button className="process" onClick={()=>open('source')}><CheckCheck/>看过 8 份访谈 <ChevronRight/></button>
    <h2>大家反复提到两件事</h2>
    <div className="labels"><span>遇到的问题</span><span>{applied?'提到的人数':'提及次数'}</span></div>
    <div className="figure" data-drop="source" onClick={()=>open('source')}>
     {(applied?[...study.totals].reverse():study.totals).map(t=><button key={t.q} className="dataRow"><span>{t.q}</span><progress aria-hidden="true" max={applied?8:10} value={applied?t.people:t.mentions}/><b>{applied?t.people+' 人':t.mentions+' 次'}</b></button>)}
    </div>
    <div className={'swipe '+(offset>28?'reveal':'')} onPointerDown={e=>{if(step===0&&!e.target.closest('button')){swipe.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}}
     onPointerMove={e=>{if(swipe.current!==null)drag(Math.max(0,Math.min(112,swipe.current-e.clientX)))}}
     onPointerUp={()=>{if(offset>45)go(1);drag(0);swipe.current=null}} onPointerCancel={()=>{drag(0);swipe.current=null}}
     onWheel={e=>{if(step===0&&Math.abs(e.deltaX)>25&&Math.abs(e.deltaY)<12)go(1)}}>
     <span className="swipeText">持续跟进</span>
     <div className="claim" style={{transform:'translateX(-'+offset+'px)'}} data-drop="report">
      <div><strong>改版建议</strong><span className={showCue?'under':applied?'applied':''}>{claim}</span></div>
     </div>
    </div>
    {step<=1?<div className="follow-row">
      <div className={'follow '+(step===1?'set':'')}>{pet(29,'设置持续跟进')}<button onClick={()=>go(1)}>持续跟进<ChevronRight/></button></div>
      <span className="followHint">评审前，我可以再帮你核对一遍。</span>
      <Icon label="复制建议" onClick={copy}><Copy/></Icon>
      <Icon label="查看评审稿" onClick={()=>open('report')}><FileText/></Icon>
     </div>:step===2&&!done?<div className="workline">
       {pet(36,'跟进记录',!paused)}
       <button className="worktext" onClick={()=>open('log')}><span aria-live="polite">{paused?'已暂停':statuses[sub]}</span><small>{paused?'随时可以继续':'正在核对 8 份访谈'}</small></button>
       <Icon label={paused?'继续跟进':'暂停跟进'} onClick={toggle}>{paused?<Play/>:<Pause/>}</Icon>
      </div>:showCue?<div className="returnCue">
       {pet(46,'查看对比')}
       <section><h3>{study.changed?'提到字幕的只有 2 个人。':'6 个人没找到字幕工具。'}</h3>
       <p>{study.changed?'他们一共提了 9 次。以为导出要付费的有 4 人，建议先改导出页。':'有 4 个人以为导出要付费。按人数算，还是先改字幕。'}</p>
       <div className="cueActions"><button className="primary" onClick={()=>go(4)}>查看对比<ArrowRight/></button><button className="text-btn" onClick={later}>稍后</button></div></section>
      </div>:step===6?<div className="complete">
       {pet(36,'打开评审稿')}
       <div><b>{applied?'评审稿已更新':'已保留原稿'}</b><small>{done?'已结束跟进':learn&&applied?'以后也按人数核对':applied?'第 3 页已改为按人数统计':'建议和统计方式不变'}</small></div>
       <button className="text-btn" onClick={applied?undo:()=>go(4)}>{applied?'撤销':'再看一次'}</button></div>
      :<button className="record" onClick={()=>step===3&&!done?go(4):open('log')}>
       {step===3&&(muted||seen||done)?<History/>:<Orb size={24}/>}
       {done?'已结束跟进':step>=4?'查看跟进记录':seen?'待审阅 · 查看对比':'跟进记录 · 已核对'}<ChevronRight/></button>}
    {step===6&&<div className="after"><Chip index="report" open={open}/><button className="text-btn" onClick={()=>open('log')}>跟进记录<ChevronRight/></button></div>}
   </div></>}
   {posts.map((p,i)=><div key={i} className="posts"><div className="bubble">{p.ask}</div><p>{p.reply}</p></div>)}
 </div>
}
function TaskColor({id,palette,paint}){
 const [shown,show]=useState(false)
 const panel=useRef(null)
 useEffect(()=>{
  function dismiss(e){if(!panel.current?.contains(e.target))show(false)}
  function key(e){if(e.key==='Escape')show(false)}
  document.addEventListener('pointerdown',dismiss)
  document.addEventListener('keydown',key)
  return ()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',key)}
 },[])
 const hue=palette[id]
 return <div className="color-group" ref={panel}>
  <button className="colorButton" aria-expanded={shown} onClick={()=>show(!shown)} title="更换任务颜色" aria-label="更换任务颜色"><Orb size={21}/><ChevronDown/></button>
  {shown&&<div className="palette"><h4>任务颜色</h4>
   <div>{colors.map((c,i)=><button key={c.name} style={theme(c)} aria-label={c.name} aria-pressed={i===hue} onClick={()=>{paint(id,i);show(false)}}><Orb size={30}/><span>{c.name}</span></button>)}</div>
   <p>选用已有颜色时，两个任务会交换颜色。</p></div>}
 </div>
}
function AltThread({open,other,step,done,paused,sub,showCue,mainTheme,study}){
 const task=tasks[other]
 return <>
  <div className="bubble">{task.prompt}</div>
  <div className="response">
   <div className="brand"><Orb size={26}/>{task.name}</div>
   <h2>{task.title}</h2>
   <ul className="agenda">{task.lines.map(line=><li key={line}>{line}</li>)}</ul>
   <button className="altOpen" onClick={()=>open(other===1?'report':'source')}>{task.action}<ChevronRight/></button>
  </div>
  {step>=2&&!done&&step<4&&(step===2||showCue)&&<button style={mainTheme} className="context" onClick={()=>open('main')}><Orb size={32}/><span><b>新手剪辑访谈</b>{step===2?(paused?'已暂停':statuses[sub]):study.changed?'按人数算，建议先改导出页':'按人数算，还是先改字幕'}</span><ChevronRight/></button>}
  {!(step>=2&&!done&&step<4&&(step===2||showCue))&&<button className="back-task" onClick={()=>open('main')}><ArrowLeft/>回到新手剪辑访谈</button>}
 </>
}

export function App(){
 const [desk,setDesk]=useState(()=>new URLSearchParams(location.search).has('desk')||location.hash==='#desk'||(document.body.hasAttribute('data-desk')&&location.hash!=='#guided'))
 const [work,setWork]=useState(initialDesk)
 function changeDesk(on){
   setPlay(false)
   setDesk(on)
   const url=new URL(location.href)
   url.searchParams.delete('desk')
   url.hash=on?'desk':'guided'
   try{history.replaceState(null,'',url)}catch{}
 }

 const [palette,setPalette]=useState([0,1,2,3])
 function paint(id,color){setPalette(p=>{let v=p.slice(),prior=v.indexOf(color);v[prior]=v[id];v[id]=color;return v})}
 const [step,setStep]=useState(0),[cfg,setCfg]=useState(preset),[editCfg,setEdit]=useState(preset)
 const [sub,setSub]=useState(0),[mode,setMode]=useState(''),[paused,pause]=useState(false),[done,finish]=useState(false),[seen,mark]=useState(false)
 const [other,setOther]=useState(0),[applied,apply]=useState(false),[docLine,setLine]=useState(newLine),[learn,setLearn]=useState(false),[posts,post]=useState([])
 const [hidden,hide]=useState(false),[playing,setPlay]=useState(false),[scn,setScn]=useState(0)
 const [toast,notice]=useState(''),[collapsed,collapse]=useState(window.innerWidth<960),[progress,tick]=useState(0)
 const [small,setSmall]=useState(window.innerWidth<960)
 const scroll=useRef(null),timer=useRef(0),cancel=useRef([]),active=useRef(null)
 const study=useMemo(()=>dataset(scn===1),[scn])
 const muted=cfg.level===0||(cfg.level===1&&!study.changed)
 const busy=step===2&&!paused&&!done&&!desk
 function notify(msg){clearTimeout(timer.current);notice(msg);timer.current=setTimeout(()=>notice(''),2800)}
 function enter(n,accepted=false,edited=newLine){
   n=Math.max(0,Math.min(n,6))
   if(n===5&&!study.changed)n=step===6?4:6
   cancel.current=[]
   if(n<=1)setEdit(cfg)
   if(n!==3||!busy||!other)setOther(0)
   if(n!==6)setLearn(false)
   if(n===6&&!accepted)setLearn(false)
   apply(n===6&&accepted);setLine(edited)
   finish(n===6&&cfg.until==='本次核对结束')
   setStep(n);setMode(({1:'setup',4:'compare',5:'approve'})[n]||'')
   mark(false);pause(false);notice('')
   if(n===2)setSub(0)
   if(n===0){post([]);setCfg(preset);setEdit(preset)}
   if(small)collapse(true)
 }
 function go(...args){setPlay(false);enter(...args)}
 function next(){
  if(done&&step<6||step===6){go(0);return}
  if(step===5){if(mode==='approve')document.querySelector('.panel footer .primary')?.click();else go(5);return}
  if(step===1)setCfg(editCfg)
  if(step===2&&paused){toggle();return}
  go(step+1,step===5)
 }
 function toggle(){setPlay(false);pause(!paused);setMode('');cancel.current=[];notify(paused?'已恢复跟进':'已暂停，随时可以继续。')}
 function stop(){setPlay(false);pause(false);finish(true);setMode('');setOther(0);cancel.current=[];notify('已结束跟进。访谈和评审稿都还在。')}
 function later(){setPlay(false);mark(true);notify('已放回原处，随时可以查看。')}
 function undo(){go(6,false);notify('修改已撤销，已恢复原稿。')}
 function open(v){
  setPlay(false)
  if(small)collapse(true)
  if(v.startsWith('task-')||v==='main'||v==='other'||v==='new'){
   if(step===1||step===4||step===5){if(step===1)setStep(0);else setStep(3)}
   setMode('');cancel.current=[];setOther(v.startsWith('task-')?Number(v.slice(5)):v==='other'?1:0)
   if(v==='new'){go(0);setTimeout(()=>document.querySelector('.composer textarea')?.focus(),50)}
   return
  }
  if(v==='setup'){go(1);return}
  if(v==='settings'&&done){go(1);return}
  if(v==='settings')setEdit(cfg)
  if(mode===v){close();return}
  cancel.current.push(mode)
  setMode(v)
 }
 function close(){
  setPlay(false)
  if(cancel.current.length){const prev=cancel.current.pop();setMode(prev);return}
  if(mode==='setup')go(0)
  else if(mode==='compare')go(3)
  else if(mode==='approve')go(4)
  else setMode('')
 }
 function save(){
  setCfg(editCfg)
  if(mode==='setup')go(2)
  else{cancel.current=[];setMode(({4:'compare',5:'approve'})[step]||'');notify('跟进设置已保存')}
 }
 function submit(ask){
  if(/暂停|继续跟进/.test(ask)&&step===2){if(paused===ask.includes('继续'))toggle();return}
  if(/跟进|复核|检查/.test(ask)&&step<2){go(1);return}
  if(/结束|停止/.test(ask)&&step>1){stop();return}
  if(/依据|差异|为什么|比较|对比/.test(ask)&&step>=3){go(4);return}
  const reply=/人数|多少|去重|次数|几个|几位/.test(ask)?
   '8 个人里，'+study.totals[0].people+' 个人没找到字幕工具，4 个人以为导出要收费。'
   :/目标|周一|标准|怎么定/.test(ask)?'你在改版讨论里说过，“'+goal+'”'
   :/建议|结论|优先/.test(ask)?(applied?docLine:oldLine)
   :'可以问我“有几个人？”或“上次怎么定的？”'
  post(p=>[...p,{ask,reply,other}]);setPlay(false)
 }
 function auto(){
   if(!playing&&(step===6||done||mode==='settings'))enter(0)
   else if(!playing){setMode(({1:'setup',4:'compare',5:'approve'})[step]||'');cancel.current=[];pause(false);mark(false);setOther(0)}
   setPlay(!playing)
 }
 function petAction(){
   if(other)open('main')
   else if(step<2)go(1)
   else if(step===3&&!done)go(4)
   else if(step===6)open('report')
   else open('log')
 }
 function drop(target){
   if(target==="desk"){changeDesk(true);return}
   if(target){open(target);notify(target==='source'?'已找到访谈原话':'已打开评审稿')}
   else{notify('试试把小球拖到项目中的访谈记录或周五评审稿。')}
 }
 const current=useRef({});current.current={enter,close,open,other,paused,busy,step,mode,auto,next,save,go}
 useEffect(()=>{
  const resize=()=>{setSmall(window.innerWidth<960);collapse(window.innerWidth<960)}
  function key(e){
    if(desk)return
    let c=current.current
    if(e.key==='Escape'){if(c.mode)c.close();else{hide(false);setPlay(false);if(window.innerWidth<960)collapse(true)}}
    if(e.target.matches('input,textarea,select'))return
    if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();c.open('search')}
    if(e.key==='ArrowRight'&&!c.mode)c.next()
    if(e.key==='ArrowLeft'&&!c.mode)c.go(c.step-1)
  }
  window.addEventListener('resize',resize);window.addEventListener('keydown',key)
  return ()=>{window.removeEventListener('resize',resize);window.removeEventListener('keydown',key)}
 },[desk])
 useEffect(()=>{
  if(!busy&&!playing){tick(0);return}
   const duration=[3700,5500,8000,7100,6400,5300,4500][step]
  const start=performance.now()-(step===2?sub*duration/3:0)
  const id=setInterval(()=>{
    let t=Math.min(1,(performance.now()-start)/duration)
    tick(t)
    if(step===2){setSub(Math.min(2,Math.floor(t*3)));if(playing&&t>.23&&t<1)setOther(1)}
    if(step===3&&playing&&other&&t>=.32)setOther(0)
    if(t>=1){
      clearInterval(id)
      if(step===6){setPlay(false);return}
      if(step===1)setCfg(editCfg)
      if(step===5&&playing){document.querySelector('.panel footer .primary')?.click();setPlay(false);return}
      if(step===2&&!playing){
       setStep(3);pause(false);mark(false)
      }else current.current.enter(step+1,step===5)
    }
  },80)
  return ()=>clearInterval(id)
  },[step,playing,busy])
 useEffect(()=>{
  if(!scroll.current)return
  const el=scroll.current
  requestAnimationFrame(()=>{el.scrollTo({top:other?0:el.scrollHeight,behavior:'instant'})})
 },[step,other,posts.length,!!mode,seen,done])
 const mainTheme=theme(colors[palette[0]])
 const openDrawer=!!mode&&small
 if(desk)return <Desk state={work} set={setWork} color={palette[0]} exit={()=>changeDesk(false)}/>

 return <main style={theme(colors[palette[+other]])} className={'demo '+(hidden?'hideGuide':'')} onPointerDownCapture={e=>{if(playing&&!e.target.closest('.autoplay'))setPlay(false)}}>
  <div className="workspace">
   {!collapsed&&small&&<button className="scrim" aria-label="折叠菜单" onClick={()=>collapse(true)}/>}
   {!collapsed&&<Side palette={palette} hide={()=>collapse(true)} {...{open,other,step,seen,paused,done}} sendNotice={notify}/>}
   <div className={'stage '+(mode?'split':'')}>
    <header>
     {collapsed&&<Icon label="展开侧栏" onClick={()=>collapse(false)}><PanelLeft/></Icon>}
     <button className="breadcrumb" onClick={()=>open('project')}>视频剪辑改版<ChevronRight/></button><button className="page-title" onClick={()=>open('project')}>{tasks[+other].name}</button>
     <TaskColor id={+other} palette={palette} paint={paint}/><span className="flex"/>
     <button data-drop="desk" className="d-enter" title="拖小球到另一个窗口" aria-label="跨窗口" onClick={()=>changeDesk(true)}><PanelsTopLeft/><span>跨窗口</span></button>
     {step>=2&&<button className="status" style={mainTheme} onClick={()=>open('log')}>{done?<Check/>:paused?<Pause/>:<span className="led"/>}{done?'已结束':paused?'已暂停':step===2?'核对中':'跟进记录'}</button>}
     <Icon label="周五评审稿" onClick={()=>open('report')}><PanelRight/></Icon>
     <Icon label="交互说明" onClick={()=>open('help')}><MoreHorizontal/></Icon>
    </header>
    <div className={"scroll screen-"+step} ref={scroll}>
     <Thread key={other} {...{open,go,step,other,paused,done,applied,learn,docLine,study,muted,seen,sub,toggle,notify,later,undo,petAction,drop,mainTheme}} posts={posts.filter(x=>x.other===other)}/>
    </div>
    <div className="compose-wrap"><Composer {...{open,submit,notify,other,step}}/></div>
   </div>
   {openDrawer&&<button aria-label="收起面板" className="scrim" onClick={close}/>}
   {mode&&<Panel palette={palette} key={mode} {...{mode,step,save,close,open,go,study,applied,done,stop,toggle,sub,learn,setLearn,undo,docLine,muted}} pause={paused} cfg={['settings','setup'].includes(mode)?editCfg:cfg} change={p=>{setPlay(false);setEdit(e=>({...e,...p}))}}/>}
   {toast&&<div className="toast" role="status">{toast}</div>}
  </div>
  <div className="barWrap">
   {!hidden&&<div className="progress" style={{width:((step+(playing||busy?progress:step===6?1:0))/7*100)+'%'}}/>}
   <Guide view={seen?"later":""} {...{step,go,next,playing,hidden,scn,muted,paused,done,other}} changed={study.changed} play={auto} hide={()=>hide(!hidden)} setScn={v=>{go(0);setScn(v);notify('已切换示例 · '+scenarios[v])}} help={()=>open('help')} reset={()=>go(0)}/>
  </div>
 </main>
}
