# Kimi Work · Personal Agent

**把窗口中间的悬浮球拖进任意应用：绿光静默守候、流光玻璃轻提醒、10 秒溯源拍板的 Personal Agent 原型**

- **在线可交互原型（直接体验）**：https://liyfz.github.io/proactive-agents/ （科研探索场景直达：https://liyfz.github.io/proactive-agents/#research ）
- **在线设计说明（3 步上手 + 6 帧实机演示 + 设计取舍）**：https://liyfz.github.io/proactive-agents/proposal.html
- **离线本地交付**：[Kimi-Work-Personal-Agent.html](Kimi-Work-Personal-Agent.html)（交互原型）· [Kimi-Work-设计方案说明.html](Kimi-Work-设计方案说明.html)（单文件设计说明）· [Kimi-Work-Personal-Agent-交付包.zip](Kimi-Work-Personal-Agent-交付包.zip)

## 三步上手体验

1. **把中间悬浮球拖去右窗**：主 3D 小球自由飘在 Kimi 与右侧 3 扇独立应用窗之间（Chrome / Docs / Finder），拖进哪扇只授权那一扇。
2. **绿光关注 · 噪音静默消化**：常规公告、传闻与复测自动记进「实时资料备忘」，侧栏漫游小球闪绿入库，绝不打扰；也可在「今日留意」开启「专注护盾」暂存一切提醒。
3. **流光玻璃 · 10 秒溯源拍板**：动摇核心结论时以暖琥珀流光玻璃轻提醒（告别红灯焦虑），侧栏连线串起受波及正式稿与关联任务；点「溯源」同步点亮右侧原文，支持行内批注与一键齐步。

## 核心交互与体验亮点

- **缝隙悬浮球 + 随境 3D 动效**：小球悬浮在左右窗口缝隙间，默认「冬日微雪」会周期性抖雪并慢慢重新积厚，顶部下拉可切「圣诞帽」「深夜模式」「纯净日常」；一旦进入工作或提醒态立即清醒。
- **三态平静信号 + 专注护盾**：收敛为中性灰白（平静 / 已对齐）、柔和翡翠绿（关注中）与暖琥珀流光玻璃（待拍板）；「今日留意」提供人话决策、深专注暂存护盾与无外部推送的主动口径自检。
- **双专业场景 + 三扇独立外窗 + 跨任务联动**：
  - **投资研究**：右侧独立展示 `Chrome 公告`、`Docs 调研`、`Finder 资料夹`，同项目联动「同业估值对标」。
  - **科研探索（固态电池）**：右侧独立展示 `Finder 测试数据（.csv）`、`Chrome arXiv`、`Obsidian 组会笔记`，同项目联动「补充材料图表排版」。
- **慢速带注释自动演示**：点右上角 **「自动演一遍」**，舒缓走完核心流程，随时可暂停或接管。

## 过程沉淀与规范文档

- [04-交互规范与最新迭代记录.md](04-交互规范与最新迭代记录.md)　最终确立的 UI/UX 规范、实体小球动效约束与大白话文案约定。
- [01-创意记录与评估.md](01-创意记录与评估.md) · [02-持续跟进与主动复核.md](02-持续跟进与主动复核.md) · [03-从任务小球到双窗工作台.md](03-从任务小球到双窗工作台.md)　前期构思与迭代记录。

## 本地开发与校验

源码位于 [prototype](prototype)（React 19 + Vite 6）：

```sh
cd prototype
npm ci
npm run dev
# 本地打开 http://localhost:5173/ 体验交互原型
```

测试、构建与导出命令：

```sh
node --test tests/engine.test.mjs
npm run build
npm run test:sites
npm run offline
node tests/e2e-check.mjs
python3 scripts/design_notes.py
node tests/proposal-check.mjs
```
