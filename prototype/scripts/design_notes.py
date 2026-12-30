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
    # 6-frame animated sequence with precision designer callout pins
    frames = [
        {
            'id': '01-daily',
            'step': '01 日常工作',
            'caption': '左侧 Kimi 保持清爽对话流，右侧明确区分三类外部应用（Chrome 网页 / Google Docs / Finder 资料夹）。',
            'pins': [
                {'n': '1', 'x': '17%', 'y': '37%', 'text': '项目文档下含「实时资料备忘」，随输入自动增长'},
                {'n': '2', 'x': '58%', 'y': '18%', 'text': '右侧明确为三类外部桌面应用，带网址/路径栏'},
            ],
        },
        {
            'id': '02-activate-bulge',
            'step': '02 设置跟进',
            'caption': '左滑卡片亮起蓝光、冬日微雪实体小球浮现；用通俗语言设置“能看哪些资料、什么算重要、怎么提醒我”。',
            'pins': [
                {'n': '1', 'x': '24%', 'y': '41%', 'text': '蓝色高光 + Kimi 柔光冬雪小球（可拖往右窗）'},
                {'n': '2', 'x': '49%', 'y': '83%', 'text': '大白话设置：只默默记下 / 影响结论时提醒 / 有变就提醒'},
            ],
        },
        {
            'id': '03-drag-scope',
            'step': '03 连接外部应用',
            'caption': '把小球拖到右侧网页、协作文档或本地文件夹，松开后仅授权当前这一处，并停留在画布边缘。',
            'pins': [
                {'n': '1', 'x': '59%', 'y': '28%', 'text': '落点即范围：只看这一页或此文件夹'},
                {'n': '2', 'x': '59%', 'y': '88%', 'text': '同步后自动写进左侧「实时资料备忘」'},
            ],
        },
        {
            'id': '04-quiet-green',
            'step': '04 绿光静默归档',
            'caption': '切去紫色关联任务后，外部新增常规内容：外部画布泛起绿光、自动写进「实时资料备忘」，不打扰你。',
            'pins': [
                {'n': '1', 'x': '17%', 'y': '41%', 'text': '左球闪烁帮看中，绿字「已记」不打断工作'},
                {'n': '2', 'x': '59%', 'y': '81%', 'text': '外部窗口泛起绿光：有新内容，暂不影响原稿'},
            ],
        },
        {
            'id': '05-urgent-red-peek',
            'step': '05 红光主动提醒',
            'caption': '外部出现动摇结论的关键变化：外部画布与侧栏同步变红，小球切星星眼提醒，并标出同项目「待联动」任务。',
            'pins': [
                {'n': '1', 'x': '17%', 'y': '46%', 'text': '主任务变红「待确认」，关联紫任务标出「待联动」'},
                {'n': '2', 'x': '59%', 'y': '80%', 'text': '外部画布红光 + 星星眼提醒，一键回窗内核对'},
            ],
        },
        {
            'id': '06-decision-graph',
            'step': '06 窗内对照与联动',
            'caption': '核对抽屉从 Kimi 窗内滑出、右侧外部应用全程可见；可勾选正式文档与同项目紫色关联任务一并更新。',
            'pins': [
                {'n': '1', 'x': '22%', 'y': '15%', 'text': '窗内三节点图谱：2 份正式文档 + 1 个关联任务'},
                {'n': '2', 'x': '60%', 'y': '56%', 'text': '右侧外部应用全程可见，方便左右对照核验'},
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
<title>Kimi Work Personal Agent · 产品设计说明</title>
<style>
  * {{ box-sizing: border-box; }}
  :root {{
    font-family: Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", "Microsoft YaHei", sans-serif;
    color: #1c2028;
    background: #ffffff;
    --ink: #135db4;
    --accent: #186bdc;
    --wash: #f5f8fd;
    --tint: #e8f1fd;
    --line: #e6eaf1;
    --muted: #5a6373;
    --green: #0d805b;
    --green-bg: #e7f7f0;
    --red: #cf3326;
    --red-bg: #fdece9;
    --purple: #6b3eb5;
    --purple-bg: #f3ecff;
    line-height: 1.72;
    font-size: 15.5px;
  }}
  body {{ margin: 0; background: #fff; -webkit-font-smoothing: antialiased; }}
  a {{ color: var(--accent); text-decoration: none; }}
  img {{ display: block; width: 100%; height: auto; }}
  h1, h2, h3, h4, p {{ margin: 0; }}
  .wrap {{ max-width: 1060px; margin: 0 auto; padding: 0 32px; }}

  .topbar {{
    position: sticky; top: 0; z-index: 30;
    background: rgba(255,255,255,.9); backdrop-filter: blur(14px);
    border-bottom: 1px solid var(--line);
  }}
  .topbar-in {{
    max-width: 1060px; margin: 0 auto; padding: 13px 32px;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
  }}
  .brand {{ font-weight: 650; font-size: 14.5px; display: flex; align-items: center; gap: 8px; }}
  .brand span {{ font-weight: 450; color: var(--muted); font-size: 13px; }}
  .topnav {{ display: flex; align-items: center; gap: 18px; font-size: 13.5px; }}
  .topnav a {{ color: #434c5c; font-weight: 500; }}
  .topnav a:hover {{ color: var(--accent); }}
  .cta {{
    display: inline-flex; align-items: center; gap: 6px;
    padding: 7px 14px; border-radius: 9px;
    background: #1a1e26; color: #fff !important; font-weight: 550; font-size: 13px;
  }}
  .cta:hover {{ background: #313745; }}

  .hero {{ padding: 48px 0 42px; border-bottom: 1px solid var(--line); }}
  .doc-tag {{ font-size: 12px; font-weight: 600; color: var(--muted); letter-spacing: .4px; }}
  .hero h1 {{
    font-size: clamp(26px, 3.2vw, 34px); font-weight: 680; letter-spacing: -.6px;
    line-height: 1.32; margin: 10px 0 14px;
  }}
  .hero-lead {{ font-size: 15.5px; color: #3c4555; max-width: 840px; line-height: 1.8; }}
  .hero-actions {{ display: flex; gap: 10px; flex-wrap: wrap; margin: 20px 0 28px; }}
  .cta-soft {{
    display: inline-flex; align-items: center; gap: 6px;
    padding: 7px 14px; border-radius: 9px;
    background: #f2f5fa; color: #2b3444 !important; font-weight: 540; font-size: 13px;
  }}

  section {{ padding: 48px 0; border-bottom: 1px solid var(--line); }}
  .sec-num {{ font-size: 12px; font-weight: 650; color: var(--accent); letter-spacing: .5px; }}
  section h2 {{ font-size: 22px; font-weight: 660; letter-spacing: -.3px; margin: 6px 0 10px; }}
  .sec-lead {{ font-size: 14.5px; color: var(--muted); max-width: 820px; margin-bottom: 24px; }}

  /* Tables */
  .table-wrap {{ overflow-x: auto; border: 1px solid var(--line); border-radius: 12px; }}
  table {{ width: 100%; border-collapse: collapse; font-size: 13.5px; min-width: 620px; }}
  th, td {{ padding: 12px 15px; text-align: left; border-bottom: 1px solid var(--line); vertical-align: top; }}
  th {{ background: #f8f9fc; font-weight: 620; color: #2d3544; }}
  tr:last-child td {{ border-bottom: 0; }}
  .state-id {{ font-weight: 650; white-space: nowrap; color: #192130; }}

  /* Animated Annotated Storyboard Player */
  .anim-player {{
    margin-top: 28px; border: 1px solid #dbe4f2; border-radius: 16px; background: #f7faff;
    overflow: hidden; box-shadow: 0 16px 42px -26px rgba(18, 42, 86, .25);
  }}
  .anim-head {{
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    padding: 12px 18px; background: #fff; border-bottom: 1px solid var(--line);
  }}
  .anim-head-l {{ display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 630; }}
  .anim-live-dot {{
    width: 8px; height: 8px; border-radius: 50%; background: var(--accent);
    box-shadow: 0 0 0 3px var(--tint);
  }}
  .anim-ctrls {{ display: flex; align-items: center; gap: 8px; }}
  .anim-btn {{
    border: 1px solid #dfe5f0; background: #fff; color: #344054; border-radius: 8px;
    padding: 5px 11px; font: inherit; font-size: 12.5px; font-weight: 540; cursor: pointer;
  }}
  .anim-btn:hover {{ background: #f3f6fb; }}
  .anim-btn[aria-pressed="true"] {{ background: var(--wash); border-color: #aac9f8; color: var(--ink); }}

  .anim-progress {{ height: 3px; background: #e8effa; width: 100%; overflow: hidden; }}
  .anim-progress span {{ display: block; height: 100%; width: 0%; background: var(--accent); }}
  .anim-progress span.run {{ animation: barRun 4s linear forwards; }}
  @keyframes barRun {{ from {{ width: 0%; }} to {{ width: 100%; }} }}

  .anim-stage {{ position: relative; aspect-ratio: 16 / 10; background: #eef4fc; overflow: hidden; }}
  .anim-slide {{ position: absolute; inset: 0; opacity: 0; pointer-events: none; transition: opacity .45s ease; }}
  .anim-slide.active {{ opacity: 1; pointer-events: auto; }}
  .anim-slide img {{ width: 100%; height: 100%; object-fit: cover; }}

  /* Designer Callout Pins */
  .pin-layer {{ position: absolute; inset: 0; pointer-events: none; transition: opacity .22s; }}
  .anim-player.hide-pins .pin-layer {{ opacity: 0; }}
  .pin {{
    position: absolute; transform: translate(-10px, -50%);
    display: inline-flex; align-items: center; gap: 7px;
    background: rgba(20, 26, 38, .92); color: #fff; backdrop-filter: blur(8px);
    padding: 5px 12px 5px 6px; border-radius: 99px; font-size: 12px; font-weight: 520;
    box-shadow: 0 8px 20px rgba(13, 22, 40, .28), 0 0 0 1.5px rgba(255,255,255,.22);
    white-space: nowrap; line-height: 1.35;
    transition: transform .35s cubic-bezier(.22,1,.36,1), opacity .35s ease;
  }}
  .anim-slide:not(.active) .pin {{ opacity: 0; transform: translate(-10px, calc(-50% + 6px)); }}
  .anim-slide.active .pin:nth-child(2) {{ transition-delay: .12s; }}
  .pin i {{
    font-style: normal; width: 20px; height: 20px; border-radius: 50%; flex-shrink: 0;
    background: #2f89ff; color: #fff; font-size: 11px; font-weight: 700;
    display: inline-grid; place-items: center;
  }}

  .anim-foot {{ padding: 12px 18px 14px; background: #fff; border-top: 1px solid var(--line); }}
  .anim-tabs {{ display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 9px; }}
  .anim-tabs button {{
    border: 0; background: #f2f4f8; color: #556072; padding: 5px 11px; border-radius: 8px;
    font: inherit; font-size: 12.5px; font-weight: 540; cursor: pointer;
  }}
  .anim-tabs button[aria-pressed="true"] {{ background: #191f2a; color: #fff; }}
  .anim-cap {{ font-size: 13.5px; color: #394354; }}

  /* Semantic Signal Chips */
  .sig-grid {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 26px; }}
  .sig-card {{
    padding: 16px; border-radius: 12px; border: 1px solid var(--line); background: #fcfdff;
  }}
  .sig-badge {{
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 11.5px; font-weight: 620; padding: 3px 9px; border-radius: 99px; margin-bottom: 10px;
  }}
  .sig-badge.work {{ background: var(--tint); color: var(--ink); }}
  .sig-badge.green {{ background: var(--green-bg); color: var(--green); }}
  .sig-badge.red {{ background: var(--red-bg); color: var(--red); }}
  .sig-badge.purple {{ background: var(--purple-bg); color: var(--purple); }}
  .sig-card h3 {{ font-size: 14.5px; font-weight: 630; margin-bottom: 6px; }}
  .sig-card p {{ font-size: 13px; color: #4c5668; line-height: 1.65; }}

  /* Annotated Static Shot Cards */
  .shot-grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }}
  .shot-card {{
    border: 1px solid var(--line); border-radius: 13px; padding: 12px; background: #fff;
    display: flex; flex-direction: column; gap: 10px;
  }}
  .shot-btn {{
    display: block; width: 100%; border: 1px solid rgba(19, 32, 58, .08); padding: 0; background: none;
    cursor: zoom-in; border-radius: 8px; overflow: hidden;
  }}
  .shot-meta {{ padding: 0 3px; }}
  .shot-meta span {{ font-size: 11.5px; font-weight: 630; color: var(--accent); }}
  .shot-meta h4 {{ font-size: 15px; font-weight: 620; margin: 2px 0 4px; }}
  .shot-meta p {{ font-size: 13.5px; color: #4d5768; line-height: 1.65; }}
  .shot-notes {{ display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }}
  .shot-notes em {{
    font-style: normal; font-size: 11.5px; padding: 2px 8px; border-radius: 6px;
    background: #f3f6fb; color: #394d6d;
  }}

  /* Scenario Switch */
  .tabs-bar {{
    display: inline-flex; background: #eef1f6; padding: 3px; border-radius: 10px; gap: 3px; margin-bottom: 20px;
  }}
  .tabs-bar button {{
    border: 0; background: transparent; padding: 7px 15px; border-radius: 7px;
    font: inherit; font-size: 13.5px; font-weight: 550; color: #566072; cursor: pointer;
  }}
  .tabs-bar button[aria-selected="true"] {{
    background: #fff; color: #141923; font-weight: 620; box-shadow: 0 1px 4px rgba(18,36,68,.1);
  }}
  .case-summary {{
    padding: 16px 20px; border-radius: 12px; background: #f8fafd; border: 1px solid var(--line);
    margin-bottom: 20px; font-size: 14px; color: #364152;
  }}
  .case-summary b {{ color: #19212f; }}

  /* Tradeoffs */
  .tradeoff-list {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }}
  .tradeoff {{
    padding: 18px 20px; border-radius: 12px; border: 1px solid var(--line); background: #fff;
  }}
  .tradeoff h3 {{ font-size: 15px; font-weight: 630; margin-bottom: 6px; }}
  .tradeoff p {{ font-size: 13.5px; color: #4b5566; line-height: 1.7; }}

  footer {{ padding: 30px 0 48px; color: var(--muted); font-size: 13px; }}
  .foot-row {{ display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }}

  dialog {{
    border: 0; padding: 0; background: transparent; max-width: 96vw; max-height: 94vh; overflow: auto;
  }}
  dialog::backdrop {{ background: rgba(13, 20, 34, .82); backdrop-filter: blur(4px); }}
  dialog img {{ width: min(1320px, 94vw); border-radius: 10px; cursor: zoom-out; }}

  @media (max-width: 920px) {{
    .sig-grid {{ grid-template-columns: 1fr 1fr; }}
  }}
  @media (max-width: 820px) {{
    .wrap, .topbar-in {{ padding-inline: 18px; }}
    .topnav a:not(.cta) {{ display: none; }}
    .sig-grid, .shot-grid-2, .tradeoff-list {{ grid-template-columns: 1fr; }}
    .pin {{ font-size: 11px; max-width: 220px; white-space: normal; }}
  }}
</style>
</head>
<body>
<header class="topbar">
  <div class="topbar-in">
    <div class="brand">Kimi Work <span>/ Personal Agent 设计说明</span></div>
    <nav class="topnav">
      <a href="#states">核心流程与动图</a>
      <a href="#permissions">权限与自动整理</a>
      <a href="#signals">状态信号与跨任务联动</a>
      <a href="#cases">案例与角色设计</a>
      <a class="cta" href="Kimi-Work-Personal-Agent.html">打开交互原型 →</a>
    </nav>
  </div>
</header>

<div class="hero">
  <div class="wrap">
    <div class="doc-tag">KIMI WORK · PERSONAL AGENT 设计方案与交互规格</div>
    <h1>面向长程连续工作的主动协作与多源自动整理</h1>
    <p class="hero-lead">
      在跨天、跨周的研究与分析任务中，阶段性结论写在 Kimi 项目文档里，而新资料持续出现在外部浏览器、协作文档、本地文件夹与笔记库中。本方案重点回答四个产品问题：<strong>哪些外部资料由用户显式交给 Kimi、输入更多信息后哪些整理工作可以全自动完成、同项目下的关联任务如何自动联动，以及 Kimi 在什么时机用什么视觉信号提醒用户。</strong>
    </p>
    <div class="hero-actions">
      <a class="cta" href="Kimi-Work-Personal-Agent.html">打开可交互原型 →</a>
      <a class="cta-soft" href="Kimi-Work-Personal-Agent.html#research">直接体验固态电池科研案例</a>
    </div>

    <div class="table-wrap" id="states">
      <table>
        <thead>
          <tr>
            <th style="width:140px">阶段</th>
            <th style="width:270px">用户看到的体验</th>
            <th>底层产品机制与边界</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="state-id">01 日常工作</td>
            <td>在 Kimi 讨论研究任务、形成阶段结论；界面显示「日常讨论」</td>
            <td>保持标准对话流，不提前弹窗占位；Kimi 小球在待机时随季节与时间呈现细腻生命感。</td>
          </tr>
          <tr>
            <td class="state-id">02 设置跟进</td>
            <td>左滑结论卡片或点「让 Kimi 帮盯」，边框亮起蓝光、实体小球浮现</td>
            <td>用直白的大白话就地设好四件事：能看哪些资料、什么算重要、普通变化自动写进「实时资料备忘」、以及怎么提醒我（只默默记下 / 影响结论时提醒我 / 有新变化就提醒我）。</td>
          </tr>
          <tr>
            <td class="state-id">03 后台自动整理</td>
            <td>把小球拖进右侧外部应用后离开当前任务，Agent 持续帮看</td>
            <td>Kimi 侧栏圆点柔和闪烁；外部出现一般新文件、公告或笔记时，外部画布轻闪绿光并自动汇总进「实时资料备忘」，侧栏任务名变<b>绿</b>（已记）但不打扰用户。</td>
          </tr>
          <tr>
            <td class="state-id">04 主动提醒</td>
            <td>外部出现动摇原稿结论的新证据，外部画布与侧栏同步亮起红光</td>
            <td>小球立即清醒切为星星眼并浮现；主任务变<b>红</b>（待确认），同项目下依赖同一假设的紫色关联任务同步标出「待联动」。</td>
          </tr>
          <tr>
            <td class="state-id">05 窗内对照更新</td>
            <td>核对抽屉从 Kimi 窗内滑出，右侧外部应用全程可见供左右对照</td>
            <td>展示三节点影响图谱（2 份正式文档 + 1 个同项目关联任务），逐项勾选、编辑并确认更新；正式文档与关联任务绝不私自修改，且支持一键撤销。</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Interactive Auto-Looping Annotated Flow Player -->
    <div class="anim-player" data-anim-player>
      <div class="anim-head">
        <div class="anim-head-l">
          <span class="anim-live-dot"></span>
          <span>01 → 05 交互流程动态演示（带设计注释）</span>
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

<section id="permissions">
  <div class="wrap">
    <div class="sec-num">01 · 多源信息边界与「实时资料备忘」自动化</div>
    <h2>明确三层边界：输入越多，自动化整理越丰满，正式稿越安全</h2>
    <p class="sec-lead">用户无需配置复杂自动化流：把小球拖到哪个外部应用，Kimi 就只读那一处，并自动把日常线索沉淀进项目文档里的「实时资料备忘」；只有正式文档与关联任务的改稿才需要人确认。</p>

    <div class="table-wrap" style="margin-bottom:24px">
      <table>
        <thead>
          <tr>
            <th>信息 / 产物层级</th>
            <th>谁来决定</th>
            <th>Kimi 的能力与权限边界</th>
            <th>设计原因</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><b>外部桌面应用</b><br>（Chrome 网页、Google Docs、Finder 文件夹、Obsidian 笔记）</td>
            <td>用户显式拖球交给 Kimi</td>
            <td>只读被拖入小球的当前页面或文件夹；停留在画布边缘自动检测新内容，随时点 × 停止查看。</td>
            <td>把权限直接锚定在“拖到哪里就看哪里”的具象动作上，消除“后台偷看所有窗口”的隐私担忧。</td>
          </tr>
          <tr>
            <td><b>实时资料备忘（项目内自动增长）</b><br>（常规公告、同批复测文件、未证实传闻、多源交叉摘要）</td>
            <td>Kimi 自动整理更新</td>
            <td>每接入一个新来源或外部有新动态，自动提炼要点、过滤噪音并写入左侧「项目文档 › 实时资料备忘」（徽标实时增长 `自动·N`）。</td>
            <td>让用户直观看到“给了 Kimi 更多资料后，归纳、去重与交叉比对都是自动完成的”，无需逐条点击。</td>
          </tr>
          <tr>
            <td><b>正式交付文档 &amp; 同项目关联任务</b><br>（核心假设表、投委会摘要、论文章节、估值对标/图表排版）</td>
            <td>必须由用户确认</td>
            <td>先在副本中拟好修改建议与 Diff；在 Kimi 窗内左右对照原文并勾选确认后才写入，支持随时一键撤销。</td>
            <td>即使调高提醒频率，正式产出与关联任务的写入决定权也始终掌握在用户手中。</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="shot-grid-2">
      <div class="shot-card">
        <button class="shot-btn" aria-label="放大设置跟进画面"><img src="{embed('02-activate-bulge')}" alt="02 设置跟进：蓝色高光与冬雪小球浮现，用大白话选项设置资料范围与提醒方式" /></button>
        <div class="shot-meta">
          <span>02 设置跟进 · 大白话文案</span>
          <h4>去掉设计术语，用日常人话设置帮看方式</h4>
          <p>「只默默记下 / 影响结论时提醒我 / 有新变化就提醒我」直接对应用户心理预期；左侧已可见「实时资料备忘」入口与右侧三类外部应用。</p>
          <div class="shot-notes"><em>① 蓝色高光 + 冬雪微抖小球</em><em>② 零学习成本的大白话选项</em></div>
        </div>
      </div>
      <div class="shot-card">
        <button class="shot-btn" aria-label="放大项目文档与实时备忘画面"><img src="{embed('12-auto-memo')}" alt="项目文档与实时资料备忘：展示跨源自动汇总记录与已联动更新的文档和紫色任务" /></button>
        <div class="shot-meta">
          <span>可视化自动化流转</span>
          <h4>实时资料备忘：让多源输入后的自动整理一目了然</h4>
          <p>点开左侧「项目文档 › 实时资料备忘」，即可查看已接入来源的交叉核对摘要与逐条自动归档记录，下方清晰分隔需人工确认的正式文档与关联任务。</p>
          <div class="shot-notes"><em>① 随外部输入自动增长计数</em><em>② 自动沉淀 vs 人工确认分层</em></div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="signals">
  <div class="wrap">
    <div class="sec-num">02 · 跨界面状态信号与同项目双任务联动</div>
    <h2>一套统一的四态信号：帮看中、已记、待确认、跨任务联动</h2>
    <p class="sec-lead">左侧小球颜色只区分不同任务身份，任务文字改回中性深色；文字变色与外部画布边缘高光保持完全一致，让用户在任何界面都能一秒读懂状态。</p>

    <div class="sig-grid">
      <div class="sig-card">
        <span class="sig-badge work">左球闪烁 · 帮看中</span>
        <h3>后台持续帮看外部资料</h3>
        <p>开始跟进后，侧栏圆点柔和闪烁，外部应用边缘亮起柔和蓝光与「Kimi 正在帮看这一页」。</p>
      </div>
      <div class="sig-card">
        <span class="sig-badge green">绿字 + 绿光边缘 · 已记</span>
        <h3>自动记进备忘，不打断专注</h3>
        <p>收到常规公告、同批复测文件或理论综述时，外部画布闪绿归档，侧栏任务变绿，空了再看。</p>
      </div>
      <div class="sig-card">
        <span class="sig-badge red">红字 + 珊瑚红边缘 · 待确认</span>
        <h3>结论受影响，跨界面提醒</h3>
        <p>触发提醒条件时，外部画布与侧栏同步变红，小球秒醒切星星眼提醒，点气泡直达窗内核对。</p>
      </div>
      <div class="sig-card">
        <span class="sig-badge purple">同项目关联 · 待联动 / 已联动</span>
        <h3>双任务共享项目上下文</h3>
        <p>主任务发现假设有变时，自动检测同项目紫色关联任务受影响的图表/对标，在图谱中一键同步更新。</p>
      </div>
    </div>

    <div class="shot-grid-2">
      <div class="shot-card">
        <button class="shot-btn" aria-label="放大绿光静默画面"><img src="{embed('04-quiet-green')}" alt="04 绿光静默：左侧 Kimi 侧栏变绿不打扰，右侧 Chrome 画布边缘亮起绿光" /></button>
        <div class="shot-meta">
          <span>03 后台自动整理 · 绿光静默</span>
          <h4>常规变化静默记备忘：两边同步变绿，零打扰</h4>
          <p>切去紫色任务「同业估值对标」继续工作。右侧 Chrome 新增人事公告时，边缘小球提示「有新内容，暂不影响原稿」，并自动把备忘计数增至「自动·3」。</p>
          <div class="shot-notes"><em>① 左球闪烁 = 正在帮看</em><em>② 自动写进备忘，不弹窗</em></div>
        </div>
      </div>
      <div class="shot-card">
        <button class="shot-btn" aria-label="放大红光介入与待联动画面"><img src="{embed('05-urgent-red-peek')}" alt="05 红光主动提醒：主任务变红待确认、关联紫任务标出待联动、外部 Chrome 红光探头" /></button>
        <div class="shot-meta">
          <span>04 主动提醒 · 跨任务联动感知</span>
          <h4>动摇核心假设：主任务变红，关联任务同步标出「待联动」</h4>
          <p>官方公告确认海外二期延至 Q4。Kimi 不仅在当前任务与右侧 Chrome 边缘亮起红光提醒，还顺带发现同项目紫色「同业估值对标」的 24.5x PE 溢价假设已失效。</p>
          <div class="shot-notes"><em>① 外部画布边缘一键回窗内核对</em><em>② 主动识别同项目关联任务</em></div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="cases">
  <div class="wrap">
    <div class="sec-num">03 · 双案例验证、生命感角色与关键设计取舍</div>
    <h2>用「投资研究」与「科研探索」验证多源自动化与跨任务联动</h2>
    <p class="sec-lead">两个案例均覆盖 3 类真实外部桌面应用与 2 个同项目关联任务，全面检验 Agent 的噪音过滤、多源自动整理、跨任务同步与窗内左右对照核验。</p>

    <div class="tabs-bar" role="tablist">
      <button type="button" role="tab" aria-selected="true" data-scn-tab="investing">投资研究：星澜智造深度研报</button>
      <button type="button" role="tab" aria-selected="false" data-scn-tab="research">科研探索：固态电池论文复核</button>
    </div>

    <div data-scn-pane="investing">
      <div class="case-summary">
        <b>场景设定：</b>周五投委会前已定稿《星澜智造》研报（海外二期 Q3 投产、毛利率 23.5%）。右侧提供 <b>Chrome 公告</b>、<b>Google Docs 调研</b> 与 <b>Finder 资料夹</b> 三类外部来源。新增常规人事公告或行业周报 PDF 仅变<b>绿</b>自动归档；当出现官方 Q4 延期公告、供应商降价 3.5% 或券商盈利下修表时，同步变<b>红</b>提醒，并在 Kimi 窗内三节点图谱中同时列出《核心假设表》《投委会摘要》与同项目紫色关联任务《同业估值对标》。
      </div>
      <div class="shot-grid-2">
        <div class="shot-card">
          <button class="shot-btn" aria-label="放大投研三节点联动图谱"><img src="{embed('06-decision-graph')}" alt="05 窗内对照更新：核对抽屉留在 Kimi 窗内，右侧 Chrome 公告全程可见，含 2 文档 + 1 关联任务三节点" /></button>
          <div class="shot-meta">
            <span>05 窗内对照与跨任务同步（投研）</span>
            <h4>三节点影响图谱：正式文档与紫色关联任务一次勾选</h4>
            <p>核对抽屉完全留在 Kimi 窗口内部，右侧 Chrome 原文全程可见；点击紫色「同业估值对标」节点可自由决定一起联动更新或暂不同步。</p>
          </div>
        </div>
        <div class="shot-card">
          <button class="shot-btn" aria-label="放大跟进偏好与权限设置"><img src="{embed('09-boundaries')}" alt="跟进偏好与权限设置抽屉：清晰划分读取范围、提醒时机与自动整理边界" /></button>
          <div class="shot-meta">
            <span>透明可控的权限边界</span>
            <h4>随时移出外部来源或切换提醒方式</h4>
            <p>支持随时移出任一已连接的外部网页、协作文档或文件夹，切换三档提醒方式，或关闭「实时资料备忘」自动写入。</p>
          </div>
        </div>
      </div>
    </div>

    <div data-scn-pane="research" hidden>
      <div class="case-summary">
        <b>场景设定：</b>Nature Energy 投稿《固态电池界面涂层》基于 25°C 常温 1,000 次循环保持率 92% 写下了“宽温域稳定”结论。右侧提供 <b>Finder 测试数据文件夹（.csv）</b>、<b>Chrome arXiv 文献</b> 与 <b>Obsidian 组会笔记</b>。同批次复测文件、理论综述与格式备注仅变<b>绿</b>记入备忘；当新入库的 60°C 测试文件凑齐 3 批独立电芯（B03、B07、B11）、Joule 发表公开实测论文或导师组会确认衰减时，变<b>红</b>提醒并联动同项目紫色任务《补充材料图表排版（Fig. S2）》。
      </div>
      <div class="shot-grid-2">
        <div class="shot-card">
          <button class="shot-btn" aria-label="放大科研日常工作首屏"><img src="{embed('07-research-start')}" alt="科研探索首屏：左侧常温循环基线与实时资料备忘，右侧 Finder 本地测试数据文件夹" /></button>
          <div class="shot-meta">
            <span>01 日常工作（Finder + Chrome + Obsidian）</span>
            <h4>本地测试文件入库、新论文上线、组会记录统一自动检测</h4>
            <p>脱离 HCI 自指话题，用直观的电芯循环寿命数据演示长周期科研追踪；关闭「只看带实验数据的论文」开关可实时验证未公开数据预印本重算。</p>
          </div>
        </div>
        <div class="shot-card">
          <button class="shot-btn" aria-label="放大科研三节点联动图谱"><img src="{embed('08-research-decision')}" alt="科研场景窗内对照更新：左侧 Kimi 窗内三节点图谱联动正文两节与补充材料图表，右侧 Finder 新文件可见" /></button>
          <div class="shot-meta">
            <span>05 窗内对照与跨任务同步（科研）</span>
            <h4>满 3 批独立电芯衰减：正文与补充材料图表同步修订</h4>
            <p>右侧 Finder 新落入的 B07、B11 测试文件保持可见，左侧 Kimi 窗内图谱将 Section 4、Section 2 与同项目紫色任务「补充材料图表排版」一次联动核对。</p>
          </div>
        </div>
      </div>
    </div>

    <h3 style="margin:34px 0 14px;font-size:17px;font-weight:640">关键设计取舍与角色生命感</h3>
    <div class="tradeoff-list">
      <div class="tradeoff">
        <h3>参考 Kimi 柔光果冻风格：待机有生命感，工作秒清醒</h3>
        <p>实体小球延续 Kimi 标志性的半透柔光光晕与饱满 Q 弹质感，并随真实天气、节日与作息呈现细节（默认冬日微雪 + 偶尔轻抖掉雪，头部下拉菜单可切圣诞帽与深夜打哈欠）；一旦进入工作或发现关键变化，立刻清醒切回聚焦眼/星星眼，绝不喧宾夺主。</p>
      </div>
      <div class="tradeoff">
        <h3>核对抽屉留在 Kimi 窗内，右侧外部应用全程可见</h3>
        <p>所有核对、图谱、备忘与权限抽屉均从 Kimi 自身窗口内部滑出，避免“系统弹窗覆盖电脑屏幕”的割裂感，并让用户直接左右对照 Chrome / Google Docs / Finder / Obsidian 原文。</p>
      </div>
      <div class="tradeoff">
        <h3>用「实时资料备忘」把隐性自动化显性化</h3>
        <p>相比黑盒式后台工作，在左侧「项目文档」下设立随输入自动递增的「实时资料备忘」，让用户一眼看到 Kimi 吸收了多少份外部资料、过滤了哪些噪音，同时与「需人工确认的正式文档」划清界线。</p>
      </div>
      <div class="tradeoff">
        <h3>用大白话替代设计师黑话</h3>
        <p>原型面向终端用户的界面全面去掉「探头」「仅变绿记录」「04 主动介入」等内部术语，改用「只默默记下」「影响结论时提醒我」「后台帮看中」等自然表述，仅在设计说明与演示注释中保留 01–05 理论框架。</p>
      </div>
    </div>
  </div>
</section>

<footer>
  <div class="wrap">
    <div class="foot-row">
      <span>Kimi Work Personal Agent 交互概念原型与产品设计说明 · 案例数据均为虚构示例</span>
      <a class="cta" href="Kimi-Work-Personal-Agent.html">打开交互原型 →</a>
    </div>
  </div>
</footer>

<dialog aria-label="大图预览"><img alt="" /></dialog>
<script>
  // Interactive auto-looping storyboard player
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
    if (playing) timer = setTimeout(() => showSlide(cur + 1), 4000);
  }}
  goBtns.forEach((b, idx) => {{ b.onclick = () => showSlide(idx); }});
  playBtn.onclick = () => {{
    playing = !playing;
    playBtn.setAttribute('aria-pressed', playing);
    playBtn.textContent = playing ? '暂停轮播' : '继续轮播';
    clearTimeout(timer);
    if (playing) {{
      restartBar();
      timer = setTimeout(() => showSlide(cur + 1), 4000);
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

  // Scenario switcher
  const tabs = [...document.querySelectorAll('[data-scn-tab]')];
  const panes = [...document.querySelectorAll('[data-scn-pane]')];
  tabs.forEach((btn) => {{
    btn.onclick = () => {{
      const id = btn.dataset.scnTab;
      tabs.forEach((b) => b.setAttribute('aria-selected', b.dataset.scnTab === id));
      panes.forEach((p) => (p.hidden = p.dataset.scnPane !== id));
    }};
  }});

  // Lightbox zoom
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
        showcase_src = root / 'offline' / 'showcase.html'
        if showcase_src.exists():
            shutil.copy2(showcase_src, web_dir / 'showcase.html')
            qa_dest = web_dir / 'qa' / 'v2'
            qa_dest.mkdir(parents=True, exist_ok=True)
            for png in sorted((root / 'qa' / 'v2').glob('*.png')):
                shutil.copy2(png, qa_dest / png.name)
        for fname in ['Kimi-Work-Personal-Agent.html', 'Kimi-Work-设计方案说明.html', 'Kimi-Work-Personal-Agent-交付包.zip']:
            src = repo / fname
            if src.exists():
                shutil.copy2(src, web_dir / fname)
        (web_dir / '.nojekyll').write_text('', encoding='utf-8')
        print(f'Prepared GitHub Pages site in {web_dir} (proposal.html: {out_web.stat().st_size} bytes, showcase: {showcase_src.exists()})')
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
            '04-交互规范与最新迭代记录.md',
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
