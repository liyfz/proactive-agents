import React,{useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import ball from './assets/work-pet.webp'

export function Orb({size=43,className=''}) {
 return <span className={'orb '+className} style={{width:size,height:size,backgroundImage:'url('+ball+')'}} aria-hidden="true"/>
}

// Keep the idle icon in its text line. Only the dragged copy follows the pointer.
export function Companion({label,onAction,onDrop,busy,size=38}){
 const start=useRef(null),[pos,setPos]=useState(null)
 function hit(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]')}
 function clear(){document.querySelectorAll('.at-drop').forEach(el=>el.classList.remove('at-drop'))}
 function reset(){start.current=null;clear();document.body.classList.remove('dragging');setPos(null)}
 React.useEffect(()=>()=>{clear();document.body.classList.remove('dragging')},[])
 function finish(e){
  if(!start.current)return
  const moving=start.current.moved,where=hit(e)
  reset()
  if(!moving)onAction()
  else onDrop(where?.dataset.drop)
 }
 return <button aria-label={label} title={label+' · 拖到材料上查看原文'} className={'companion '+(pos?'flying ':'')+(busy?'busy':'')} style={{width:size,height:size}}
 onClick={e=>{e.stopPropagation();if(e.detail===0)onAction()}}
 onPointerDown={e=>{if(e.button!==0)return;e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);start.current={x:e.clientX,y:e.clientY,hue:getComputedStyle(e.currentTarget).getPropertyValue('--shift')}}}
 onPointerMove={e=>{const s=start.current;if(!s)return;if(!s.moved&&Math.hypot(e.clientX-s.x,e.clientY-s.y)<5)return
  s.moved=true; document.body.classList.add('dragging');setPos({left:e.clientX-size/2,top:e.clientY-size/2,'--shift':s.hue})
  clear();hit(e)?.classList.add('at-drop')
 }}
 onPointerUp={finish} onPointerCancel={reset}>
 <Orb size={size}/>
 {pos&&createPortal(<span className="in-hand" style={pos}><Orb size={size}/></span>,document.body)}
 </button>
}
