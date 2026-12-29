import React, {useState,useRef} from 'react'
import {Columns2,ArrowUpRight,LockKeyhole,MessageSquareText,MonitorPlay,SquarePen,X,FileUp,ChevronDown,RotateCcw,Plus} from 'lucide-react'
import {asNotes,parseNotes,examples,qualities,labels,identify} from './context'
import {Orb} from './Orb'

export function Lights(){return <span className="dlights" aria-hidden><i/><i/><i/></span>}
export function Mask({title,children,close,footer}){
 const host=useRef()
 React.useEffect(()=>{
  const dialog=host.current
  dialog.showModal()
  return ()=>dialog.close()
 },[])
 return <dialog ref={host} className="dmodal" onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
   <div><div className="drow"><h3>{title}</h3><button className="icon" aria-label="关闭" onClick={close}><X/></button></div>
   {children}
   {footer&&<div className="dactions">{footer}</div>}</div>
 </dialog>
}
function EditFeedback({value,change,close}){
 const [raw,setRaw]=useState(asNotes(value)),[error,setError]=useState('')
 const file=useRef()
 async function load(e){
  const f=e.target.files?.[0]
  if(!f)return
  if(f.size>200000||!/(\.txt|\.md)$/i.test(f.name)){setError('请选小于 200 KB 的 TXT 或 Markdown 文件。');return}
  try{setRaw(await f.text());setError('')}catch{setError('没能读到文件。可以把文字粘贴到这里。')}
 }
 const rows=parseNotes(raw)
 function save(){
  change(rows.map((row,index)=>asNotes([row])===asNotes(value.slice(index,index+1))?value[index]:row))
  close()
 }
 return <Mask title="编辑内测反馈" close={close} footer={<><button className="dplain" onClick={()=>{setRaw(asNotes(examples.feedback));setError('')}}>恢复示例</button><span className="flex"/><button className="dgrey" onClick={close}>取消</button><button className="dprimary" disabled={!rows.length||rows.length>500} onClick={save}>保存反馈</button></>}>
  <p>每行一条，写成「姓名：反馈」。同名的人只算一次。没有姓名的行各算一人。</p>
  <textarea data-feedback-edit aria-label="内测反馈内容" rows={8} value={raw} onChange={e=>{setRaw(e.target.value);setError('')}} placeholder="小岚：导出视频要买会员吗？"/>
  <div className="drow"><button className="dplain" onClick={()=>file.current.click()}><FileUp/>从 TXT / MD 导入</button>
   <input hidden ref={file} type="file" accept=".txt,.md" onChange={load}/><span>{rows.length} / 500 条</span></div>
  {error&&<p role="alert">{error}</p>}
  <small>仅在本机处理。按「字幕」和「导出付费」的相关词归类，可在每条留言旁更正。</small>
 </Mask>
}
function Feedback({value,change,linked}){
 const [edit,setEdit]=useState(false)
 const authors=[...new Set(value.map(row=>row.name))]
 return <>
  <div className="d-dochead"><span className="d-mint"><MessageSquareText size={19}/></span>用户研究 <span>/</span> 剪辑工具</div>
  <div className="drow"><h2>内测反馈</h2><button className="dgrey" data-edit onClick={()=>setEdit(true)}><SquarePen/>编辑反馈</button></div>
  <p className="dmeta">{authors.length} 位用户　·　{value.length} 条留言</p>
  <div className="d-comments">{value.map((row,i)=>{
   const idx=authors.indexOf(row.name)
   return <div className="d-comment" key={i}>
    <span className={'d-avatar avatar'+idx%5}>{Array.from(row.name).pop()}</span>
    <div><div className="drow"><b>{row.name}</b>
    <label className={'d-bucket '+(linked?'matched':'')} title="手动指定这条反馈与哪个问题有关">
     <select aria-label={'留言 '+(i+1)+' 归类'} value={row.tag??-1} onChange={e=>change(value.map((r,j)=>i===j?{...r,tag:+e.target.value<0?null:+e.target.value}:r))}>
     <option value={-1}>自动识别</option><option value={1}>找不到字幕</option><option value={2}>导出付费</option><option value={3}>两个问题</option><option value={0}>其他</option></select>
     {row.tag!=null||linked?['其他','找不到字幕','导出付费','两个问题'][identify(row)]:'归类'}<ChevronDown size={12}/>
    </label></div>
    <p>{row.text}</p></div>
   </div>})}
  </div>
  {edit&&<EditFeedback value={value} change={change} close={()=>setEdit(false)}/>}
 </>
}
function ExportSettings({value,change}){
 return <>
  <div className="d-dochead"><span className="d-lilac"><MonitorPlay size={20}/></span>剪辑工具 <span>/</span> 产品配置</div>
  <div className="drow"><h2>导出设置</h2><button className="dgrey" onClick={()=>change(examples.settings)}><RotateCcw/>恢复默认</button></div>
  <p className="dmeta">设置每种画质是否需要会员</p>
  <div className="d-film">
   <svg viewBox="0 0 500 140" preserveAspectRatio="xMidYMid slice" aria-hidden><defs>
    <linearGradient id="sunset" x2="0" y2="1"><stop stopColor="#95bde0"/><stop offset=".75" stopColor="#ffe3cb"/></linearGradient>
    <linearGradient id="water" x2="0" y2="1"><stop stopColor="#ffd6b7"/><stop offset="1" stopColor="#397c91"/></linearGradient></defs>
    <path fill="url(#sunset)" d="M0 0H500V140H0Z"/><circle cx="348" cy="62" r="23" fill="#fff6d5"/>
    <path fill="#b1aeb2" d="M0 84L80 33 180 67 213 50 253 75 286 63 310 70 339 68 359 71 406 38 427 44 500 3V103H0Z"/>
    <path fill="#657f96" d="M0 3L65 51 92 38 151 69 189 65 215 77 287 88 350 92 396 71 445 77 500 41V110H0Z"/>
    <path fill="url(#water)" d="M0 88H500V140H0Z"/><path fill="#376578" d="M500 57L449 84 368 97 500 104ZM0 34L90 65 123 81 212 94 0 109Z"/>
    <path fill="#173d50" d="M0 59L93 95 207 114 264 140H0Z"/><path fill="#174352" d="M500 76L465 96 407 115 392 140H500Z"/>
    <path stroke="#fff5db" opacity=".7" d="M326 95h40m-28 8h16m-24 2h22m-6 5h22m-37 7h19m-43 8h45"/></svg>
   <span>山间日落.mp4</span><small>00:42</small>
  </div>
  {qualities.map((q,i)=><div className="d-quality" key={q}>
   <b>{q}</b><span>{['高清','全高清','超高清'][i]}</span>
   <div>{['免费','会员'].map((label,k)=><button key={label} aria-label={q+' '+label} aria-pressed={value[i]===!k} onClick={()=>change(value.map((v,j)=>i===j?!k:v))}>{label}</button>)}</div>
  </div>)}
 </>
}

export function Materials({source,setSource,values,change,read,connected,live,follow,stale,dropProps,hot,detached,toggleWindow,active,working,remove,landing}){
 const anchor=useRef(null)
 React.useLayoutEffect(()=>{
  const ball=anchor.current?.querySelector('.orb')
  if(!ball||!working||!landing.current)return
  const pt=landing.current
  landing.current=null
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||!ball.animate)return
  const box=ball.getBoundingClientRect()
  const dx=pt.x-box.x-box.width/2,dy=pt.y-box.y-box.height/2
  ball.animate([
    {transform:'translate('+dx+'px,'+dy+'px) scale(2.05)'},
    {transform:'translate('+dx*.57+'px,'+(dy*.68-26)+'px) scale(1.65)',offset:.46},
    {transform:'translate(0,0) scale(.86)',offset:.87},
    {transform:'scale(1)'}
  ],{duration:520,easing:'cubic-bezier(.28,.4,.26,1)'})
 },[working,landing])
 return <section {...dropProps} data-work-window className={'d-window d-browser '+(hot?'d-hot ':'')+(active?'d-active ':'')+(detached?'d-detached':'')}>
  <div className="d-tabs"><Lights/>
   {Object.keys(labels).map(name=><button key={name} data-source={name} aria-pressed={name===source} onClick={()=>setSource(name)}>
     {name==='feedback'?<MessageSquareText color="#087f72"/>:<MonitorPlay color="#8750bd"/>}{labels[name]}</button>)}
   <button className="icon" title={detached?'合并窗口':'在独立窗口打开'} aria-label={detached?'合并窗口':'在独立窗口打开'} data-popout onClick={toggleWindow}>{detached?<Columns2/>:<ArrowUpRight/>}</button>
  </div>
  <div className="d-document" key={source}>
    {source==='feedback'?<Feedback value={values.feedback} change={v=>change('feedback',v)} linked={!!connected}/>:<ExportSettings value={values.settings} change={v=>change('settings',v)}/>}
  </div>
  <div ref={anchor} className={'d-connect '+(connected?'d-linked':'')}>
   {working?<><Orb size={22}/>正在核对{labels[source]}…</>:connected?<><Orb size={22}/>
     <span>{stale?'内容有更新':live?'正在跟进':'已读取一次'}</span>
     {stale&&<button className="dplain" onClick={read}>重新读取</button>}
     <button role="switch" data-live aria-checked={live} onClick={follow}>跟进变化<span className="switch"/></button>
     <button className="icon" title="移除来源" aria-label="移除来源" onClick={remove}><X/></button></>
   :<><LockKeyhole size={14}/>未与 Kimi 共享<span className="flex"/><button className="dplain" onClick={read}><Plus/>交给 Kimi</button></>}
  </div>
  {active&&<div className="d-target"><span><Orb size={36}/>{hot?'松开，读取「'+labels[source]+'」':'把小球放到这里'}<small>仅这一个页面</small></span></div>}
 </section>
}
