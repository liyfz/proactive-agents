from base64 import b64encode
from pathlib import Path
import html, shutil, zipfile
root = Path(__file__).resolve().parents[1]
qa = root / 'qa'
shots = qa / 'walkthrough'
shots.mkdir(exist_ok=True)
steps = [
 ('交给 Kimi','offline','01','跟进一条具体的建议','「把字幕放到工具栏第一屏」写进了周五的评审稿。选中这句话，点「持续跟进」，或向左滑动它。','按钮就放在建议下面。第一次使用也能找到，无需猜手势。'),
 ('设置提醒','settings','02','什么情况值得打断我？','选「结论有变」。Kimi 可以查阅这个项目的访谈和对话，先写一版建议。是否更新评审稿，留给你决定。','提醒时机和修改权限分开设置。只想留下记录，也可以关掉提醒。'),
 ('切换任务','purple','purple','照常准备周五的评审','开始跟进后，切到紫色的「周五评审」。在你安排这 15 分钟怎么用时，Kimi 回去查了每个人的访谈。','任务名、圆点和小球同色。访谈用蓝色，评审用紫色。即使不看颜色，也有任务名。'),
 ('收到新发现','cue','cue','消息跟着任务走','「按人数算，建议先改导出页。」蓝球带着访谈任务名出现在评审里。点开才回到原来的建议，也可以先把手头的事做完。','先说哪条建议会变，再让人决定要不要看。没有自动跳转或弹窗。'),
 ('回看访谈','compare','05','9 次，原来只有 2 个人','一位受访者提了 5 次字幕，另一位提了 4 次。反倒是 4 个不同的人以为导出要收费。点「看看原话」，可以逐人核对。','旧对话里的「同一个人提好几次，算一次就行」解释了为什么要按人数重算。这 8 个人不能代表所有用户。'),
 ('审阅改稿','approve','05','确认前，先看会改哪一句','Kimi 拟了一句「在导出页写清楚『普通画质可免费保存』」。可以直接编辑，也可以保留原稿。','只在改稿旁保留一个确认按钮。Figma 把对比和改稿合在同一屏，HTML 可继续编辑。'),
 ('采纳或撤销','auto','06','建议和图表一起更新','采用后，导出问题排到第一行，显示 4 人。字幕排到第二行，显示 2 人。点「撤销」，原建议和按次数排列的表格一起恢复。','完成提示指出评审稿已有变化，撤销就在旁边。访谈原话始终保留。')
]
figma='https://www.figma.com/design/4rUDssNu3bfej8fMVeZ8c5/KIMI?node-id=5-2260'
proto='https://www.figma.com/proto/4rUDssNu3bfej8fMVeZ8c5/KIMI?page-id=0%3A1&amp;node-id=5-2260&amp;starting-point-node-id=5%3A2260&amp;scaling=scale-down'
def embed(name):
    return 'data:image/png;base64,'+b64encode((qa/(name+'.png')).read_bytes()).decode()
buttons=''
sections=''
for i,(name,key,fkey,title,body,note) in enumerate(steps,1):
    num=str(i).zfill(2)
    shutil.copyfile(qa/(key+'.png'),shots/(num+'-'+key+'.png'))
    buttons+=f'<button aria-pressed="{"true" if i==1 else "false"}" data-step="{i-1}"><span>{num}</span>{name}</button>'
    sections+=f'''<article>
    <div class="screen"><button class="shot" aria-label="放大第 {i} 步截图">
    <img class="html" alt="HTML · {name}" src="{embed(key)}"><img class="figma" alt="Figma · {name}" src="{embed('figma-'+fkey)}"></button></div>
    <div class="caption"><h3>{num}　{title}</h3><p>{body}</p><p class="note">{note}</p></div>
    </article>'''
def extra(key,title):
    return '<details><summary>'+title+'</summary><button class="shot" aria-label="放大截图"><img alt="'+title+'" src="'+embed(key)+'"></button></details>'
doc='''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Kimi Work · 设计说明与体验走查</title><style>
*{box-sizing:border-box}
:root{font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:#181b21;font-size:16px;line-height:1.7;--blue:#165fbd;--light:#f0f6fe;--line:#e5e8ef;--muted:#585f6b}
body{margin:0;background:#fff}main{max-width:1112px;padding:0 36px;margin:auto}
header,.head,nav,.group,.colors{display:flex;align-items:center;gap:18px;flex-wrap:wrap}header,.head{justify-content:space-between}
header{padding:22px 0;border-bottom:1px solid var(--line);font-size:14px}header b{font-size:17px;letter-spacing:-.4px}
a{text-underline-offset:4px;color:var(--blue)}header a{text-decoration:none}header a:last-child{background:#1c1e21;color:#fff;padding:8px 17px;border-radius:10px}
h1,h2,h3,p{margin:0}h1{font-size:clamp(28px,3.7vw,40px);letter-spacing:-1px;line-height:1.38;margin:9px 0 15px}
h2{font-size:23px;line-height:1.4;letter-spacing:-.3px}h3{font-size:18px;line-height:1.45}p{color:#343a44}
.intro{padding:42px 0 36px}.intro p{max-width:800px;font-size:17px;line-height:1.85}.intro b{font-size:13px;letter-spacing:.8px;color:var(--blue)}
.head{margin-bottom:16px;gap:10px}.group{gap:3px;border-radius:10px;padding:4px;background:#f0f2f5}
button{cursor:pointer;border:0;background:none;color:inherit;font:inherit;line-height:1.4;border-radius:8px;font-size:14px}
button:hover{background:#f4f7fa}button:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid #2073d4;outline-offset:3px}
.group button{padding:6px 15px;color:var(--muted)}.group [aria-pressed=true]{color:#16191f;background:white;box-shadow:0 1px 4px #152b4a15}
.flow{display:grid;grid-template-columns:160px minmax(0,1fr);gap:24px}.list button{width:100%;display:flex;gap:15px;align-items:center;text-align:left;padding:13px 11px;margin-bottom:3px;font-size:15px;white-space:nowrap}
.list button span{font-size:12px;font-variant-numeric:tabular-nums;color:#686f7c}.list [aria-pressed=true]{background:var(--light);color:var(--blue);font-weight:600}.list [aria-pressed=true] span{color:inherit}.list small{color:var(--muted);padding:10px 11px;display:block;font-size:12px}
.screen{background:#f4f6fa;border-radius:15px;padding:12px;border:1px solid #e8ecf3}
.shot{display:block;width:100%;padding:0;cursor:zoom-in;overflow:hidden;border:1px solid #151d3210;box-shadow:0 2px 8px #00000008}img{width:100%;display:block}
.figma,body.f .html{display:none}body.f .figma{display:block}
.caption{margin:21px 0 0}.caption p{margin-top:7px;font-size:15px}.note{color:var(--muted);font-size:14px!important}
section,footer{padding:32px 0;margin-top:32px;border-top:1px solid var(--line)}.pair{display:grid;grid-template-columns:1fr 1fr;gap:45px;margin-top:20px}
.pair p{margin:9px 0 16px;font-size:15px}.colors{gap:14px;line-height:1.5;margin:18px 0 12px}.colors b{font-size:14px}.colors b:before{content:"";display:inline-block;width:9px;height:9px;background:currentColor;border-radius:50%;margin-right:7px}
details{border-bottom:1px solid var(--line);padding:10px 0}summary{cursor:pointer;color:var(--blue);font-size:14px}details button{margin:10px 0}
footer{margin:0;padding:22px 0 40px;color:var(--muted);font-size:13px}footer p{margin:7px 0}
dialog{border:0;border-radius:12px;padding:0;width:min(98vw,1500px);background:transparent;overflow:auto}dialog::backdrop{background:#0d121fca}dialog img{cursor:zoom-out;margin:auto;width:min(100%,149vh);border-radius:10px}
@media(max-width:800px){main{padding:0 18px}.intro{padding:28px 0}.intro p{font-size:16px}.flow,.pair{grid-template-columns:minmax(0,1fr);gap:14px}.list{display:flex;overflow:auto;gap:6px}.list button{padding:10px;width:auto;gap:6px;font-size:14px}.list small{display:none}.group button{padding:6px 10px}.head h2{font-size:20px}.screen{padding:5px}header{gap:9px;justify-content:space-between}nav{gap:14px}.caption{margin-top:14px}.caption h3{font-size:17px}dialog img{width:1000px}}
@media print{main{padding:0}header nav,.list,.group,dialog{display:none}.flow,.pair{display:block}article,article[hidden]{display:block!important;break-inside:avoid;break-after:page}.intro{padding:20px 0}.screen{padding:0}article img{max-height:55vh;object-fit:contain}section{break-inside:avoid}}
</style></head><body><main>
<header><b>Kimi Work　<span style="color:#747b88;font-size:14px;font-weight:400">概念设计</span></b><nav><a href="FIGMALINK">设计稿 ↗</a><a href="PROTOLINK">Figma 演示 ↗</a><a href="Kimi-Work.html">分步演示</a><a href="Kimi-跨窗口.html">试试跨窗口 →</a></nav></header>
<div class="intro"><b>PERSONAL AGENT　/　持续跟进</b><h1>提了 9 次，就该先改吗？</h1><p>周五要定下剪辑工具的改版方向。8 份访谈里，找不到字幕的问题被提了 9 次，团队打算先改字幕。准备评审时，Kimi 记起你说过「同一个人提好几次，算一次就行」。按这个办法再看，排在前面的问题变了。</p></div>
<div class="head"><h2>从一条建议到一次改稿</h2><div class="group"><button aria-pressed="true">HTML</button><button aria-pressed="false">Figma</button></div></div>
<div class="flow"><div class="list">BUTTONS<small>点步骤切换画面<br>点截图放大</small></div><div aria-live="polite">SCREENS</div></div>
<section id="desk"><div class="head"><h2>把任务带到另一个窗口</h2><nav><a href="DESKFIGMA">Figma 交互示意 ↗</a><a href="Kimi-跨窗口.html">打开双窗工作台 →</a></nav></div>
<p>8 份访谈按人数重算后，团队准备先改导出页。接着，内测群又来了几条留言。你只需把访谈小球拖过去，Kimi 就会带着原来的问题和统计方法再看一遍。</p>
<div class="pair"><div><h3>拖到哪儿，就只读哪一页</h3><p>右侧是内测反馈，左侧是访谈任务。拖动时，发光边框标出将要读取的页面。松手后，Kimi 只读一次。也可以先点右上角的箭头，把资料单独开成一个窗口。</p>DESKDROP</div>
<div><h3>4 条留言里，有 3 个新用户</h3><p>小满提了两次字幕，只算 1 人。加上原访谈里的 2 人，共有 5 人没找到字幕工具。Kimi 因此建议先改字幕。可以点「查看依据」逐条核对。</p>DESKRESULT</div></div>
<div class="pair"><div><h3>换一个窗口，能做的事也变了</h3><p>拖到「导出设置」，Kimi 会对照免费画质和访谈里的误会，拟出「720p 可免费保存」。把 720p 切成会员再试一次，看看建议是否仍然成立。</p>DESKPRICE</div>
<div><h3>由你决定跟进多久</h3><p>打开「跟进变化」，下一条反馈就能触发重算。点来源旁的 × 停止跟进，并从统计中移除该页。你确认写进评审稿的内容会保留，仍可单独撤销。</p>DESKLIVE</div></div>
<p class="note" style="margin-top:20px">HTML 可以先读任意一页，或合并两页再判断。可自行编辑反馈、导入文本、调整归类。Figma 用两条预设分支说明吸附、核对和确认的过程。两种演示分别保留自己的示例进度。</p></section>
<section style="margin-top:0"><h2>怎样判断该不该开口</h2>
<div class="pair"><div><h3>建议变了，回到原句</h3><p>按次数，字幕 9 次，导出 4 次。按人数，字幕 2 人，导出 4 人。这个项目之前约好按人数看，所以 Kimi 把分歧带回那条改版建议旁边，附上访谈和当时的讨论。</p>EXTRAA</div>
<div><h3>建议没变，留条记录</h3><p>在 HTML 底栏切到「建议不变」。另一组示例里，6 个人没找到字幕，4 个人误以为导出要付费。两种统计都指向字幕。用默认设置，Kimi 只更新跟进记录。</p>EXTRAB</div></div></section>
<section style="margin-top:0"><h2>这次走查改了什么</h2>
<div class="colors"><b style="color:#135db4">新手剪辑访谈</b><b style="color:#7145b5">周五评审</b><b style="color:#007666">字幕样式测试</b><b style="color:#a65015">导出页文案</b></div>
<div class="pair"><div><h3>切换任务后，分得清是谁在说话</h3><p>侧栏、标题旁的小球、返回消息沿用同一任务色。颜色只表示任务归属。暂停、核对和需要审阅各有文字。点 HTML 标题旁的小球可换色，选已有颜色时两个任务交换颜色。</p>EXTRAC</div>
<div><h3>把术语换成用户会说的话</h3><p>用「以为导出要付费」写清具体误会。用「同一个人提好几次，算一次就行」保留决定当时的说法。提醒里只说会改变什么，想知道为什么，再点「查看对比」。</p>EXTRAD</div></div></section>
<footer><p><strong>检查范围</strong>　分步演示在本地 Chrome 通过 17 个场景检查。双窗另测了鼠标、触控、弹出窗口、反馈改动和改稿撤销。Figma 核对了 31 个画面和 145 条连接，未在浏览器中逐条播放。Figma 使用预设画面，切换任务会重新计时。</p>
<p><strong>使用边界</strong>　项目、访谈原话和时间均为模拟。新材料只来自原型页面和你主动导入的文字。原型在本地按关键词分类和去重，未接入模型，也不读取其他应用。小字号、读屏顺序及颜色辨识仍需实际用户测试。建议下一轮观察首次使用者能否说出谁在提醒、为什么现在提醒，以及确认会改动哪份文件。</p>
<p><strong>视觉参考</strong>　<a href="https://www.kimi.com/academy/kimi-work-getting-started">Kimi Work 官方入门指南</a>　<a href="https://www.kimi.com/resources/what-is-a-desktop-pet">Kimi 桌宠介绍</a>　此处的持续跟进交互为独立设计提案。</p></footer></main>
<dialog aria-label="截图预览，点击图片或按 Esc 关闭"><img alt=""></dialog>
<script>
const steps=[...document.querySelectorAll('[data-step]')], panels=[...document.querySelectorAll('article')], modes=[...document.querySelectorAll('.group button')], zoom=document.querySelector('dialog')
function activate(i){
 steps.forEach((b,j)=>{b.setAttribute('aria-pressed',i===j);panels[j].hidden=i!==j})
}
steps.forEach((b,i)=>b.onclick=()=>{activate(i);if(window.innerWidth<801)b.scrollIntoView({block:'nearest',inline:'center'})})
modes.forEach((b,i)=>b.onclick=()=>{document.body.classList.toggle('f',!!i);modes.forEach((item,j)=>item.setAttribute('aria-pressed',i===j))})
document.querySelectorAll('.shot').forEach(b=>b.onclick=()=>{const img=[...b.children].find(node=>node.clientWidth);zoom.firstElementChild.src=img.src;zoom.firstElementChild.alt=img.alt;zoom.showModal()});zoom.onclick=()=>zoom.close()
activate(0)
</script></body></html>'''
doc=doc.replace('FIGMALINK',figma).replace('PROTOLINK',proto).replace('BUTTONS',buttons).replace('SCREENS',sections)
doc=doc.replace('EXTRAA',extra('source','查看访谈摘录')).replace('EXTRAB',extra('flow','查看保留原稿后的状态')).replace('EXTRAC',extra('theme','查看换色操作')).replace('EXTRAD',extra('return','查看回到原句的提示'))
doc=doc.replace('DESKFIGMA',proto.replace('5-2260','23-3444').replace('5%3A2260','23%3A3444'))
for part,key,title in [('DESKDROP','desk-drag','查看放下前的范围提示'),('DESKRESULT','desk-feedback','查看合并后的建议'),('DESKPRICE','desk-settings','查看两份材料一起核对'),('DESKLIVE','desk-live','查看改写反馈后的结果')]:
    doc=doc.replace(part,extra(key,title))
name="设计说明与走查.html"
(root.parent / name).write_text(doc)
(root/'offline/review.html').write_text(doc.replace('href="Kimi-Work.html"','href="index.html"').replace('href="Kimi-跨窗口.html"','href="index.html?desk"'))
with zipfile.ZipFile(root.parent/'Kimi-Work-原型与说明.zip','w',zipfile.ZIP_DEFLATED) as z:
    for file in ['Kimi-跨窗口.html','Kimi-Work.html',name]:z.write(root.parent/file,file)
