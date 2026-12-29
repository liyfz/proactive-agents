# Proactive Agents

**Kimi Work 个人智能体概念设计**　·　[下载离线体验包](Kimi-Work-原型与说明.zip)　·　[Figma 双窗演示](https://www.figma.com/proto/4rUDssNu3bfej8fMVeZ8c5/KIMI?page-id=0%3A1&node-id=23-3444&starting-point-node-id=23%3A3444&scaling=scale-down)　·　[设计思路](03-从任务小球到双窗工作台.md)

> 周五要定改版方向。你把访谈交给 Kimi，又在内测群里看到几条新留言。把任务小球拖过去，Kimi 能不能自己发现，原来的建议该改了？

这个原型探索一件事。用户指定值得持续关注的工作，Kimi 记住做决定的依据。新材料出现时，它能回头检查已有结论，带着证据和一版改稿回来。是否采用，由用户决定。

![Kimi Work 双窗工作台。左侧是访谈结论和任务小球，右侧是可编辑的内测反馈。](prototype/qa/desk-start.png)

## 先动手试试

下载上面的 ZIP，解压后用浏览器打开 **Kimi-跨窗口.html**。GitHub 的文件页可以点右上角的下载按钮。离线体验无需安装依赖或登录 Kimi。

| 想试什么 | 可以怎么做 |
| --- | --- |
| 把任务带到另一页 | 拖动左下角蓝色小球，放到右侧内测反馈里。点右窗右上角的 ↗，还可以分成两个浏览器窗口。 |
| 看 Kimi 会不会自己回来 | 打开「跟进变化」，再编辑或粘贴几条留言。试试同一个人留言两次。 |
| 让证据改变文案 | 把球拖到「导出设置」，再试着把 720p 改成会员专享。开启跟进或重新拖入后，检查改稿是否还承诺免费。 |
| 收回权限 | 移除来源，再编辑该页。统计会回到余下材料的结果，已确认的稿件保留。 |
| 看完整故事 | 打开 [Kimi-Work.html](Kimi-Work.html)，点「自动演示」。切到「建议不变」，可以观察 Kimi 何时保持安静。 |

## 同一个决定，为什么会变两次？

8 位受访者中，有两人反复寻找字幕按钮，合计提了 9 次。另有 4 人以为导出视频要付费。项目里有一句约定，**「同一个人提好几次，算一次就行。」**

| 看到的材料 | 字幕 | 导出付费 | 当时的建议 |
| --- | ---: | ---: | --- |
| 原始访谈，按提及次数 | 9 次 | 4 次 | 先把字幕按钮放到外面 |
| 同一批访谈，按人数 | 2 人 | 4 人 | 先写清楚导出怎么收费 |
| 再加 4 条内测留言，按人数 | 5 人 | 4 人 | 先改字幕，小满的两条留言只算 1 人 |

这组虚构数据用来检验交互。实际产品里，问题的严重程度和修复成本也会影响决策。

![内测反馈合并后，Kimi 展示 5 人和 4 人、来源与改稿入口。](prototype/qa/desk-feedback.png)

## 从想法到原型

- [01　第一轮创意记录与评估](01-创意记录与评估.md)　手表端、能吸附到窗口的任务角色，以及会发光的任务关系图。
- [02　持续跟进与主动复核](02-持续跟进与主动复核.md)　谁决定跟进什么，什么时候尝试另一条分析路径，哪些操作需要确认。
- [03　从任务小球到双窗工作台](03-从任务小球到双窗工作台.md)　为什么保留颜色、改掉早期案例，又给分步演示增加了可以自由操作的双窗。
- [设计说明与走查](设计说明与走查.html)　下载后用浏览器逐屏对照 HTML 和 Figma。[截图与测试记录](prototype/design-qa.md)可在 GitHub 直接阅读。
- [Figma 设计稿](https://www.figma.com/design/4rUDssNu3bfej8fMVeZ8c5/KIMI?node-id=5-2260)　·　[分步演示](https://www.figma.com/proto/4rUDssNu3bfej8fMVeZ8c5/KIMI?page-id=0%3A1&node-id=5-2260&starting-point-node-id=5%3A2260&scaling=scale-down)　·　[跨窗口画板](https://www.figma.com/design/4rUDssNu3bfej8fMVeZ8c5/KIMI?node-id=23-3444)

## 实现范围

HTML 使用本地规则识别两类反馈，支持手动更正、按姓名去重、合并来源、停止跟进和撤销改稿。可读取自己粘贴或选择的 TXT、Markdown 文本。跟进只在本次原型会话内生效，刷新会重置。请用示例或脱敏内容测试。

原型没有接入大模型，不能访问任意第三方应用。Figma 用预设分支表达动作，HTML 支持实际拖放与数据变化。两版均为独立设计提案，Kimi 的界面和形象参考 [Kimi Work 入门指南](https://www.kimi.com/academy/kimi-work-getting-started) 与 [Kimi 桌宠介绍](https://www.kimi.com/resources/what-is-a-desktop-pet)。

## 本地开发

源码在 [prototype](prototype) 内，使用 React 和 Vite。建议使用 Node.js 22.12 或更高版本。

```sh
cd prototype
npm ci
npm run dev
```

打开终端显示的本地地址，选择「跨窗口」，或直接在地址后加 `?desk`。

```sh
npm run build
node --test tests/context.test.mjs
npm run test:sites
npm run offline
python3 scripts/design_notes.py
```

最后两条命令会在仓库根目录重新生成离线 HTML、图文说明和含三个文件的 ZIP。浏览器检查脚本使用 macOS 上的 Chrome 路径，详见 [测试记录](prototype/design-qa.md) 和 [测试脚本](prototype/tests)。
