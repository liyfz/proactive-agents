import {dataset} from './study.js'

export const labels={feedback:'内测反馈',settings:'导出设置'}
export const examples={
 feedback:[
  {name:'小满',text:'我在「文字」里翻了半天，也没找到自动字幕。'},
  {name:'阿杰',text:'想给视频加字幕，按钮藏在哪儿了？'},
  {name:'可可',text:'刚剪好一段，找不到加字幕的地方。'},
  {name:'小满',text:'字幕能不能直接放在工具栏？每次都要重新找。'}
 ],
 settings:[true,false,false]
}
export const qualities=['720p','1080p','4K']
export function parseNotes(raw){
 return raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map((line,i)=>{
  const match=line.match(/^([^:：\t]{1,36})[：:\t]\s*(.+)$/)
  return {name:match?match[1].trim():'匿名 '+(i+1),text:match?match[2].trim():line}
 })
}
export function asNotes(rows){return rows.map(row=>row.name+'：'+row.text).join('\n')}
export const issueLabels=['找不到字幕工具','以为导出要付费']
export function identify(row){
 // The prototype recognises only two interview themes. The reader can correct a match.
 if(row.tag!=null)return row.tag
 const text=row.text
 const caption=/字幕|caption/i.test(text)&&/找|没看|藏|哪|入口|加不|位置|工具栏|怎么|按钮|不见|难用|放在|放到|看不到|看不见|不会|调不出/.test(text)&&!/好找|很方便|容易找|一眼就|很显眼|一下就|已经找到|不难找/.test(text)
 const payment=/导出|存不了|存下|保存|下载/.test(text)&&/钱|收费|付费|会员|买|价格|免费|套餐|充值|付款|付了|付不/.test(text)&&!/已免费|可以免费|成功|不用付|不用买|不需要付|不需要买|免费保存了|免费导出了|不收费|不用钱/.test(text)
 return (caption?1:0)+(payment?2:0)
}
export function calculate(sources,variant=false){
 const {rows}=dataset(variant)
 const data=rows.map(row=>({name:row.name,text:row.quote,tag:Number(!!row.hits[0])+2*Number(!!row.hits[1]),original:true}))
 const clean=name=>name.trim().normalize('NFKC').replace(/\s+/g,'').toLowerCase()
 const names=(records,bit)=>new Set(records.filter(r=>!bit||(identify(r)&bit)).map(r=>clean(r.name)))
 const notes=sources.feedback||[]
 const entries=[...data,...notes]
 const counts=[1,2].map(bit=>names(entries,bit).size)
 const previous=[1,2].map(bit=>names(data,bit).size)
 const delta=counts.map((n,i)=>n-previous[i])
 const total=names(entries,0).size
 const [a,b]=counts
 const free=sources.settings?.flatMap((f,i)=>f?[qualities[i]]:[])
 const price=free?.length?free.join('、')+' 可免费保存':free?'所有画质都需要会员':'普通画质可免费保存'
 const plan=a>b?'把「字幕」放到工具栏第一屏。':a===b?'邀请新用户分别试试添加字幕和导出，再决定先改哪一步。':free&&!free.length?'在剪辑前说明导出需要会员。':'在导出页写清楚「'+price+'」。'
 const priceNote=!free?'':free.length?'「'+price+'」可以直接写在导出按钮旁。':'现在没有免费选项。先核实会员限制，别承诺免费保存。'
 let why=''
 if(sources.feedback){
  const newCount=total-rows.length
  const authors=new Map()
  for(const note of notes)authors.set(clean(note.name),(authors.get(clean(note.name))||0)+1)
  const dup=notes.find(note=>authors.get(clean(note.name))>1)
  why=notes.length+' 条留言来自 '+authors.size+' 人。'
  if(dup&&dup.name.length<=6)why+=dup.name+'提了 '+authors.get(clean(dup.name))+' 次，只算 1 人。'
  if(!delta[0]&&!delta[1])why+='两项人数都没变。'
  else if(!newCount)why+='没有新受访者，但有人提到了另一个问题。'
  else if(!dup)why+=(delta[0]?'找不到字幕的多了 '+delta[0]+' 人。':'')+(delta[1]?'以为导出收费的多了 '+delta[1]+' 人。':'')
 }
 const draft='共看了 '+total+' 人的反馈。'+(a>=b?a+' 人找不到字幕工具，'+b+' 人以为导出要付费。':b+' 人以为导出要付费，'+a+' 人找不到字幕工具。')+'\n'+plan+(free&&a>=b?'\n'+price+'。':'')
 return {entries,counts,previous,total,delta,free,price,priceNote,plan,why,draft}
}
