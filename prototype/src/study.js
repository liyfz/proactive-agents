// One fixture per participant. Verbatim samples are illustrative, not raw user data.
export const questions=['找不到字幕工具','以为导出要付费']
export const prompts=[
 '我在「文字」和「特效」之间来回找，还是没看见字幕在哪儿。',
 '我每加一段就得重新找一遍，字幕那个按钮藏得太深了。',
 '剪完点导出，先看见一个会员价。我还以为不付钱就存不了。',
 '我就想发给朋友，不用高清。没想到还能免费存。',
 '到了最后一步让我选套餐，我就把页面关了。',
 '要是早知道普通画质能免费导出，我就不用录屏了。',
 '封面能不能直接选视频中间那一帧？',
 '音乐盖住了人声，我花了点时间调音量。'
]
export function dataset(same){
 const counts=same?[3,2,1,1,1,1,0,0]:[5,4,0,0,0,0,0,0]
 const rows=prompts.map((quote,i)=>({name:'P0'+(i+1),quote:(same&&i>1&&i<6?'字幕按钮我也找了好久。':'')+quote,hits:[counts[i],+(i>=2&&i<6)]}))
 const totals=questions.map((q,j)=>({q,mentions:rows.reduce((sum,row)=>sum+row.hits[j],0),people:rows.filter(p=>p.hits[j]>0).length}))
 return {rows,totals,changed:totals[0].people<totals[1].people}
}
export const goal='同一个人提好几次，算一次就行。'
export const oldLine='把「字幕」放到工具栏第一屏。'
export const newLine='在导出页写清楚「普通画质可免费保存」。'
export const levels=['只记录','结论有变','每次检查']
export const guidance=[
 ['交给 Kimi','左滑改版建议，或点「持续跟进」。'],
 ['设置提醒','选好提醒方式，点「开始跟进」。'],
 ['Kimi 正在核对','可以先去看「周五评审」。'],
 ['一条新发现','点开小球，看看有多少人遇到了这个问题。'],
 ['回看访谈','按人数和按次数，结果有什么不同？'],
 ['修改建议','可以直接改文字，再决定要不要采用。'],
 ['回到评审稿','打开文档查看结果，或从头再试。']
]
export const scenarios=['建议有变','建议不变']
export const colors=[
 {name:'蓝色',ink:'#135db4',mid:'#186BDC',tint:'#eaf3ff',wash:'#f4f8ff',bar:'#72a8fb',hue:'none'},
 {name:'紫色',ink:'#7145b5',mid:'#7748C8',tint:'#f1ebff',wash:'#f9f6ff',bar:'#ac8beb',hue:'hue-rotate(48deg)'},
 {name:'青绿',ink:'#007666',mid:'#0C8377',tint:'#e1f6ef',wash:'#f3fbf8',bar:'#52b7a3',hue:'hue-rotate(-45deg) saturate(.86) brightness(.88)'},
 {name:'橙色',ink:'#a65015',mid:'#B25B13',tint:'#fff0e1',wash:'#fff8f0',bar:'#ed9a59',hue:'hue-rotate(178deg) saturate(1.32) brightness(1.15)'}
]
export function theme(c){
 return {'--ink':c.ink,'--accent':c.mid,'--tint':c.tint,'--wash':c.wash,'--bar':c.bar,'--shift':c.hue}
}
export const tasks=[
 {name:'新手剪辑访谈'},
 {name:'周五评审',prompt:'周五只有 15 分钟，怎么把改版方案讲清楚？',title:'先看用户怎么剪，再定改什么',lines:['5 分钟　一起看两段新手剪辑录像','10 分钟　对照访谈，讨论下周先改哪一步'],action:'打开评审稿'},
 {name:'字幕样式测试',prompt:'两版字幕怎么测，才能看出哪版更好读？',title:'同一段视频，换两版字幕',lines:['选一段同时有街景和人物的竖屏视频。','一版用白字加描边，一版用半透明底。','请每人看一次，记下他们漏读了哪句话。'],action:'回看访谈'},
 {name:'导出页文案',prompt:'导出的时候，怎么让大家知道不买会员也能保存？',title:'把价格写在画质旁边',lines:['普通画质　免费保存','超清画质　会员专享'],action:'回看访谈'}
]
