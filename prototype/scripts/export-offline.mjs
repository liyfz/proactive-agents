import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const {outputFiles}=await build({entryPoints:['src/main.jsx'],bundle:true,format:'iife',target:['chrome100','safari15'],loader:{'.webp':'dataurl'},outdir:'offline',write:false,minify:true,define:{'process.env.NODE_ENV':'"production"'}})
const get=suffix=>outputFiles.find(o=>o.path.endsWith(suffix)).text
const data=(await readFile('index.html','utf8'))
 .replace('</head>',()=>'<style>'+get('.css')+'</style></head>')
 .replace('<div id="root"></div>','<div id="root"><p style="margin:32px">Kimi Work · 交互原型<br>若此处持续显示，请用 Safari 或 Chrome 打开本 HTML 文件。</p></div>')
 .replace(/<script type="module".*?<\/script>/,()=>'<script>'+get('.js').replace(/<\/script/gi,'<\\/script')+'</script>')
if(/<script[^>]+src=|<link.*stylesheet|\/assets\//.test(data))throw Error('external reference in export')
await mkdir('offline',{recursive:true})
for(const path of ['offline/index.html','../Kimi-Work.html'])await writeFile(path,data)
await writeFile('../Kimi-跨窗口.html',data.replace('<body>','<body data-desk>').replace('持续跟进｜交互概念原型','跨窗口工作台'))
console.log('Standalone document ready',data.length)
