import React, {useState,useEffect,useRef} from 'react'
import {ArrowRight, ChevronRight, Check, X, ListChecks, FileText, ShieldCheck, BookOpen, Pause, Play, Undo2, CalendarDays, Info, History, UserRound, CircleCheck, Settings2, MessageCircleMore} from 'lucide-react'
import {goal,oldLine,newLine,levels,tasks,theme,colors} from './study'
import {Orb} from './Orb'

export function Delta({study}){
 return <div className="delta">
  <div className="dt-head"><span>遇到的问题</span><span>提了几次</span><span>多少人</span></div>
  {study.totals.map((t,i)=><div key={t.q}><span>{i?'以为要付费':'没找到字幕'}</span>
   <span>{t.mentions} 次</span><span className={i===+study.changed?'high':''}>{t.people} 人</span></div>)}
 </div>
}
export function Sources({study}){
 return <div className="sources">
  <p>每人摘录一句。次数按完整访谈统计。</p>
  {study.rows.map(({name,quote,hits})=><article key={name}>
    <div className="person"><UserRound size={14}/>{name}<span>{hits[0]?'字幕 '+hits[0]+' 次 ':''}{hits[1]?'导出 '+hits[1]+' 次':''}{!hits[0]&&!hits[1]?'其他反馈':''}</span></div>
    <p>“{quote}”</p></article>)}
 </div>
}
function TrackSettings({cfg,change}){
 const notices=['结果留在跟进记录里，不打扰你。','只有改版建议需要调整时，才来找你。','每次核对完，都告诉你结果。']
 return <>
  <div className="mutelabel">要跟进的建议</div>
  <div className="cited">{oldLine}</div>
  <p>我会翻一遍访谈和之前的讨论，看看这条建议还合不合适。</p>
  <label className="settings-row"><CalendarDays/>跟进到<select value={cfg.until} onChange={e=>change({until:e.target.value})}><option>周五评审前</option><option>本次核对结束</option><option>我手动结束</option></select></label>
  <h4>什么时候提醒我</h4>
  <div className="segments">{levels.map((v,i)=><button key={v} aria-pressed={cfg.level===i} onClick={()=>change({level:i})}>{v}</button>)}</div>
  <p className="hint">{notices[cfg.level]}</p>
  <h4>允许 Kimi 做什么</h4>
  <div className="settings-row"><BookOpen/>查看项目里的访谈和对话 <Check className="tail"/></div>
  <button className="settings-row" onClick={()=>change({draft:!cfg.draft})} role="switch" aria-checked={cfg.draft}><FileText/>先写一版修改建议 <span className="switch"/></button>
  <div className="safety"><ShieldCheck/>你确认后，才会更新评审稿。</div>
 </>
}
export function Panel({mode,step,cfg,change,save,close,open,go,study,applied,done,stop,toggle,pause,sub,learn,setLearn,undo,docLine,muted,palette}){
 const [expand,setExpand]=useState(false)
 const [edit,setEdit]=useState(docLine)
 const [search,setSearch]=useState('')
 const closeButton=useRef(null)
 useEffect(()=>{if(mode!=='search')closeButton.current.focus({preventScroll:true})},[])
 const titles={setup:'持续跟进',settings:'跟进设置',compare:'对照访谈',approve:'修改评审稿',source:'访谈原话',report:'周五评审稿',log:'跟进记录',help:'关于这段演示',search:'搜索任务',project:'视频剪辑改版',dashboard:'跟进看板',memory:'改版讨论',quiet:'核对结果'}
 const settings=['setup','settings'].includes(mode),changed=study.changed
 let body,foot
 if(settings){
  body=<TrackSettings cfg={cfg} change={change}/>
  foot=<><button className="soft" onClick={close}>取消</button><button className="primary" onClick={save}>{mode==='setup'?'开始跟进':'保存'}</button></>
 }else if(mode==='source'){
  body=<Sources study={study}/>
  foot=<button className="primary" onClick={close}>返回{step===4?'对比':'任务'}</button>
 }else if(mode==='memory'){
  body=<><div className="mutelabel"><History/>周一 · 视频剪辑改版</div><h3>怎么统计反馈</h3><div className="memory-msg"><p>「字幕」有人提了不止一次。报告里要把每次都算上吗？</p><div className="bubble">{goal} 我想知道到底有几个人遇到过。</div><p>明白。整理反馈时保留原话，决定先改什么时按人数看。</p></div></>
  foot=<button className="primary" onClick={close}>返回对比</button>
 }else if(mode==='compare'){
  body=<>
   <h3 className="lead">{changed?'4 个人以为导出要付费':'6 个人没找到字幕工具'}</h3>
   <p>{changed?'两个人反复找不到字幕工具，一个人提了 5 次，另一个人提了 4 次。':'按人数算，找不到字幕工具的还是更多。'}</p>
   <Delta study={study}/>
   <button className="rowlink" onClick={()=>open('source')}><FileText/>看看原话<ChevronRight className="tail"/></button>
   <button className="recall" onClick={()=>open('memory')}><span><MessageCircleMore/>你在「改版讨论」里说过<ChevronRight className="tail"/></span><q>{goal}</q></button>
   <button className="rowlink" onClick={()=>setExpand(!expand)} aria-expanded={expand}><ListChecks/>人数怎么算的？<ChevronRight className={'tail '+(expand?'turn':'')}/></button>
   {expand&&<p className="hint">同一个问题，每人只算一次。{changed?'P01、P02':'P01 到 P06'} 没找到字幕，P03 到 P06 以为导出要付费。这里只看这 8 个人的经历。</p>}
  </>
  foot=<><button className="soft" onClick={()=>go(6,false)}>保留原稿</button>{changed&&<button className="primary" onClick={()=>go(5)}>{cfg.draft?'预览修改':'拟一版修改'}<ArrowRight/></button>}</>
 }else if(mode==='approve'){
  body=<><div className="mutelabel"><FileText/>周五评审稿 · 第 3 页</div>
    <h3>让人一眼看出可以免费保存</h3>
    <div className="diff old"><small>原稿</small><s>{oldLine}</s></div>
    <div className="diff new"><small>修改后 · 可编辑</small><textarea rows="3" value={edit} onChange={e=>setEdit(e.target.value)} aria-label="编辑修改稿"/></div>
    <label className="learn"><input type="checkbox" checked={learn} onChange={()=>setLearn(!learn)}/>以后这个项目也按人数统计</label>
    <p className="hint">确认后，第 3 页会按人数展示。可撤销。</p></>
  foot=<><button className="soft" onClick={()=>go(6,false)}>保留原稿</button><button className="primary" disabled={!edit.trim()} onClick={()=>go(6,true,edit.trim())}><Check/>采用修改</button></>
 }else if(mode==='log'||mode==='dashboard'){
  body=step<2?<><h3>还没有在跟进的事</h3><p>试试让 Kimi 再看一遍新手剪辑访谈。</p><button className="primary" onClick={()=>go(1)}>持续跟进</button></>:<>
    <div className="mutelabel"><Orb size={23}/> 新手剪辑访谈 · {done?'已结束':pause?'已暂停':step===2?'核对中':'已核对'}</div>
    <h3>新手剪视频时，哪一步最难？</h3>
    <p>{levels[cfg.level]} · {cfg.until}{learn&&applied?' · 按人数统计':''}</p>
    <div className="timeline">
     <div><CircleCheck/>开始跟进评审稿</div>
     <div><CircleCheck/>回看「改版讨论」</div>
     {(step>2||sub>0)&&<div><CircleCheck/>核对 8 位受访者的原话</div>}
     {step>=3&&<div><CircleCheck/>{changed?'建议先改导出页':'仍建议先改字幕'}{muted?'，未提醒':''}</div>}
     {step===6&&<div><CircleCheck/>{applied?'已更新评审稿':'已保留原稿'}</div>}
    </div>
    {step>=3&&step!==6&&<button className="rowlink" onClick={()=>go(4)}>查看对比<ChevronRight className="tail"/></button>}
    {step===6&&<button className="rowlink" onClick={()=>open('report')}>查看评审稿<ChevronRight className="tail"/></button>}
    {!done&&<><button className="rowlink" onClick={()=>open('settings')}><Settings2/>跟进设置<ChevronRight className="tail"/></button>
    <button className="rowlink" onClick={toggle}>{pause?<Play/>:<Pause/>}{pause?'继续跟进':'暂停跟进'}</button></>}
   </>
  foot=step>1&&!done?<button className="soft" onClick={stop}>结束跟进</button>:<button className="soft" onClick={close}>关闭</button>
 }else if(mode==='report'){
  body=<><div className="mutelabel"><FileText/>第 3 页 · {applied?'已更新':'原稿'}</div><h3>第一次剪视频，大家卡在哪儿？</h3><p>这周访谈了 8 位第一次用这款应用剪视频的人。</p>
   {step>=4&&applied?<Delta study={study}/>:<p>「找不到字幕工具」被提到 9 次。<br/>「以为导出要付费」被提到 4 次。</p>}
   <h4>改版建议</h4><div className="cited">{applied?docLine:oldLine}</div>
   <button className="rowlink" onClick={()=>open('source')}>看看原话<ChevronRight className="tail"/></button></>
  foot=applied?<button className="soft" onClick={undo}><Undo2/>撤销修改</button>:<button className="primary" onClick={close}>返回</button>
 }else if(mode==='help'){
  body=<><div className="mutelabel">Kimi Work · 概念原型</div><h3>让 Kimi 多看一眼</h3>
    <p>一份访谈，一份周五要用的评审稿。大家反复提到的问题，遇到的人也最多吗？</p>
    <h4>怎么体验</h4>
    <p>左滑建议或点「持续跟进」。你来决定提醒时机，Kimi 核对访谈。也可以点下方的播放键，看完整演示。</p>
    <p>每个任务都有自己的颜色。点标题旁的小球可以换色。把对话里的小球拖到文件上，就能查看内容。</p>
    <p>点「查看对比」，从人数追溯到原话。可以修改后采用、保留原稿，或撤销。</p>
    <h4>如果建议没变呢？</h4><p>从步骤菜单选「建议不变」。保持「结论有变」的设置，再试一次。</p>
    <div className="safety"><Info/>访谈和时序为虚构示例，统计在本地完成。不会读取电脑文件或向外发送内容。</div></>
  foot=<button className="primary" onClick={close}>知道了</button>
 }else{
  const results=[...tasks.map((t,i)=>[t.name,'task-'+i]),['访谈记录','source'],['周五评审稿','report']].filter(([title])=>title.includes(search.trim()))
  body=<>{mode==='search'&&<input autoFocus value={search} onChange={e=>setSearch(e.target.value)} placeholder="搜索本项目" className="search"/>}
    {results.map(([title,to])=><button className="rowlink" key={to} onClick={()=>open(to)}>{to.startsWith('task-')?<span className="taskDot" style={theme(colors[palette[+to.slice(-1)]])}/>:<FileText/>}{title}<ChevronRight className="tail"/></button>)}
    {!results.length&&<p>没有匹配的内容。</p>}</>
 }
 return <aside key={mode} className="panel" style={theme(colors[palette[0]])} aria-label={titles[mode]}><div className="panel-head"><span>{titles[mode]}</span><button ref={closeButton} className="icon" onClick={close} aria-label="关闭面板"><X/></button></div><div className="panel-body">{body}</div>{foot&&<footer>{foot}</footer>}</aside>
}
