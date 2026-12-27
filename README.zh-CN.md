# 星野 · 太阳系

[English](README.md) · **简体中文**

用浏览器或 PICO 4 探索太阳系。你可以在地球上观察四季，跟着火箭进入轨道，也可以从土星全景一路拉近，追踪星环里的一块冰。

![土星的阴影投向环带，底部显示星环形成时间轴](docs/screenshots/saturn-zh.jpg)

*点「演示形成」，用 44 秒观察一颗冰质卫星如何被潮汐力撕裂、逐渐铺成环带。这是关于土星环起源的一种假说。*

## 本地运行

准备 Node.js 22.12 或更高版本，以及支持 WebGL 2 的浏览器。

```sh
git clone https://github.com/windwhinny/orbital-atlas.git
cd orbital-atlas
npm ci
npm run build
```

用 Chrome 打开 `assets/index.html`。本地打开时，请保留与 `assets/` 同级的 `offline/` 文件夹，浏览器会从中读取影像。需要带到教室时，运行 `node build.mjs --standalone`，复制生成的 `offline/Orbital-Atlas.html` 即可离线使用。

首次打开默认显示英文。点击右上角的 **中文** 切换到中文，点击 **EN** 切回英文。浏览器允许本地存储时，会记住你的选择。

## 试试这四个观察任务

| 地球 · 夏至气温 | 月球 · 盈凸月 |
| --- | --- |
| [![地球热力图，金线标出太阳直射纬度](docs/screenshots/heat-zh.jpg)](docs/screenshots/heat-zh.jpg) | [![月海标记、明暗交界和月相滑轨](docs/screenshots/moon-zh.jpg)](docs/screenshots/moon-zh.jpg) |
| 打开「热力图」，点「绕日」展开时间轴。比较夏至和冬至，观察金线如何在南北回归线之间移动。 | 拖动「月球公转」滑轨，比较上弦月和满月时受光的地形。再选「月球望地」，从月面回望地球。 |
| **火箭 · 一级推进** | **火星 · 地表** |
| [![火箭在海岸上空爬升，顶部显示飞行阶段和遥测数据](docs/screenshots/rocket-zh.jpg)](docs/screenshots/rocket-zh.jpg) | [![火星地表横贯东西的水手谷](docs/screenshots/mars-zh.jpg)](docs/screenshots/mars-zh.jpg) |
| 点「点火发射」，开启「燃料透视」，拖动时间轴回看一级分离。跟随载荷，直到卫星展开太阳翼。 | 找到水手谷，开启自转和「自转轴」图层。拖动画面，观察另一半球的地形。 |

## 操作方法

点左上角路径的最后一项选择目标。八大行星、冥王星、月球、天宫、火箭和土星环都可以近看。点卫星标记即可跟随飞行。拉远镜头时，取景范围随之扩大，当前关注的目标保留。

| 设备 | 环视和缩放 | 控制面板 |
| --- | --- | --- |
| 电脑 | 鼠标拖动，滚轮缩放 | 左边选视角，右边选图层，底部调运动。 |
| 手机或平板 | 单指拖动，双指捏合 | 点底栏展开控制项，再点一次或点空白处收起。 |
| PICO 4 | 任一手柄按住扳机拖动，左摇杆环绕，右摇杆缩放 | 用头显浏览器打开支持 WebXR 的安全页面，点「进入 VR」。侧握键召回面板，右上角「退出 VR」返回。 |

视角、图层、运动参数相互独立。试着暂停地球自转，单独播放绕日公转。也可以在页面网址后加 `?body=moon`、`?body=rocket`、`?body=saturn` 或 `?body=mars` 直接进入对应视角。行星入口追加 `&axis=1` 可显示参考线。

## 模型与数据

- 地球、月球、太阳使用统一的物理尺度，地月平均距离取 384,400 千米，日地距离取 1 天文单位。每颗天体的近景单独取景。远处小目标的标记会保持可读。
- 气温图根据 NOAA PSL 提供的 NCEP/NCAR 再分析数据，插值显示 1991 至 2020 年距地面 2 米的多年逐月平均气温。切换到「光照」可以对比当地正午太阳高度和气温分布。
- 日月食、航天器轨迹和星环演化采用教学模型。日期和轨道位置经过简化，不能用于日月食预报或实时航天追踪。

## 开发与致谢

`npm run check` 检查工程约束，`npm test` 运行浏览器回归。如果 Chrome 不在 macOS 默认位置，请通过 `CHROME_BIN` 指定可执行文件路径。

[完整使用指南](docs/GUIDE.zh-CN.md) · [架构设计](docs/ARCHITECTURE.md) · [界面规范](UI.md) · [需求演化](docs/REQUIREMENTS.md) · [开发说明](DEVELOPMENT.md)

部分天体与星空贴图来自 [Solar System Scope](https://www.solarsystemscope.com/textures/)，遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。月球地图来自 NASA 科学可视化工作室。详见[影像来源和处理说明](assets/CREDITS.txt)与 [Three.js 许可](assets/LICENSE)。
