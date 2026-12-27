# 星野 0.10 开发约定

## 本地运行

在仓库根目录运行 `node build.mjs`，然后打开 `assets/index.html`。桌面预览只需 Node 20+ 和浏览器。源码包已附带编译后的脚本。Git 忽略生成文件 `assets/app.js`，每个工作树单独生成，避免多个开发者修改同一个产物。

安装 `puppeteer-core` 后运行以下测试。Mac 默认使用 Google Chrome，其他环境通过 CHROME_BIN 指定路径。

```sh
node build.mjs
node check-state.cjs
node check-teaching.cjs
node check-months.cjs
node check-celestial.cjs
node check-zoom.cjs
node check-moon.cjs
node check-axis.cjs
```

Android 构建需要 JDK 17、Android SDK 平台 34 及包含 aapt、d8、zipalign、apksigner 的工具目录。运行 `bash build.sh` 生成 `.build/Earth.apk`。可以设置 ANDROID_TOOLS 和 ANDROID_JAR，默认使用 W 下的 android-14 和 android-34/android.jar。W 默认指向 .local。本机开发签名位于 W/dev.jks，缺失会自动生成新开发签名。覆盖安装需要原签名。请勿提交开发密钥或将它用于生产发布。

## 并行开发

每人使用一个分支和工作树。比如在仓库根目录运行 `git worktree add ../atlas-moon -b feature/moon`。每个工作树有独立的 .build 目录，Android 工具和密钥可通过 W 复用。

| 目录 | 负责内容 | 约定 |
| --- | --- | --- |
| src/scenes | 六个场景各一个文件 | 每个工厂返回按编号索引的增量配置。只写需要改的字段，annotation 可省略 |
| src/lessons | 分步课程、插入问题、恢复 | 播放器接收经过校验的标注数组，只推进讲解进度 |
| src/annotation | 锚点、投影、指引线、卡片、校验 | 不改动运动、图层、相机。锚点读取渲染后的世界变换 |
| src/entities | 地球、日月、卫星与空间站 | 每个实体工厂显式接收 Three.js 与父节点等依赖 |
| src/camera | 观察位置、望远镜、飞行插值 | 不通过课程名推断视角 |
| src/motion | 独立计时、日期和帧数据 | 通过 bindings 提供太阳方向和文案读数 |
| src/layers | 图层与辅助几何 | 复用实体坐标系，太阳风在顶点着色器计算 |
| src/ui 和 src/input | 面板、命中区、鼠标、触摸和手柄 | 同一套逻辑坐标，玻璃渐变和高光共享光向量 |
| src/runtime | 持久状态、命令、组装和主循环 | 只在这里接线。常规场景对三组对象分别执行 Object.assign |

`.mjs` 文件导出自包含的命名函数，由构建器自动发现。使用参数传依赖，避免依赖文件级闭包或外部导入。函数名全局唯一。新增场景还需在 ui/drawing、ui/controls 和名称表注册入口。原有渲染流程中的 `.js` 片段仍共享同一脚本作用域，顺序在 build.mjs 里声明。

## 日地月的统一位置

`motion/celestial.mjs` 根据相位、食相计算地心坐标，单位为千米。X 轴指向太阳，Z 轴指向黄道北极。`camera/astronomy.js` 选择观察基底，以同一旋转变换日月，再叠加地心位置。切换视角时插值观察基底，保持地心距离。地球、月球分别从实体中心到太阳的向量取光。玻璃使用观察点到太阳的向量。地月距离取平常演示与日食演示两组固定值。月食和日食的半影使用角半径近似过渡。

`layers/solar-rays.mjs` 使用地球半径作局部单位。向阳圆盘用黄金角分布采样 17 条入射线，长线段按对数距离细分。按相机到地心的实际距离，在 10 至 100 个地球半径之间对距离取对数后平滑插值。远景保留太阳直射点对应的一条光路，另用 97 个球面方向采样太阳辐射。顶点着色器从光球层向外延伸光线，示意长度随观察范围改变。近景和远景只提交当前可见的几何体。两组光线均独立于屏幕朝向。名称与定位框独立于天体球体，深度测试和遮挡判定共同控制可见性。

`layers/ecliptic.mjs` 与天体共用 observer 基底。地心坐标的 XY 面就是黄道面，+Z 是法线，圆形轨道圆心在 (AU, 0, 0)。靠近地球的轨道顶点加密，使用半角公式避免日地量级差造成的精度损失。拉远时用网格着色器逐渐加亮完整轨道。地心处轨道切线指向 −Y，黄道面垂线指向 +Z，三维直角标记固定在 YZ 平面。近景用透视可见的轨道段穿过地心。90° 文字锚定折角顶点，随镜头保持正向可读。

## 月球观察

`runtime/targets.js` 负责天体导航和返回时的相机恢复。天体由 camera.body 指定。相机、图层和运动仍是三组状态。月球页面复用 motion.phase、auto 和 lunarSpeed，按相位连续播放。地球页面保留原有的分步播放。月球专用图层只读写 layers.moonMarkers。月面阴影和高程光照始终启用。旧的地球场景和讲解不会在月球上绘制。

`camera/moon.js` 建立月球固连基底。+X 指向地球，+Y 指向月球轨道北极，+Z 指向月球西经 90 度。月表相机在月心位置加上观察偏移量，再反算地球位置。地球望月和月球望地共用同一套天体坐标。月面姿态为同步自转近似，不含天平动。昼夜明暗取决于太阳方向，地形光照基于坡度，不计算局部山峰的远距离投影。

`input/picking.js` 使用投影大小、光学倍率和前景遮挡作命中判断。桌面端在松开指针时确认点击，拖动和捏合会取消待定的选择。`ui/moon.js` 负责月球页面控件。`layers/lunar-sites.mjs` 投影经纬度、裁掉背面标签并避让。首次进入月球才加载地形纹理。`check-moon.cjs` 支持 ATLAS_URL。

从月球点选地球或通过菜单返回，camera/flight.js 读取起始视场角、天体位置和观察基底。起飞时沿视线的垂直方向留出月面净空，然后按对数距离和焦距插值，恢复地球机位。整个过程复用同一组地月坐标。

## 地球地理名称

layers/geography.mjs 按经纬度建立标签，姿态依次来自地心参考系、地轴和地表自转。所有名称共用一张文字纹理和一次绘制。根据观察方向判断地平线遮挡，留出面板和讲解卡片的位置，处理名称碰撞。相机、姿态和界面布局不变时复用上一帧结果。layers.geography 独立于天体标记 layers.markers。

## 缩放轴与关注点

camera/zoom-tree.mjs 由各节点的父节点生成关注点路径，缓存路径供交互和取景使用。camera.body 记录关注点，camera.focus 只表达局部机位。缩放位置取 camera.zoom 的负自然对数，当前节点由路径与进入阈值推导。右上角缩放轴、面包屑上级和手势共用相同的缩放目标。太阳以太阳系为路径起点。

月球近景沿月心方向后退。camera/orbit.js 先将月球固连姿态转向共用轨道基底，再将观察中心从月球移到地球。混合期间对相位角解包，绕地播放越过半周时镜头保持连续。地月全景以上，地球和月球共用相机。check-axis.cjs 覆盖真实滚轮、天体点选、倍率余量、三条路径往返、相位和插值连续性。

layers/outer-space.mjs 在接近地日范围后利用空闲时间初始化。太阳系采用天文单位换算到千米，银河系切换至局部坐标。两个尺度交叠淡入淡出。行星轨道与标注、银河系点云仅用于教学，参数来源见 README。

## 连续缩放与公转月份

`camera/zoom.js` 合并滚轮、捏合和摇杆输入。地球望月的光学缩放先退到 1×。近景退出的累计对数阈值为 0.075。`camera/flight.js` 从当前实际姿态插值到默认视角，用时约 1.12 秒。此时保留尚未执行的缩放量，抵达地球后继续。手动切换视角会取消待执行的缩放。

`camera/orbit.js` 用同一台相机计算默认视角和太阳系面包屑。地月距离附近保留细调范围。月球轨道与月球共用姿态、倾角和距离，并随观察距离淡入淡出。拉远到约 1.67 AU 时触发日心取景，反向拉近到约 3.69 AU 时触发地心取景。观察中心沿日地连线做五次平滑插值。触发后可松手，反向滚动可中断。日地距离、天体半径、运动与图层状态不随缩放改变。运行 `check-zoom.cjs` 可验证真实滚轮输入、反向缩放和两种起始视角，支持通过 ATLAS_URL 指定本机预览地址。

`layers/orbit-calendar.mjs` 首次显示月份时加载。近景方向提示的引线连接到相应方向的轨道点。日心轨道基底与 orbitPose.path 保持一致，月份刻度的位置由 `motion/calendar.js` 的 longitudeAt 按月初和月中计算。当前月切换复用预生成的弧段和字形图集，月名、太阳、地球标记共用一个绘制批次。投影与碰撞处理使用面板逻辑像素。桌面命中检测使用最终标签位置。运行 check-months.cjs 时可以设置 ATLAS_URL 以检查本机 HTTP 服务。

## 帧更新

输入写状态。每帧推进时钟，更新相机、天体和图层，再取太阳方向并投影当前锚点，最后绘制玻璃和世界。没有为跨模块属性安装监听器。指示线和光点使用一个局部四边形及片元着色器。VR 两眼共用面板，锚点按头部中心视线与面板的交点定位。近距离观察可能有双眼视差，需在设备上评估。

静态卡片缓存换行结果。只移动箭头时不重传 HUD 文字纹理。连续公转时，VR 日期文本每约 110 毫秒更新一次，手动拖动按帧刷新。浏览器软件 WebGL 微基准测得，开启地磁场及太阳风时，syncLayers 的中位单次 CPU 耗时由约 14.6 微秒降至 0.08 微秒。该结果不包含 GPU、合成和头显显示耗时。

## 接入讲解 Agent

页面提供本地 `window.orbitalAtlas`。接入方负责生成结构化数据，应用校验锚点、类型、内容长度和允许绑定的字段。每次显示一条主标注，可附带另一个脉冲目标。外部数据不执行脚本，不提供任意状态写入权限。

```js
const atlas = window.orbitalAtlas
atlas.listAnchors()
atlas.annotate({
  id: 'explain-earth-tilt',
  type: 'callout',
  anchor: 'earth.axis.tilt',
  placement: 'auto',
  content: {
    title: '地轴倾角',
    value: '{{earth.axialTilt}}°',
    description: '观察地轴与公转轨道面垂线之间的角度。'
  },
  highlight: {type:'pulse',target:'earth.northPole'}
})
atlas.clear()
```

- `annotate` 替换当前标注并退出课程编排，保留当前观察参数。通用卡片可用 callout、label、measurement，caption 仅显示卡片。marker、highlight 和 arrow 支持无文字指示。region 在地球表面标出圆形区域，radius 是 1 到 80 度的地心角半径。
- `placement` 支持 auto、left、right。自动布局会在目标接近面板时换边。被地球遮挡或目标离开面板范围时，指示线收起。
- 文案可绑定 earth.axialTilt、earth.date、beijing.noon、beijing.hours。北京计算用北纬 40°、东经 116° 近似。标题、读数、说明分别限制为 24、40、72 个字符。
- `play(steps)` 接收非空标注数组，按顺序每 9 秒推进一步。讲解不会写入视角、图层或运动状态。通过 `pause()`、`next()`、`previous()`、`resume()` 控制讲解，`status()` 读取步骤、播放状态和锚点。调用 `interrupt(标注对象)` 插入问题，`resume()` 返回先前步骤和播放状态。仅支持一层插入。用 `clear()` 关闭讲解并保留当前观察状态。
- 本版提供本地数据接口，尚未接入外部模型、麦克风或语音合成。
