# Kimi Work 持续跟进 · 设计走查

[跨窗口工作台](../Kimi-跨窗口.html)　[分步演示](../Kimi-Work.html)　[按步骤对照 HTML 和 Figma](../设计说明与走查.html)　[Figma 设计稿](https://www.figma.com/design/4rUDssNu3bfej8fMVeZ8c5/KIMI?node-id=5-2260)

## 结论

主流程和两条容易被忽略的路径均可走通。用户切去另一件事，仍能辨认带来消息的任务。重算后建议不变，默认只留记录。已处理会影响使用的 P0、P1、P2 问题。

## 跨窗口体验

新增 [Figma 双窗起点](https://www.figma.com/proto/4rUDssNu3bfej8fMVeZ8c5/KIMI?page-id=0%3A1&node-id=23-3444&starting-point-node-id=23%3A3444&scaling=scale-down)。共 31 屏、145 条连接，原来的 21 屏和 98 条连接均保留。设计稿呈现两条示意路径。HTML 支持真实拖放、合并来源、实时跟进和审稿。

[设计稿起点](qa/figma-desk.png)为 1280 × 812 px，按宽度缩放至与 [HTML 工作台](qa/desk-start.png) 相同的显示宽度对照。Chrome 桌面截图为 1392 × 900 px，移动版为 390 × 844 px，两者 CSS 视口与截图的像素尺寸一致，DPR 1。左右窗保持任务与资料的区分。HTML 用可更正的反馈归类、可调画质和显式跟进开关支持自由操作。

| 检查项 | 发现与复查 |
| --- | --- |
| 01 交付范围 | [拖动时](qa/desk-drag.png)突出目标窗口和当前页。拖到页签也能切换来源。P2 手机端两只小球曾重叠，改成[空心落点](qa/desk-phone-drag.png)，[放下后](qa/desk-phone-result.png)保留当前页的读取状态。 |
| 02 按人核对 | [合并反馈](qa/desk-feedback.png)得到字幕 5 人、导出 4 人。与[设计稿](qa/figma-feedback.png)一致，4 条留言中同名用户只计一次。 |
| 03 再加一份材料 | [导出配置](qa/desk-settings.png)可改变文案。[Figma](qa/figma-settings.png)展示只看设置的分支。HTML 支持叠加两个来源。把所有画质改成会员时，[不再建议免费保存](qa/desk-no-free.png)。 |
| 04 单次和持续 | 用户替换反馈后，[单次读取](qa/desk-snapshot.png)保留原来的 5 人和 4 人。允许跟进后变为 2 人和 6 人，新增一名用户后[自动变为 2 人和 7 人](qa/desk-live.png)。[移除后](qa/desk-removed.png)恢复 2 人和 4 人，后续编辑无效。 |
| 05 评审稿 | [预览](qa/desk-preview.png)可编辑。[采用后](qa/desk-adopted.png)重开能看到更新，[撤销](qa/desk-undo.png)能恢复此前的内容。 |
| 06 真正的独立窗口 | 测试脚本以鼠标事件发起拖拽，在 [原窗口](qa/desk-opener.png) 和 [资料窗口](qa/desk-popup.png) 的两个浏览器目标之间重放 Chrome 生成的原生拖放数据。没有做操作系统级跨应用测试。 |

相关脚本为 [浏览器操作检查](tests/desktop-check.mjs) 和 [本地计算测试](tests/context.test.mjs)。同页使用鼠标或模拟触屏输入，独立窗口接收原生拖放数据。控制台和运行时异常均纳入检查。双窗测试使用用户主动提供的资料，分类依赖有限关键词，可手动更正。切换至分步演示不会覆盖双窗记录，刷新后重置。

## 分步演示对照方法

- 视觉参考为 [Kimi Work 官方入门指南](https://www.kimi.com/academy/kimi-work-getting-started)中的[工作区截图](references/home-sm.png)和 [Kimi 桌宠介绍](https://www.kimi.com/resources/what-is-a-desktop-pet)相关的[小球参考](references/pet.png)。本地参考图分别为 1380 × 775 和 930 × 615 px。原设备的 CSS 视口和像素密度未知。前者用来看工作区分区，后者只看造型。新交互为设计提案。
- 交互对照源为 Figma 起点 5:2260 及后续画板，见 [首屏截图](qa/figma-01.png)。以 1308 × 840 逻辑画布为基准，Figma 导出的 1280 × 823 px 图按宽度放大约 1.022 倍对照，保留取整差异。按布局、文字与状态逐区检查。两版有意使用不同的面板呈现方式，不做像素差分。
- HTML 在本地 Chrome 直接打开离线单文件。桌面视口 1308 × 840 CSS px，输出 1308 × 840 px，DPR 1。窄屏使用同源测试副本内的 320 × 650 CSS px 视口，输出 320 × 650 px，DPR 1。
- 两版都在左侧安放项目和任务。中央保留对话、建议和输入框。HTML 用右侧抽屉同时呈现出处与建议，另设可隐藏的底部演示条。Figma 用浮层合并核对和确认，保留围绕一条建议的演示路径。Figma 的额外导航项不纳入 HTML 功能范围。

![HTML 切换任务后收到访谈消息](qa/walkthrough/04-cue.png)

## 逐步检查

| 步骤与状态 | 浏览器画面 | Figma 画面 | 核对结果 |
| --- | --- | --- | --- |
| 01 交给 Kimi | [原建议](qa/walkthrough/01-offline.png) | [起点](qa/figma-01.png) | 通过。先读到具体的问题和建议，下面有看得见的跟进入口。 |
| 02 设置提醒 | [抽屉](qa/walkthrough/02-settings.png) | [弹窗](qa/figma-02.png) | 通过。三档提醒独立于写稿权限，改稿前要确认。 |
| 03 切换任务 | [评审](qa/walkthrough/03-purple.png) | [核对](qa/figma-03.png) · [评审](qa/figma-purple.png) | 通过。评审任务用紫色，访谈保持蓝色。 |
| 04 收到新发现 | [消息](qa/walkthrough/04-cue.png) · [回到原句](qa/return.png) | [消息](qa/figma-cue.png) · [原句](qa/figma-04.png) | 通过。提示带上任务名和具体发现。手动操作时，用户点击后才返回。 |
| 05 回看访谈 | [对比](qa/walkthrough/05-compare.png) · [原话](qa/source.png) · [过去的讨论](qa/memory.png) | [核对](qa/figma-05.png) | 通过。9 次来自 2 个人，另一项来自 4 个人。能找回为什么按人数看。 |
| 06 审阅改稿 | [修改](qa/walkthrough/06-approve.png) | [核对和确认](qa/figma-05.png) | 通过。只保留一次采用操作。HTML 可编辑，Figma 用预置改稿。 |
| 07 采纳或撤销 | [采用](qa/walkthrough/07-auto.png) · [保留](qa/flow.png) | [采用](qa/figma-06.png) | 通过。图表同步切到人数，撤销时建议和表格同时恢复。 |

## 发现与修正记录

| 级别 | 位置和原问题 | 修正及复查 |
| --- | --- | --- |
| P0 | 旧开发服务停止后，单独打开旧地址无法体验 | 已导出内含脚本、样式、图片的 HTML。验证文件直开和本机 HTTP 返回一致。[浏览器首屏](qa/offline.png) |
| P1 | [早期首屏](qa/before/offline.png)的抽象用语很难让人从建议追到真实动作，两项任务也不容易区分 | 改用一个完整的剪辑案例，按任务上色。[新版首屏](qa/offline.png)和[换色](qa/theme.png)显示任务名和小球同步。 |
| P1 | [早期提醒](qa/before/return.png)只讲优先级变化，小球与所在内容脱节 | 先说发现，再让用户按需核对。小球随正文排版，仅拖动副本跟随指针。[查看原句](qa/return.png) |
| P1 | [早期采纳结果](qa/before/auto.png)文案已变，统计仍按次数排。审稿时底部还有第二个确认入口 | [确认区](qa/approve.png)只留一处写入动作。检查[更新后图表](qa/auto.png)，脚本另验证撤销后恢复 9 次和原建议。Figma 同步修正。 |
| P2 | 窄屏打开设置或查看提示时，文字和辅助入口争用同一行 | 短屏收起次要说明，缩短导航，保留标题、主动作。[320 宽首屏](qa/narrow.png) · [提醒](qa/phone-return.png) · [设置](qa/phone-settings.png) · [对比](qa/phone-review.png) · [改稿](qa/phone-approve.png) |
| P2 | 自动播放原先过早切回访谈，观众看不到跨任务提醒 | 让蓝色消息先在评审对话里停留，随后演示返回。自动检查同时断言跨任务消息、原句和更新结果。 |

## 局部视觉与操作

- 对话正文 16 px，主标题 21 px，桌面侧栏 14 px。采用系统字体栈，中文优先使用可用的苹方、微软雅黑。桌面主栏内容宽度上限 760 px，右栏按视口收放。窄屏抽屉改为覆盖显示。
- 比较侧栏标题、原句、通知和小球时，按任务检查颜色是否连续。蓝色 #135DB4、紫色 #7145B5、青绿 #007666 和橙色 #A65015 用于任务文字。小球沿用发光圆形与两只白眼，按任务调色。始终显示任务名，暂停与结束等状态也有文字。
- 侧栏颜色切换与手动编辑是 HTML 体验。Figma 核查 21 个可达画面、98 条连接，包含 93 次点击、1 个拖动和 4 个延时。没有悬空目标。Figma 每次进入延时画面重新计时，未在浏览器内逐条播放。

## 验证记录与余项

1. 执行 npm run offline、npm run build 和 npm run test:sites。已打包，4 项静态资源和路由测试通过。
2. 执行 node tests/offline-check.mjs。17 个浏览器场景通过，覆盖直开、侧栏、换色、自动演示、暂停、稍后、原话、编辑、采纳、撤销、保留原稿、静默和结论不变。16 个交互场景在离线副本中监测 console.error、脚本错误和未处理的 Promise 拒绝，均未出现。首屏直开用未注入脚本的成品检查渲染。
3. 执行 node tests/notes-check.mjs。说明页的 7 步 × 2 版本、放大预览、22 张内嵌图和桌面宽度检查通过。[说明页预览](qa/design-notes.png)
4. 后续验证建议为 P3。用真实手机、键盘和读屏软件检查触控、焦点顺序和小字可读性。未做完整无障碍合规验证或真实用户测试。原始访谈、时间与评审稿均为本地示例，未接入真实项目。双窗可读取用户主动导入的文本。

final result: passed
