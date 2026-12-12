# 化学互动实验台

纯静态页面，双击 `index.html` 打开。不需要联网，不用安装任何东西。

![单页入口](预览/shell-desktop.png)

## 入口

`index.html` 是单页入口：溶液 / 离子 两个场景；左右两侧分别是反应记录和方程式库（各约 1/6，交界中部按钮可各自收起）；物质选项在实验区下方，竖排换行、可上下滚动，点一下投入溶液场景（切到离子模式时自动换成阴阳离子）；熄灭/点燃/通电等按钮浮在实验区右上角。手机保持左右双栏并提示横屏。
旧首页 `ion-lab.html` 已停用，文件保留在根目录但不进入口。

## 页面

| 文件 | 内容 |
|---|---|
| `index.html` | 单页入口：溶液 / 离子 + 1/6 可收起方程式栏 + 底部物质横栏 |
| `embed.html` | 溶液内嵌页：只有画布 + 工具条 |
| `embed-ion.html` | 离子内嵌页：只有画布 + 工具条 |
| `ion-lab.html` | 已停用（旧离子实验台首页） |
| `lab2.html` | 综合实验台 2.0：全物质、按方程式库判断反应 |
| `lab.html` | 综合实验台 1.0：离子级，加水溶解、电离 |
| `beaker.html` | 离子烧杯：拖动离子，碰撞才反应 |
| `matter.html` | 物质烧杯：固 / 液 / 气投料 |
| `crucible.html` | 坩埚：铁架台 + 酒精灯 |
| `solid.html` | 固体反应盘：接触反应、条件徽章、通气、加水、点燃 |
| `equations.html` | 方程式库：148 条 |

## 目录

- `js/`：页面脚本
- `js/data/`：物质外观注册表
- `js/core/`：干态规则引擎
- `js/render/`：物质纹理、特效、灯具
- `js/dev/`：配平与覆盖自检
- `archive/`：旧页面说明（页面本身留在根目录，供单页 iframe 加载）
- `预览/`：截图与前后对比

## 数据与校验

- `js/equations-data.js`：148 条方程式
- `js/engine.js`：离子反应规则
- `js/dev/balance.js`：配平 / 现象 / 条件词表检查
- `js/dev/selftest.js`：干态规则覆盖检查

```bat
node js/dev/balance.js
node js/dev/selftest.js
```

两个脚本都应返回退出码 0。

## 交互与性能

- 物理固定步长 1/120s，单帧最多 4 步；掉帧不会让反应变慢或跳步。
- 粒子有上限（火花 600 / 烟 300 / 环 40 / 闪光 20），长时间玩不会越堆越卡。
- 实测：1200×800、1920×1080 平均 60fps；触摸目标 ≥46px。
- 手机竖屏会弹「请横屏使用」遮罩，进入横屏后自动消失。

## 已知限制

- 单页用 iframe 隔离各模拟，跨页纹理缓存无法共享，切场景首次绘制会重新生成纹理。
- 首屏可交互约 0.57s（无头浏览器），未达到计划书的 300ms；主要耗时在 iframe 初始化。
- 手机竖屏被遮罩拦住（按你的要求强制横屏），与计划书「竖屏可用」不同。
- `matter.html`、`crucible.html` 仍是独立页面，不在单页入口里。

## 嵌入参数

- `?embed=1`：单页 iframe 用，隐藏页头页脚
- `beaker.html?ions=Na,Cl`：直接投离子
- `index.html#ion`：直达离子场景

## 回退

- 一期：`C:\dsh\backup\20261031-1\ion-lab\`
- 二期：`C:\dsh\backup\20261031-2\ion-lab\`
- 三期：`C:\dsh\backup\20261031-3\ion-lab\`
- 四期：`C:\dsh\backup\20261031-4\ion-lab\`
- 四期修订：`C:\dsh\backup\20261031-5\ion-lab\`
- 四期修订 2：`C:\dsh\backup\20261031-6\ion-lab\`
- 四期修订 3：`C:\dsh\backup\20261031-7\ion-lab\`
- 四期修订 4：`C:\dsh\backup\20261031-8\ion-lab\`
- 四期修订 5：`C:\dsh\backup\20261101-1\ion-lab\`
- 四期修订 6：`C:\dsh\backup\20261101-2\ion-lab\`
- 四期修订 7：`C:\dsh\backup\20261101-3\ion-lab\`
- 四期修订 8：`C:\dsh\backup\20261101-4\ion-lab\`
- 四期修订 9：`C:\dsh\backup\20261101-6\ion-lab\`
- 五期：`C:\dsh\backup\20261101-8\ion-lab\`
- 五期修订（横屏）：`C:\dsh\backup\20261101-11\ion-lab\`
- 中间只留画布：`C:\dsh\backup\20261101-13\ion-lab\`
- 专用内嵌页：`C:\dsh\backup\20261101-17\ion-lab\`
- 手机抽屉布局：`C:\dsh\backup\20261101-19\ion-lab\`
- 手机收窄侧栏：`C:\dsh\backup\20261101-21\ion-lab\`
- 修复物质图标：`C:\dsh\backup\20261101-23\ion-lab\`
- 整理前：`C:\dsh\backup\20261031\ion-lab\`

各期改动见 `CHANGELOG.md`。
