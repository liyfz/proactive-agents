import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const { outputFiles } = await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  format: 'iife',
  target: ['chrome100', 'safari15'],
  loader: { '.webp': 'dataurl' },
  outdir: 'offline',
  write: false,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});

const get = (suffix) => outputFiles.find((o) => o.path.endsWith(suffix)).text;
const data = (await readFile('index.html', 'utf8'))
  .replace('</head>', () => `<style>${get('.css')}</style></head>`)
  .replace(
    '<div id="root"></div>',
    '<div id="root"><p style="margin:32px;font-family:sans-serif">Kimi Work · Personal Agent 交互原型<br>若此处持续显示，请使用 Chrome 或 Safari 打开本 HTML 文件。</p></div>',
  )
  .replace(
    /<script type="module".*?<\/script>/,
    () => `<script>${get('.js').replace(/<\/script/gi, '<\\/script')}</script>`,
  );

if (/<script[^>]+src=|<link.*stylesheet|\/assets\//.test(data)) {
  throw Error('External reference detected in standalone export');
}

await mkdir('offline', { recursive: true });
await writeFile('offline/index.html', data);
await writeFile('../Kimi-Work-Personal-Agent.html', data);
console.log('Standalone unified prototype ready:', data.length, 'bytes');

// Also build self-contained interactive Showcase HTML (for GitHub Pages /showcase.html)
const showcaseBuild = await build({
  entryPoints: ['src/showcase-main.jsx'],
  bundle: true,
  format: 'iife',
  target: ['chrome100', 'safari15'],
  loader: { '.webp': 'dataurl' },
  outdir: 'offline-showcase',
  write: false,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const getSc = (suffix) => showcaseBuild.outputFiles.find((o) => o.path.endsWith(suffix)).text;
const showcaseHtml = (await readFile('showcase.html', 'utf8'))
  .replace('</head>', () => `<style>${getSc('.css')}</style></head>`)
  .replace(
    /<script type="module".*?<\/script>/,
    () => `<script>${getSc('.js').replace(/<\/script/gi, '<\\/script')}</script>`,
  );

if (/<script[^>]+src=|\/assets\//.test(showcaseHtml)) {
  throw Error('External script/asset reference detected in showcase export');
}
await writeFile('offline/showcase.html', showcaseHtml);
console.log('Standalone interactive showcase ready:', showcaseHtml.length, 'bytes');
