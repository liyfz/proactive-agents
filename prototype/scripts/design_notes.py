from __future__ import annotations

from base64 import b64encode
from pathlib import Path
import argparse
import json
import shutil
import zipfile

root = Path(__file__).resolve().parents[1]
repo = root.parent
v2 = root / 'qa' / 'v2'


def make_embedder(web_assets_dir: Path | None):
    def embed(name: str) -> str:
        p = v2 / f'{name}.png'
        if not p.exists():
            raise FileNotFoundError(f'Missing screenshot: {p}')
        if web_assets_dir is not None:
            web_assets_dir.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, web_assets_dir / f'{name}.png')
            return f'assets/{name}.png'
        return 'data:image/png;base64,' + b64encode(p.read_bytes()).decode()

    return embed


def render_html(embed, proto_href: str = 'Kimi-Work-Personal-Agent.html') -> str:
    # 6-frame concise annotated walkthrough matching the clean gallery style
    frames = [
        {
            'id': '01-daily',
            'step': '01 缝隙悬浮球',
            'caption': '小球自由飘在 Kimi 与右侧三扇独立外窗之间，零前置就能一把抓起拖去任意窗口。',
            'pins': [
                {'n': '1', 'x': '56%', 'y': '46%', 'text': '悬浮在窗缝中间：直接抓起拖去右窗'},
                {'n': '2', 'x': '16%', 'y': '28%', 'text': '极简侧栏顶部「今日留意」，不堆小图标'},
            ],
        },
        {
            'id': '03-drag-scope',
            'step': '02 拖球单窗授权',
            'caption': '拖向右侧时，Chrome、Docs、Finder 三扇窗各自进入可落点态，落到哪扇只授权那一扇。',
            'pins': [
                {'n': '1', 'x': '66%', 'y': '34%', 'text': '落点即权限：仅看这一页'},
                {'n': '2', 'x': '66%', 'y': '78%', 'text': '下方另两扇独立窗口保持完全隔离'},
            ],
        },
        {
            'id': '04-quiet-green',
            'step': '03 绿光静默关注',
            'caption': '常规公告到达：仅被授权的 Chrome 泛柔和翡翠绿，漫游小球滑上「实时资料备忘」零打扰归档。',
            'pins': [
                {'n': '1', 'x': '17%', 'y': '48%', 'text': '漫游小球滑向备忘，默默消化噪音'},
                {'n': '2', 'x': '66%', 'y': '56%', 'text': '翡翠绿始终代表「关注中 · 稳妥」'},
            ],
        },
        {
            'id': '05-urgent-red-peek',
            'step': '04 流光玻璃轻提醒',
            'caption': '动摇核心结论时，外窗与悬浮球呈暖琥珀流光玻璃（告别红灯焦虑），侧栏连线串起受波及文档与关联任务。',
            'pins': [
                {'n': '1', 'x': '17%', 'y': '55%', 'text': '暖金流光 + 垂直连线指向关联任务'},
                {'n': '2', 'x': '56%', 'y': '31%', 'text': '缝隙球自动滑到触发窗旁轻提醒'},
            ],
        },
        {
            'id': '13-attention-brief',
            'step': '05 今日留意与专注护盾',
            'caption': '点开「今日留意」：人话翻译 10 秒决策、开启「专注护盾」免打扰暂存，还能无外部推送主动口径自检。',
            'pins': [
                {'n': '1', 'x': '24%', 'y': '22%', 'text': '专注护盾：深专注期间暂存所有提醒'},
                {'n': '2', 'x': '24%', 'y': '44%', 'text': '把多源变化翻译成 1 句人话决策'},
            ],
        },
        {
            'id': '06-decision-graph',
            'step': '06 10 秒溯源改稿与批注',
            'caption': '变更决策链留在窗内：每张卡直给前后改动，点「溯源」同步点亮右侧原文，支持行内批注与一键齐步。',
            'pins': [
                {'n': '1', 'x': '23%', 'y': '26%', 'text': '一眼看懂前后改动，支持批注与溯源'},
                {'n': '2', 'x': '62%', 'y': '43%', 'text': '右侧对应原文实时高亮，10 秒可信核验'},
            ],
        },
    ]

    slides_html = ''
    tabs_html = ''
    for idx, fr in enumerate(frames):
        pins_html = ''.join(
            f'<div class="pin" style="left:{p["x"]};top:{p["y"]}"><i>{p["n"]}</i><span>{p["text"]}</span></div>'
            for p in fr['pins']
        )
        active = ' active' if idx == 0 else ''
        slides_html += (
            f'<div class="anim-slide{active}" data-slide="{idx}">'
            f'<img src="{embed(fr["id"])}" alt="{fr["step"]}：{fr["caption"]}" />'
            f'<div class="pin-layer">{pins_html}</div>'
            f'</div>'
        )
        tabs_html += (
            f'<button type="button" data-go="{idx}" aria-pressed="{"true" if idx == 0 else "false"}">'
            f'{fr["step"]}</button>'
        )

    captions_json = json.dumps([fr['caption'] for fr in frames], ensure_ascii=False)

    html = f'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Kimi Work Personal Agent · 设计方案说明</title>
<style>
  * {{ box-sizing: border-box; }}
  :root {{
    font-family: Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", "Microsoft YaHei", sans-serif;
    color: #1d1d1f;
    background: #ffffff;
    --stage: #ecebf0;
    --line: rgba(0, 0, 0, .085);
    --ink: #1d1d1f;
    --ink2: #52525b;
    --muted: #86868f;
    --accent: #186bdc;
    --green: #0d805b;
    --green-bg: #e7f7f0;
    --amber: #a85d12;
    --amber-bg: #fff6e8;
    line-height: 1.68;
    font-size: 15.5px;
  }}
  body {{ margin: 0; background: #fff; -webkit-font-smoothing: antialiased; }}
  a {{ color: var(--ink); text-decoration: none; }}
  img {{ display: block; width: 100%; height: auto; }}
  h1, h2, h3, h4, p {{ margin: 0; }}
  .wrap {{ max-width: 1120px; margin: 0 auto; padding: 0 clamp(20px, 4vw, 48px); }}

  /* Minimal Gallery Topbar (matching GitHub Showcase) */
  .topbar {{
    position: sticky; top: 0; z-index: 30;
    background: rgba(255,255,255,.92); backdrop-filter: blur(14px);
    border-bottom: 1px solid var(--line);
  }}
  .topbar-in {{
    max-width: 1120px; margin: 0 auto; padding: 14px clamp(20px, 4vw, 48px);
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
  }}
  .brand {{ font-weight: 640; font-size: 15px; display: flex; align-items: center; gap: 8px; letter-spacing: -.02em; }}
  .brand span {{ font-weight: 450; color: var(--muted); font-size: 13px; }}
  .topnav {{ display: flex; align-items: center; gap: 20px; font-size: 13.5px; }}
  .topnav a {{ color: var(--muted); font-weight: 500; }}
  .topnav a:hover {{ color: var(--ink); }}
  .cta {{
    display: inline-flex; align-items: center; gap: 6px;
    padding: 7px 15px; border-radius: 99px;
    background: #1d1d1f; color: #fff !important; font-weight: 560; font-size: 13px;
  }}
  .cta:hover {{ background: #333338; }}
  .cta-soft {{
    display: inline-flex; align-items: center; gap: 6px;
    padding: 7px 15px; border-radius: 99px;
    background: #f3f3f6; color: #2b2b30 !important; font-weight: 540; font-size: 13px;
  }}
  .cta-soft:hover {{ background: #e8e8ee; }}

  /* Hero: Instant How-To + Visual Storyboard Right on Screen 1 */
  .hero {{ padding: 48px 0 56px; border-bottom: 1px solid var(--line); }}
  .eyebrow {{ font-size: 11.5px; font-weight: 620; color: var(--muted); letter-spacing: .08em; text-transform: uppercase; }}
  .hero-top {{
    display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; flex-wrap: wrap;
    margin: 10px 0 12px;
  }}
  .hero h1 {{
    font-size: clamp(28px, 3.6vw, 40px); font-weight: 680; letter-spacing: -.03em; line-height: 1.15;
  }}
  .hero-actions {{ display: flex; gap: 10px; flex-wrap: wrap; }}
  .hero-lead {{ font-size: 16.5px; color: var(--ink2); max-width: 66ch; margin-bottom: 24px; }}

  /* Instant 3-Step "How To Use" Strip */
  .howto-3 {{
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 22px;
  }}
  .howto-step {{
    padding: 14px 16px; border-radius: 13px; background: #f7f7fa; border: 1px solid rgba(0,0,0,.05);
    display: flex; align-items: flex-start; gap: 11px;
  }}
  .howto-num {{
    width: 24px; height: 24px; border-radius: 50%; flex-shrink: 0;
    background: #1d1d1f; color: #fff; font-size: 12px; font-weight: 650;
    display: inline-grid; place-items: center; margin-top: 1px;
  }}
  .howto-step.s2 .howto-num {{ background: var(--green); }}
  .howto-step.s3 .howto-num {{ background: #d48224; }}
  .howto-step b {{ display: block; font-size: 14px; font-weight: 620; margin-bottom: 2px; }}
  .howto-step span {{ font-size: 12.5px; color: var(--ink2); line-height: 1.5; }}

  /* Gallery Stage Storyboard Player */
  .anim-player {{
    border-radius: 16px; background: var(--stage); border: 1px solid rgba(0,0,0,.06);
    overflow: hidden; box-shadow: 0 20px 50px -30px rgba(17, 24, 39, .2);
  }}
  .anim-head {{
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    padding: 11px 18px; background: rgba(255,255,255,.84); border-bottom: 1px solid var(--line);
  }}
  .anim-head-l {{ display: flex; align-items: center; gap: 9px; font-size: 13.5px; font-weight: 620; }}
  .anim-live-dot {{ width: 7px; height: 7px; border-radius: 50%; background: var(--green); }}
  .anim-ctrls {{ display: flex; align-items: center; gap: 7px; }}
  .anim-btn {{
    border: 1px solid rgba(0,0,0,.1); background: #fff; color: #34343c; border-radius: 99px;
    padding: 4px 12px; font: inherit; font-size: 12px; font-weight: 540; cursor: pointer;
  }}
  .anim-btn:hover {{ background: #f4f4f7; }}

  .anim-progress {{ height: 2.5px; background: rgba(0,0,0,.06); width: 100%; overflow: hidden; }}
  .anim-progress span {{ display: block; height: 100%; width: 0%; background: #1d1d1f; }}
  .anim-progress span.run {{ animation: barRun 4.2s linear forwards; }}
  @keyframes barRun {{ from {{ width: 0%; }} to {{ width: 100%; }} }}

  .anim-stage {{ position: relative; aspect-ratio: 16 / 10; background: var(--stage); overflow: hidden; }}
  .anim-slide {{ position: absolute; inset: 0; opacity: 0; pointer-events: none; transition: opacity .45s ease; }}
  .anim-slide.active {{ opacity: 1; pointer-events: auto; }}
  .anim-slide img {{ width: 100%; height: 100%; object-fit: cover; }}

  .pin-layer {{ position: absolute; inset: 0; pointer-events: none; transition: opacity .22s; }}
  .anim-player.hide-pins .pin-layer {{ opacity: 0; }}
  .pin {{
    position: absolute; transform: translate(-10px, -50%);
    display: inline-flex; align-items: center; gap: 7px;
    background: rgba(24, 24, 28, .9); color: #fff; backdrop-filter: blur(10px);
    padding: 5px 12px 5px 6px; border-radius: 99px; font-size: 12px; font-weight: 520;
    box-shadow: 0 8px 20px rgba(0, 0, 0, .24), 0 0 0 1px rgba(255,255,255,.18);
    white-space: nowrap; line-height: 1.35;
    transition: transform .35s cubic-bezier(.22,1,.36,1), opacity .35s ease;
  }}
  .anim-slide:not(.active) .pin {{ opacity: 0; transform: translate(-10px, calc(-50% + 6px)); }}
  .anim-slide.active .pin:nth-child(2) {{ transition-delay: .12s; }}
  .pin i {{
    font-style: normal; width: 19px; height: 19px; border-radius: 50%; flex-shrink: 0;
    background: #ffffff; color: #1d1d1f; font-size: 11px; font-weight: 700;
    display: inline-grid; place-items: center;
  }}

  .anim-foot {{ padding: 12px 18px 14px; background: rgba(255,255,255,.88); border-top: 1px solid var(--line); }}
  .anim-tabs {{ display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }}
  .anim-tabs button {{
    border: 0; background: rgba(0,0,0,.055); color: #52525b; padding: 5px 11px; border-radius: 99px;
    font: inherit; font-size: 12px; font-weight: 540; cursor: pointer;
  }}
  .anim-tabs button[aria-pressed="true"] {{ background: #1d1d1f; color: #fff; }}
  .anim-cap {{ font-size: 13.5px; color: var(--ink2); }}

  /* Sections */
  section {{ padding: 56px 0; border-bottom: 1px solid var(--line); }}
  section h2 {{ font-size: 24px; font-weight: 650; letter-spacing: -.025em; margin: 8px 0 10px; }}
  .sec-lead {{ font-size: 15px; color: var(--ink2); max-width: 64ch; margin-bottom: 24px; }}

  /* 4 Signal Cards */
  .sig-grid {{ display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 24px; }}
  .sig-card {{
    padding: 16px 18px; border-radius: 13px; border: 1px solid var(--line); background: #fafafc;
  }}
  .sig-badge {{
    display: inline-flex; align-items: center; font-size: 11px; font-weight: 620;
    padding: 2.5px 9px; border-radius: 99px; margin-bottom: 9px; background: #ececf0; color: #45454e;
  }}
  .sig-badge.green {{ background: var(--green-bg); color: var(--green); }}
  .sig-badge.amber {{ background: var(--amber-bg); color: var(--amber); }}
  .sig-card h3 {{ font-size: 14.5px; font-weight: 620; margin-bottom: 5px; }}
  .sig-card p {{ font-size: 13px; color: var(--ink2); line-height: 1.6; }}

  /* Slim 3-Item Boundary Strip (replaces heavy multi-column table) */
  .bound-strip {{
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px;
  }}
  .bound-item {{
    padding: 14px 16px; border-radius: 12px; background: #fff; border: 1px solid var(--line);
  }}
  .bound-item small {{ font-size: 11px; font-weight: 620; color: var(--muted); }}
  .bound-item b {{ display: block; font-size: 14px; margin: 3px 0; }}
  .bound-item p {{ font-size: 13px; color: var(--ink2); }}

  /* Shots */
  .shot-grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }}
  .shot-card {{
    border: 1px solid var(--line); border-radius: 14px; padding: 12px; background: #fafafc;
    display: flex; flex-direction: column; gap: 10px;
  }}
  .shot-btn {{
    display: block; width: 100%; border: 1px solid rgba(0, 0, 0, .06); padding: 0; background: none;
    cursor: zoom-in; border-radius: 9px; overflow: hidden;
  }}
  .shot-meta {{ padding: 0 4px; }}
  .shot-meta span {{ font-size: 11px; font-weight: 620; color: var(--muted); }}
  .shot-meta h4 {{ font-size: 15px; font-weight: 620; margin: 2px 0 4px; }}
  .shot-meta p {{ font-size: 13.5px; color: var(--ink2); line-height: 1.6; }}

  /* Scenario Switch */
  .tabs-bar {{
    display: inline-flex; background: #f0f0f4; padding: 3px; border-radius: 99px; gap: 3px; margin-bottom: 16px;
  }}
  .tabs-bar button {{
    border: 0; background: transparent; padding: 6px 15px; border-radius: 99px;
    font: inherit; font-size: 13px; font-weight: 540; color: #52525b; cursor: pointer;
  }}
  .tabs-bar button[aria-selected="true"] {{
    background: #fff; color: #1d1d1f; font-weight: 610; box-shadow: 0 1px 4px rgba(0,0,0,.09);
  }}
  .case-summary {{
    padding: 13px 16px; border-radius: 12px; background: #f7f7fa; border: 1px solid var(--line);
    margin-bottom: 18px; font-size: 13.5px; color: var(--ink2);
  }}

  /* Concise 2x2 Tradeoffs */
  .tradeoff-list {{ display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }}
  .tradeoff {{
    padding: 18px 20px; border-radius: 13px; border: 1px solid var(--line); background: #fff;
  }}
  .tradeoff h3 {{ font-size: 15px; font-weight: 620; margin-bottom: 5px; }}
  .tradeoff p {{ font-size: 13.5px; color: var(--ink2); line-height: 1.65; }}

  footer {{ padding: 28px 0 48px; color: var(--muted); font-size: 13px; }}
  .foot-row {{ display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }}

  dialog {{ border: 0; padding: 0; background: transparent; max-width: 96vw; max-height: 94vh; overflow: auto; }}
  dialog::backdrop {{ background: rgba(16, 16, 20, .82); backdrop-filter: blur(4px); }}
  dialog img {{ width: min(1320px, 94vw); border-radius: 10px; cursor: zoom-out; }}

  @media (max-width: 920px) {{
    .sig-grid, .howto-3, .bound-strip {{ grid-template-columns: 1fr 1fr; }}
  }}
  @media (max-width: 760px) {{
    .topnav a:not(.cta) {{ display: none; }}
    .sig-grid, .howto-3, .bound-strip, .shot-grid-2, .tradeoff-list {{ grid-template-columns: 1fr; }}
    .pin {{ font-size: 11px; max-width: 220px; white-space: normal; }}
  }}
  @media print {{
    .topbar, .anim-ctrls, .anim-progress, .anim-tabs, .hero-actions, footer .cta {{ display: none !important; }}
    .hero, section {{ padding: 24px 0; break-inside: avoid; }}
    .anim-player {{ box-shadow: none; }}
  }}
</style>
</head>
<body>
<header class="topbar">
  <div class="topbar-in">
    <div class="brand">Kimi Work <span>/ Personal Agent 设计说明</span></div>
    <nav class="topnav">
      <a href="#flow">3 步上手</a>
      <a href="#signals">核心设计</a>
      <a href="#cases">双场景</a>
      <a href="#tradeoffs">设计取舍</a>
      <a class="cta" href="Kimi-Work-Personal-Agent.html">打开交互原型 →</a>
    </nav>
  </div>
</header>

<div class="hero" id="flow">
  <div class="wrap">
    <div class="eyebrow">KIMI WORK · PERSONAL AGENT · 2026</div>
    <div class="hero-top">
      <h1>守卫人类注意力的 Personal Agent</h1>
      <div class="hero-actions">
        <a class="cta" href="Kimi-Work-Personal-Agent.html">打开可交互原型 →</a>
        <a class="cta-soft" href="Kimi-Work-Personal-Agent.html#research">科研案例直达</a>
      </div>
    </div>
    <p class="hero-lead">
      把窗口中间的小球拖进右侧任意应用：平时绿光静默守候、噪音自动进备忘；影响结论时以流光玻璃轻提醒，10 秒溯源拍板。
    </p>

    <!-- Instant 3-Step Visual How-To -->
    <div class="howto-3">
      <div class="howto-step s1">
        <span class="howto-num">1</span>
        <div>
          <b>把中间悬浮球拖去右窗</b>
          <span>右侧三扇独立应用窗落点即权限，放哪扇就只看哪扇。</span>
        </div>
      </div>
      <div class="howto-step s2">
        <span class="howto-num">2</span>
        <div>
          <b>绿光关注 · 噪音静默消化</b>
          <span>常规更新自动写进「实时资料备忘」，不打断手头工作。</span>
        </div>
      </div>
      <div class="howto-step s3">
        <span class="howto-num">3</span>
        <div>
          <b>流光玻璃 · 10 秒溯源拍板</b>
          <span>暖金流光轻提醒，点「溯源」高亮原文，一次对齐文档与关联任务。</span>
        </div>
      </div>
    </div>

    <!-- Interactive Auto-Looping Annotated Flow Player -->
    <div class="anim-player" data-anim-player>
      <div class="anim-head">
        <div class="anim-head-l">
          <span class="anim-live-dot"></span>
          <span>01 → 06 交互流程动态演示</span>
        </div>
        <div class="anim-ctrls">
          <button type="button" class="anim-btn" data-toggle-pins aria-pressed="true">隐藏注释</button>
          <button type="button" class="anim-btn" data-toggle-play aria-pressed="true">暂停轮播</button>
        </div>
      </div>
      <div class="anim-progress"><span class="run" data-anim-bar></span></div>
      <div class="anim-stage">
        {slides_html}
      </div>
      <div class="anim-foot">
        <div class="anim-tabs">{tabs_html}</div>
        <p class="anim-cap" data-anim-cap>{frames[0]['caption']}</p>
      </div>
    </div>
  </div>
</div>

<section id="signals">
  <div class="wrap">
    <div class="eyebrow">01 · SIGNALS &amp; BOUNDARIES</div>
    <h2>极简三态平静信号与权限边界</h2>
    <p class="sec-lead">去掉 4 色混战与刺眼报错红：只用中性灰、翡翠关注绿与暖琥珀流光玻璃，一眼读懂全局。</p>

    <div class="sig-grid">
      <div class="sig-card">
        <span class="sig-badge">中性灰 · 平静 / 已对齐</span>
        <h3>待机与完成后回归安静</h3>
        <p>未授权窗口和拍板对齐后的任务退回灰白，不让历史状态抢视线。</p>
      </div>
      <div class="sig-card">
        <span class="sig-badge green">翡翠绿 · 关注中</span>
        <h3>正在监测，目前稳妥</h3>
        <p>仅被拖入小球的窗口泛绿；常规公告/传闻默默归档进备忘。</p>
      </div>
      <div class="sig-card">
        <span class="sig-badge amber">流光玻璃 · 待拍板</span>
        <h3>从容轻提醒，零红灯焦虑</h3>
        <p>触发变化的外窗呈暖金流光边，侧栏连线串起正式稿与关联任务。</p>
      </div>
      <div class="sig-card">
        <span class="sig-badge">专注护盾 · 深专注暂存</span>
        <h3>懂得保持安静</h3>
        <p>开启护盾后关键变化也暂存进「今日留意」，退出专注统一拍板。</p>
      </div>
    </div>

    <div class="bound-strip">
      <div class="bound-item">
        <small>读取权限 · 由你拖球决定</small>
        <b>右侧三窗各自独立隔离</b>
        <p>只读拖入小球的当前页面或文件夹，随时点 × 停止。</p>
      </div>
      <div class="bound-item">
        <small>自动整理 · 实时资料备忘</small>
        <b>常规更新自动归档计数</b>
        <p>过滤传闻与复测噪音，侧栏漫游小球闪绿入备忘。</p>
      </div>
      <div class="bound-item">
        <small>正式写入 · 改前必问</small>
        <b>正式稿与关联任务可控决策</b>
        <p>点侧栏正式稿可独立预览；拍板确认后随时一键撤销。</p>
      </div>
    </div>
  </div>
</section>

<section id="cases">
  <div class="wrap">
    <div class="eyebrow">02 · DUAL SCENARIOS</div>
    <h2>投研与科研双场景验证</h2>
    <p class="sec-lead">同一套三窗拖球、流光提醒、跨窗溯源与关联任务同步机制，无缝覆盖两类真实长程工作。</p>

    <div class="tabs-bar" role="tablist">
      <button type="button" role="tab" aria-selected="true" data-scn-tab="investing">投资研究：星澜智造研报</button>
      <button type="button" role="tab" aria-selected="false" data-scn-tab="research">科研探索：固态电池论文</button>
    </div>

    <div data-scn-pane="investing">
      <div class="case-summary">
        <b>投资研究：</b>右侧独立展示 Chrome 公告、Docs 调研与 Finder 资料夹。人事公告与传闻绿光归档；二期延至 Q4 时触发流光玻璃轻提醒，10 秒溯源并同步「同业估值对标」。
      </div>
      <div class="shot-grid-2">
        <div class="shot-card">
          <button class="shot-btn" aria-label="放大今日留意与专注护盾"><img src="{embed('13-attention-brief')}" alt="今日留意与专注护盾：人话决策、专注免打扰开关与主动口径自检" /></button>
          <div class="shot-meta">
            <span>今日留意 · 注意力分诊</span>
            <h4>翻译成人话决策 + 专注护盾 + 主动自检</h4>
            <p>支持无外部推送的会前口径自检，彻底区别于机械 Webhook。</p>
          </div>
        </div>
        <div class="shot-card">
          <button class="shot-btn" aria-label="放大变更决策链与溯源"><img src="{embed('06-decision-graph')}" alt="变更决策链与跨窗原文溯源高亮" /></button>
          <div class="shot-meta">
            <span>变更决策链 · 10 秒 Verify</span>
            <h4>直给前后改动、行内批注与跨窗溯源高亮</h4>
            <p>点「溯源」同步点亮右侧 Chrome 对应公告，支持逐项批注与改稿。</p>
          </div>
        </div>
      </div>
    </div>

    <div data-scn-pane="research" hidden>
      <div class="case-summary">
        <b>科研探索：</b>右侧独立展示 Finder 测试数据（.csv）、Chrome arXiv 与 Obsidian 组会笔记。同批复测静默归档；凑齐 3 批独立电芯 60°C 衰减时，同步联动正文两节与 Fig. S2。
      </div>
      <div class="shot-grid-2">
        <div class="shot-card">
          <button class="shot-btn" aria-label="放大科研三窗首屏"><img src="{embed('07-research-start')}" alt="科研探索三窗桌面与缝隙悬浮球" /></button>
          <div class="shot-meta">
            <span>三扇独立科研外窗</span>
            <h4>本地 .csv 文件夹、arXiv 与 Obsidian 同屏隔离</h4>
            <p>把中间悬浮球拖进哪一扇窗，就只监测那一处数据变化。</p>
          </div>
        </div>
        <div class="shot-card">
          <button class="shot-btn" aria-label="放大科研变更决策链"><img src="{embed('08-research-decision')}" alt="科研变更决策链与补充材料联动" /></button>
          <div class="shot-meta">
            <span>满 3 批独立电芯衰减</span>
            <h4>正文两节与 Fig. S2 图表一次溯源齐步</h4>
            <p>关联任务卡片明确展示自动传递的高温数据背景，免去重复交代。</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="tradeoffs">
  <div class="wrap">
    <div class="eyebrow">03 · DESIGN TRADE-OFFS</div>
    <h2>四个关键设计取舍</h2>
    <div class="tradeoff-list">
      <div class="tradeoff">
        <h3>为什么不是定时任务 / Webhook？</h3>
        <p>定时推送只会消耗注意力；Personal Agent 靠个人习惯挡掉 80% 噪音，支持无外部事件的 DDL 口径自检，还能跨任务自动传递背景。</p>
      </div>
      <div class="tradeoff">
        <h3>为什么用流光琥珀玻璃替代报错红？</h3>
        <p>红色自带系统故障焦虑；慢速流动的暖金磨砂玻璃（Calm AI 质感）既一眼可见，又让拍板过程从容克制。</p>
      </div>
      <div class="tradeoff">
        <h3>为什么让主小球飘在窗口缝隙之间？</h3>
        <p>把球从聊天框解放到双窗缝隙，零前置就能一把抓起拖去右侧三扇独立应用，顺手删掉聊天区多余 Dock，界面更清爽。</p>
      </div>
      <div class="tradeoff">
        <h3>为什么做跨窗原文溯源与专注护盾？</h3>
        <p>溯源高亮防止 AI 摘要引发“盲目点同意”；专注护盾让深专注期间零弹窗打扰，退出后再 10 秒统一收口。</p>
      </div>
    </div>
  </div>
</section>

<footer>
  <div class="wrap">
    <div class="foot-row">
      <span>Kimi Work Personal Agent · 交互原型与极简设计说明（案例数据均为虚构示例）</span>
      <a class="cta" href="Kimi-Work-Personal-Agent.html">打开交互原型 →</a>
    </div>
  </div>
</footer>

<dialog aria-label="大图预览"><img alt="" /></dialog>
<script>
  const player = document.querySelector('[data-anim-player]');
  const slides = [...document.querySelectorAll('[data-slide]')];
  const goBtns = [...document.querySelectorAll('[data-go]')];
  const capEl = document.querySelector('[data-anim-cap]');
  const barEl = document.querySelector('[data-anim-bar]');
  const playBtn = document.querySelector('[data-toggle-play]');
  const pinsBtn = document.querySelector('[data-toggle-pins]');
  const captions = {captions_json};
  let cur = 0, playing = true, timer = 0;

  function restartBar() {{
    barEl.classList.remove('run');
    void barEl.offsetWidth;
    if (playing) barEl.classList.add('run');
  }}
  function showSlide(i) {{
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, idx) => s.classList.toggle('active', idx === cur));
    goBtns.forEach((b, idx) => b.setAttribute('aria-pressed', idx === cur));
    capEl.textContent = captions[cur];
    restartBar();
    clearTimeout(timer);
    if (playing) timer = setTimeout(() => showSlide(cur + 1), 4200);
  }}
  goBtns.forEach((b, idx) => {{ b.onclick = () => showSlide(idx); }});
  playBtn.onclick = () => {{
    playing = !playing;
    playBtn.setAttribute('aria-pressed', playing);
    playBtn.textContent = playing ? '暂停轮播' : '继续轮播';
    clearTimeout(timer);
    if (playing) {{
      restartBar();
      timer = setTimeout(() => showSlide(cur + 1), 4200);
    }} else {{
      barEl.classList.remove('run');
    }}
  }};
  pinsBtn.onclick = () => {{
    const next = player.classList.toggle('hide-pins');
    pinsBtn.setAttribute('aria-pressed', !next);
    pinsBtn.textContent = next ? '显示注释' : '隐藏注释';
  }};
  showSlide(0);

  const tabs = [...document.querySelectorAll('[data-scn-tab]')];
  const panes = [...document.querySelectorAll('[data-scn-pane]')];
  tabs.forEach((btn) => {{
    btn.onclick = () => {{
      const id = btn.dataset.scnTab;
      tabs.forEach((b) => b.setAttribute('aria-selected', b.dataset.scnTab === id));
      panes.forEach((p) => (p.hidden = p.dataset.scnPane !== id));
    }};
  }});

  const dlg = document.querySelector('dialog');
  const dlgImg = dlg.querySelector('img');
  document.querySelectorAll('.shot-btn').forEach((btn) => {{
    btn.onclick = () => {{
      const img = btn.querySelector('img');
      dlgImg.src = img.src;
      dlgImg.alt = img.alt;
      dlg.showModal();
    }};
  }});
  dlg.onclick = () => dlg.close();
</script>
</body>
</html>
'''

    return html.replace('href="Kimi-Work-Personal-Agent.html', f'href="{proto_href}')


def build(web_dir: Path | None = None):
    if web_dir is not None:
        web_dir.mkdir(parents=True, exist_ok=True)
        html = render_html(make_embedder(web_dir / 'assets'), proto_href='./')
        out_web = web_dir / 'proposal.html'
        out_web.write_text(html, encoding='utf-8')
        shutil.copy2(repo / 'Kimi-Work-Personal-Agent.html', web_dir / 'index.html')
        # Keep a lightweight redirect at showcase.html so any old bookmarks land cleanly on the unified design notes
        (web_dir / 'showcase.html').write_text(
            '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" />'
            '<meta http-equiv="refresh" content="0;url=./proposal.html" />'
            '<title>Kimi Work Personal Agent · 设计说明</title></head>'
            '<body><p>正在跳转至 <a href="./proposal.html">设计说明</a>…</p></body></html>\n',
            encoding='utf-8',
        )
        for fname in ['Kimi-Work-Personal-Agent.html', 'Kimi-Work-设计方案说明.html', 'Kimi-Work-Personal-Agent-交付包.zip']:
            src = repo / fname
            if src.exists():
                shutil.copy2(src, web_dir / fname)
        (web_dir / '.nojekyll').write_text('', encoding='utf-8')
        print(f'Prepared GitHub Pages site in {web_dir} (proposal.html: {out_web.stat().st_size} bytes)')
        return

    html = render_html(make_embedder(None), proto_href='Kimi-Work-Personal-Agent.html')
    out_html = repo / 'Kimi-Work-设计方案说明.html'
    out_html.write_text(html, encoding='utf-8')
    (root / 'offline' / 'proposal.html').write_text(
        html.replace('href="Kimi-Work-Personal-Agent.html', 'href="index.html'),
        encoding='utf-8',
    )

    zip_path = repo / 'Kimi-Work-Personal-Agent-交付包.zip'
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
        for fname in [
            'Kimi-Work-Personal-Agent.html',
            'Kimi-Work-设计方案说明.html',
            'README.md',
        ]:
            fp = repo / fname
            if fp.exists():
                z.write(fp, fname)
    print(f'Generated {out_html.name} ({out_html.stat().st_size} bytes) and {zip_path.name} ({zip_path.stat().st_size} bytes)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--web-dir', type=Path, default=None, help='Emit lightweight static site for GitHub Pages')
    args = parser.parse_args()
    build(args.web_dir)
