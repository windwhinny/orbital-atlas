# 需求演化记录

[现行产品规则](PRODUCT.md) · [视觉规范](../UI.md) · [架构设计](ARCHITECTURE.md) · [开发入口](../AGENTS.md)

按主题追溯，编号永久保留。早期需求按本次对话和仓库提交归纳，基线之前的讨论不虚构单独提交。来源列用提交短号或迭代版本。状态为生效、部分生效、已取代、计划。后续需求只替换明确改变的部分。计划项尚无交付承诺。

## CORE · 基础功能

| ID | 来源 | 状态 | 当时的诉求 | 演变原因及去向 | 当前落点 | 验收 |
|---|---|---|---|---|---|---|
| CORE-001 | 0.8 基线 | 生效 | PICO 看真实自转地球与阴影，VR 保留控制器和面板 | 桌面先行，保留 XR 路径。真机退出和扳机拖动见 CORE-017、UI-024 | input、entities | check-state 和真机复核 |
| CORE-002 | 0.8 基线 | 生效 | 切机位误改图层，要求把视角、图层、运动拆开 | 手动只写本组，场景按字段合并 | runtime/state、commands | check-state |
| CORE-003 | 0.8 基线 | 生效 | 支持滑动、拖拽、滚轮、捏合 | 后续加入实体点选，拖动不得误触 | input | check-teaching、check-moon |
| CORE-004 | 08bf61c | 生效 | 讲解文字、箭头指向具体对象，支持未来 Agent | 锚点校验和只读课程，0.11 按天体分开进度 | annotation、lessons | check-teaching、check-moon |
| CORE-005 | f46b236 | 生效 | 真实尺寸距离，默认视角应有日月和一致光照 | 望远镜和镜头跳转解决视角过小 | motion/celestial、rendering/bodies | check-celestial |
| CORE-006 | f8c33da 及 06a29ff | 部分生效 | 滚轮拉远经地月到地日，逐渐改为日心取景 | 望月保留滚动余量，空间站改走 CORE-011 | camera | check-zoom |
| CORE-007 | a9652b8 及 99119f2 | 生效 | 菜单和点选天体都能飞到月球，修复返航硬切 | 保留地球机位和运动参数。CORE-012 同级互切时修复离地过早转向穿过地表 | runtime/targets、camera/flight、camera/moon | check-moon、check-vehicles |
| CORE-008 | 62c871a | 部分生效 | 关注天体决定缩放轴，拉远到太阳系和银河系 | 保留路径，太阳入口映射由 CORE-009 替代 | camera/ranges | check-axis |
| CORE-009 | 0.11 | 生效 | 一棵树，分组不可关注，太阳独立为实体 | 避免非法选择先污染相机再报错 | universe/catalog | check-contracts、check-axis |
| CORE-010 | 0.11 | 生效 | 换天体不改变月相速度或节奏 | 沿用 CORE-002，修复同样一秒后 45° 与 60° 的差异 | motion/clock | check-axis |
| CORE-011 | 0.12 | 生效 | 地球下增加第四层实体并沿父路径缩放 | 分组仍不可选，航天器与地球共用镜头操作。月球归属见 CORE-012 | universe/catalog、camera/vehicle | check-contracts、check-vehicles |
| CORE-012 | 0.12.2 | 生效 | 月球、天宫与编号卫星同属地球第四层 | 统一实体父节点。月球与地球同一近景档，月球拉远直达地月。手动拉远仍经地球，同级直达见 CORE-019 | universe/catalog | check-contracts、check-axis、check-moon |
| CORE-013 | 0.13 | 生效 | 火箭沿用关注点、视角、运动、图层三组控制 | 火箭在地球第四级。播放、变速、回拖和复位只影响任务时钟。切机位、换图层保留进度 | universe/catalog、motion/launch、camera/launch | check-rocket |
| CORE-014 | 0.13.1 | 生效 | 从地球飞向天宫时地平线先停，空间站随后突然放大 | 继承 CORE-011。由 CORE-015 扩展到火箭，后续统一由 TECH-008 约束。天宫与编号卫星共用接近曲线，转向、推进、收速同步，保留模型比例、最终距离和手动接管 | camera/vehicle、camera/zoom | check-vehicles 逐帧验证 |
| CORE-015 | 0.13.2 | 生效 | 火箭也有镜头先停、模型突然放大的问题 | 继承 CORE-014，缩放入口合并见 TECH-008。飞向发射台、从总览返回箭体与载荷时同步推进和转向。天空不能遮住发射台，沿用 UI-017 标记渐隐 | camera/approach、camera/launch、layers/launch | check-rocket 逐帧与像素检查、check-vehicles |
| CORE-016 | 0.17.0 | 生效 | 九颗天体都可以单独控制自转 | 扩展 SCENE-015。各自保存播放、速度和相位。逆行有符号，独立于公转、相机和星环形成 | motion/rotation、clock、layers/portrait | check-rotation 四档速度、方向与暂停 |
| CORE-017 | 0.18.0 | 生效 | PICO 4 实机验收，扳机可以拖动地球，松开停止 | 承接 CORE-001。左右手复用桌面环绕灵敏度，按钮、时间轴与相机独占手势。追踪中断或退出释放输入。支持休眠时零尺寸启动 | input/xr、orbit-drag、runtime/setup | check-xr、check-state、PICO 4 |
| CORE-018 | 地球参考系 | 生效 | 地球默认视角跟随地心，黄道面水平，地轴和星空不随日期摇摆 | 补充 SCENE-002 和 UI-023。公转改变太阳方位和明暗，自转只动地表。缩放不能累积方位偏移 | camera/astronomy、orbit、zoom | check-celestial 四季、跨年和多尺度 |
| CORE-019 | 同级直达 | 生效 | 从一颗卫星直接切到另一颗，取消经太阳系的往返 | 取代同级切换时先退到父级的旧路径。卫星和跨行星选择共用短转场。保留 CORE-012 的层级和 TECH-008 手动缩放 | runtime/targets、camera/zoom、flight | check-vehicles、check-planets、check-xr |
| CORE-020 | [科学模型提案](SCIENCE-MODELS.md) | 部分生效 | 在同一演示时刻改变条件，比较自然过程 | 延续 CORE-002、CORE-004、CORE-010。视角、运动、图层独立，实验条件单独校验，讲解只读。配合 UI-032、TECH-011。板块部分见 CORE-021、TECH-014、TECH-015 | 拟接入 runtime、motion/clock | 非法输入零写入，跨天体保留，暂停对照与回拖复现 |
| CORE-021 | 板块运动 | 生效 | 独立演示时间与相对位移 | 实现 CORE-020 的首个局部案例，时间轴可回拖。切换边界、镜头、标注保持时间和倍率，不改地球时钟 | motion/plates、motion/clock | check-contracts、check-plates |

## UI · 布局、视觉与图形语言

| ID | 来源 | 状态 | 当时的诉求 | 演变原因及去向 | 当前落点 | 验收 |
|---|---|---|---|---|---|---|
| UI-001 | 基线前讨论 | 已取代 | 左上品牌和面包屑，左视角右图层，下场景 | 运动控制加入后调整，见 UI-002 | 布局沿革 | 对照 UI-003 |
| UI-002 | 基线前讨论 | 已取代 | 运动参数上置，场景下置 | 运动更复杂且面板遮挡品牌，见 UI-003 | 布局沿革 | 对照 UI-003 |
| UI-003 | 0.8 基线 | 部分生效 | 上方小场景、底部运动，保留左右控制与品牌 | 保留三组基础控制和品牌，顶部场景由 UI-012 暂停 | ui/controls、layout | check-state |
| UI-004 | 0.8 基线 | 生效 | 半透明玻璃、薄边高光、低饱和蓝，去重复开关 | 面板与边框按同一太阳方向变化 | ui/glass、drawing | check-state |
| UI-005 | b767b3a 及 7a3613c | 生效 | 轨道过地心，黄道法线与轨道切线三维直角 | 平面符号易误读，文字保持正向 | layers/ecliptic | check-celestial |
| UI-006 | 10c895e | 已取代 | 公转全景标月名，可点击定位 | 单独全景多余，改 UI-007 | 旧入口不恢复 | check-months |
| UI-007 | f8c33da | 生效 | 默认视角沿轨道显示浅蓝月名 | 缩放连续过渡到日心 | layers/orbit-calendar | check-months |
| UI-008 | 9e3da33 及 99119f2 | 生效 | 删昼夜云层、月球阴影地形开关、晨昏线、北京点和课程、固定日期转一天与倾角设置 | 常驻效果保留，减少控件 | features、ui | check-state、check-moon |
| UI-009 | 99119f2 | 部分生效 | 地球显示七洲五洋，月面只保留标记 | 功能沿用，分离样式被 UI-010 取代，地球开关名称与适用范围见 UI-034 | features 下的 places | check-state |
| UI-010 | 0.11 | 生效 | 大洋洲、月海统一标记，轴线、轨道、经纬线统一样式 | 跨天体复用图集渲染器与语义样式，经纬网目前只定规范 | rendering/style、surface-labels | check-contracts、check-moon、截图 |
| UI-011 | 0.12 | 生效 | 中间控制关注点，左侧控制上一级 | 地球左侧为绕日，月球及航天器左侧为地球自转。撤掉地球的空间站机位和飞近按钮 | ui/controls、orbit、moon | check-state、check-vehicles |
| UI-012 | 0.12.1 | 生效 | 暂时撤下所有页面的场景选择，优先打磨基础控制 | 不创建场景面板及其命中区。保留场景数据、执行逻辑和讲解供后续完善 | ui/layout、controls、moon | check-state、check-teaching、check-moon |
| UI-013 | 0.12.1 | 生效 | 缩放轴仅作内部概念 | 移除档位栏和命中区，保留 CORE-008、CORE-011 的缩放路径、平滑过渡和面包屑 | ui/controls、camera/zoom | check-axis、check-zoom、check-vehicles |
| UI-014 | 0.12.2 | 生效 | 面包屑和选择菜单都体现宇宙树层级 | 末项展开分层菜单，同属地球的对象同级显示。编号卫星入口见 UI-022。点击地球返回，缩放不改关注点 | ui/navigation | check-axis、check-vehicles |
| UI-015 | 0.12.3 | 生效 | 小天体统一使用首张参考图的近白四段弧和下方名称 | 统一默认、望月、地月、地日和远景定位，禁止场景单独绘制彩色整圈。保留真实球体、遮挡、标记开关与命中 | rendering/style、layers/body-names | check-markers、check-axis、check-months、截图 |
| UI-016 | 0.13 | 生效 | 观察地面、箭体、高空、热量和内部燃料 | 四机位，三种材质与独立轨迹开关，关键节点可定位，顶部显示模拟读数。箭体涂装排版见 UI-018 | ui/launch、features/rocket | check-rocket 和实景录屏 |
| UI-017 | 0.13.1 | 生效 | 飞近时保持小目标可辨认 | 继承 UI-015，标记开启时跟随选中航天器的轨道锚点，近处淡出，受地球遮挡时隐藏，不开启轨道图层 | camera/vehicle、layers/body-names | check-vehicles 的标记交接与关闭检查 |
| UI-018 | 0.13.4 | 生效 | 火箭上的字被压扁 | 继承 UI-016。一级和二级按各自圆柱展开尺寸绘制，中文和编号保持比例，避开金属箍与色带 | features/rocket/hardware.mjs | check-rocket 两级正反面像素检查和近景核对 |
| UI-019 | 0.14.0 | 生效 | 观察星环的形成与近景颗粒 | 配合 SCENE-014，五段可拖动时间轴、初期同步放大、四档速度。延续 UI-015，标记与焦点轨道独立 | ui/saturn、layers/saturn、features/saturn/detail | check-saturn 放大窗、拖动与拾取 |
| UI-020 | 0.15.0 | 部分生效 | 简洁浏览九颗天体外观 | 配合 SCENE-015，距日顺序菜单和相邻切换，标注冥王星为矮行星。原无新增图层和轨迹面板。自转与图层部分由 UI-023 更新 | ui/portraits、ui/navigation | check-planets 菜单、全景拾取与近看 |
| UI-021 | 0.16 | 生效 | 土星视角找不到太阳，要求看清解体与近景交接 | 延续 UI-019，定位真实太阳，保持几何角径，加入取景动作和遮挡验证 | ui/saturn、camera/planet | check-saturn 太阳与遮挡 |
| UI-022 | 0.16.1 | 生效 | 天体选择面板移除整组编号卫星 | 细化 UI-014、UI-020。保留月球、天宫、火箭和全部卫星轨道，编号卫星继续支持画面点选与直达，近景连续切换见 UI-026 | features/orbit/fleet、ui/navigation | check-axis、check-planets、check-vehicles |
| UI-023 | 0.17.0 | 生效 | 九颗天体底部调自转，右侧独立开关自转轴、黄道面、环日轨道 | 扩展 UI-020，配合 CORE-016。保留 UI-005 三维直角和月份。倾斜轨道的近景标明平行参考 | features/planets/controls、ui/planet、layers/planet-guides | check-rotation、check-celestial、check-months |
| UI-024 | 0.18.0 | 生效 | 进入 VR 后能看到并操作退出按钮 | 配合 CORE-017，位置调整见 UI-028。右上角入口切换为退出，天体菜单展开时仍可用。面板退出与系统退出共用清理 | ui/navigation、layout、input/xr | check-xr、PICO 4 重复进出 |
| UI-025 | 方向提示 | 生效 | 移除地球望月中独立悬空的黄、蓝箭头 | 保留光线上的箭头、地轴几何和带锚点的教学标注，桌面和 VR 共用 | layers/environment、runtime/frame | check-celestial、地平线复核 |
| UI-026 | 卫星切换 | 生效 | 近景中可连续切换卫星 | 配合 CORE-019。在轨道控制条中切换相邻对象，面包屑不列出 35 颗教学卫星 | ui/orbit | check-vehicles、check-xr |
| UI-027 | 手机适配 | 生效 | 横竖屏触控界面，视角和图层默认收起 | 收纳状态不写入镜头、图层或时钟。保留天体选择、拖动、双指缩放和教学控制 | ui/mobile、ui/layout | check-mobile |
| UI-028 | VR 球面 | 生效 | 面板面向双眼中心，正前方留给天体 | 替代 UI-024 的平面定位，保留退出、双手交互和侧握召回。文字、玻璃、标注与命中共享球面 | ui/sphere、ui/glass、input/xr | check-xr、check-teaching、check-state |
| UI-029 | 手机触摸反馈 | 生效 | 点按控件时整屏短暂泛蓝 | 延续 UI-027。关闭全屏交互画布的浏览器点击高亮，保留控件选中态、拖动与捏合 | assets/index.html | check-mobile |
| UI-030 | 图层默认值 | 生效 | 首次进入时隐藏太阳光线 | 重置图层同样关闭辅助光线。保留手动开关及 UI-025 中的随光线箭头，太阳实体、受光和昼夜阴影不变 | runtime/state、layers/environment | check-celestial、check-mobile |
| UI-031 | 双语界面 | 生效 | 右上角切换英文和中文 | 默认英文，保留用户选择。切换不动相机、播放、图层、讲解和已打开的控件 | i18n、ui、rendering | check-language |
| UI-032 | [科学模型提案](SCIENCE-MODELS.md) | 部分生效 | 观察行星剖面和局部自然过程，按需调整条件 | 地球剖面见 UI-033，板块运动见 UI-035 和 UI-036，其他实验仍为提案。UI-012 仍生效 | ui/interior、ui/plates | 剖面遮挡、窗口命中、条件与运动操作隔离 |
| UI-033 | 地球内部 | 生效 | 调剖切角度、转动观察、查看各层信息 | 细化 UI-032、SCENE-022。地球图层增加第十行，保留原有九行编号。切口方向和观察方向分开，读数按层选择。剖面名称见 UI-034 | ui/interior、input/picking、ui/mobile | check-interior、check-state、check-mobile、check-xr |
| UI-034 | 地球标注 | 生效 | 「大洲大洋」更名「标注」，同时显示地球内部各层名称 | 扩展 UI-009 和 UI-033。地表名称与剖面引线共用原开关，独立于天体标记、选层读数和讲解。配合 TECH-013 | features/earth/controls、layers/interior、i18n | check-interior、check-language、check-mobile、check-xr |
| UI-035 | 板块运动 | 部分生效 | 从地球运动区打开可旋转的局部模型，入口顺序由 UI-036 更新 | 细化 UI-032。返回恢复原观察，方向与标注可分别隐藏。延续 UI-012，不开放预设菜单 | ui/plates、ui/layout | check-plates、check-mobile、check-xr |
| UI-036 | 先看全球再放大 | 生效 | 板块运动先展现整球，点击地理位置或拉近看局部 | 更新 UI-035。可退回全球，保留模式和时刻。全球位移放大，局部地形示意 | camera/plates、ui/plates | check-plates、check-mobile、check-xr |

## SCENE · 教学与天体拓展

| ID | 来源 | 状态 | 当时的诉求 | 演变原因及去向 | 当前落点 | 验收 |
|---|---|---|---|---|---|---|
| SCENE-001 | 0.8 基线 | 生效 | 解释昼夜 | 自转启动，阴影常驻 | earth.day | check-state |
| SCENE-002 | 0.8 基线 | 生效 | 解释四季，修正北极过热，全年拖动且有昼夜 | 分离气温与太阳高度，原先固定太阳的示意由 CORE-018 取代 | earth.seasons | check-state、check-celestial |
| SCENE-003 | 0.8 基线 | 部分生效 | 天宫俯瞰，卫星围绕地球 | 保留轨道，机位由 SCENE-010 替代 | earth.satellites | check-zoom |
| SCENE-004 | a9652b8 至 0.11 | 生效 | 真实月面，月球望地，观察双方盈亏 | 统一注册并加入月面专属讲解 | moon.day、moon.earth | check-moon |
| SCENE-005 | 0.8 基线及 f46b236 | 生效 | 从地球解释月牙、日食、月食 | 普通月相由观察几何形成，进入地影另讲 | earth.phases、earth.solar、earth.lunar | check-celestial |
| SCENE-006 | 08bf61c | 已取代 | 北京示例课与地表定位点 | UI-008 移除默认展示，保留可编程锚点 | annotation/anchors | check-teaching |
| SCENE-007 | 0.11 展望 | 计划 | 太阳近景与教学 | 已可选中太阳，近景未开放 | 待定义太阳资料与图层 | 近景与原太阳轴兼容 |
| SCENE-008 | 0.11 展望 | 部分生效 | 火星、木星、土星的独立观察与教学 | 土星见 SCENE-014，火星和木星的近景见 SCENE-015，独立课程仍待规划 | 各自建需求和天体目录 | 各自缩放轴与资源预算 |
| SCENE-009 | 初始方向 | 计划 | 黑洞及更深入的银河系教学 | 已有银河系示意全景，其他内容待定义 | 待研究模型 | 物理与教学边界评审 |
| SCENE-010 | 0.12 | 生效 | 单选天宫或任一教学卫星，近看三舱与飞行构型 | 替代 SCENE-003 的俯瞰入口，保留地球卫星轨道教学场景。示意轨道与停靠配置 | features/orbit、earth.satellites | check-vehicles、截图 |
| SCENE-011 | 0.12 展望 → 0.13 | 生效 | 火箭也作为地球子实体 | 复用 CORE-011。由预留扩展转为可选实体，分段任务见 SCENE-012、SCENE-013 | universe/catalog、features/rocket | check-rocket |
| SCENE-012 | 0.13 | 部分生效 | 从发射场升空，分级，分别演示落海与入轨开舱放星 | 双路线由 SCENE-013 取代。原版保留两种结局，修正原先用第一、第二宇宙速度命名的误解。亚轨道落海，圆轨道入轨，第二宇宙速度为逃逸参考 | motion/launch、features/rocket | 轨迹、分离、燃料、热量、落点、绕行一周 |
| SCENE-013 | 0.13.5 | 生效 | 按截图只保留第二个演示「入轨释放」 | 继承 SCENE-012 的分级与放星，移除亚轨道落海、路线选择和第一宇宙速度提示。第二宇宙速度只作逃逸参考 | motion/launch、features/rocket、ui/launch | check-rocket 六个时间节点、四档播放、重播和圆轨道闭合 |
| SCENE-014 | 0.14.0 | 生效 | 土星昼夜、环上投影、卫星解体成环，聚焦第四级星环中的最大碎块 | 承接 SCENE-008。演化归运动控制，潮汐解体标为假说。沿用 TECH-008，近景跟随模拟冰块，交互见 UI-019 | motion/saturn、features/saturn、camera/saturn | check-saturn 成环时序、投影像素与跨尺度导航 |
| SCENE-015 | 0.15.0 | 部分生效 | 做齐传统九颗天体静态近景，保留绕日轨道 | 承接 SCENE-008，保留地球和土星，新增其余七颗，共用行星相机、日心椭圆与细节裁剪。静态范围由 CORE-016、UI-023 扩展 | features/planets、motion/planets、camera/planet | check-planets 七颗天体、明暗像素、跨年与状态隔离 |
| SCENE-016 | 0.16 | 生效 | 原卫星逐层剥离，远景丝带过渡到局部碎块，土星使用贴图 | 细化 SCENE-014，分层破碎、云顶图、按像素交接，沿用 TECH-008。剥离方向由 SCENE-017 修正 | features/saturn、motion/saturn | check-saturn、分段回放 |
| SCENE-017 | 0.17.1 | 生效 | 近景碎块沿焦点轨道向前后散开，避免与尘粒流形成十字 | 细化 SCENE-016。壳片、碎冰和尘粒共用切向位移，先沿轨道展开，后扩展到内外环。调整放大窗与近景观察角度 | features/saturn、camera/planet、ui/saturn | check-saturn 分层渲染、俯视与侧视方向、反向回拖 |
| SCENE-018 | [科学模型提案](SCIENCE-MODELS.md) | 部分生效 | 观察行星内部结构与核心 | 扩展 SCENE-015。地球部分落地见 SCENE-022，其他天体与渐变边界仍在规划中 | features/earth/interior | 分层深度、物态、渐变边界和切面拾取 |
| SCENE-019 | [科学模型提案](SCIENCE-MODELS.md) | 已取代 | 演示板块运动如何影响火山形成 | 原拟讲俯冲带。按新要求取消火山成因，板块运动改由 SCENE-023 实现，配合 CORE-020、UI-032、TECH-011 | 拟用地球局部剖面 | 对照板速与位移，验证脱水、部分熔融和岩浆上升的空间关系 |
| SCENE-020 | [科学模型提案](SCIENCE-MODELS.md) | 计划 | 演示台风形成与发展受阻 | 配合 CORE-020、UI-032、TECH-011，采用理想化条件对照 | 拟用地球局部大气模型 | 同一扰动下比较不同切变，验证受阻分支与锚点 |
| SCENE-021 | [科学模型提案](SCIENCE-MODELS.md) | 计划 | 演示水循环中不同路径与储水量的关系 | 配合 CORE-020、UI-032、TECH-011，使用封闭系统收支 | 拟用地球局部流域模型 | 入渗与径流对照、储量非负、总量守恒、回拖复现 |
| SCENE-022 | 地球内部 | 生效 | 先观察地球内核 | 落实 SCENE-018 的地球部分。按代表半径展示地壳、地幔、液态外核、固态内核，配合 UI-033、TECH-012 | features/earth/interior、section | check-interior 的像素、深度、背面遮挡和返回检查 |
| SCENE-023 | 板块运动 | 生效 | 演示相对运动和地形变化，全球定位见 SCENE-024 | 替代 SCENE-019。大陆碰撞、张裂、沿边界错动，不涉及释水、岩浆和火山成因 | features/earth/plates、motion/plates | check-plates 验证三类位移、图像与时钟隔离 |
| SCENE-024 | 全球板块 | 生效 | 把地球上相邻板块的相对运动与山脉变化关联 | 补充 SCENE-023，先看印度与欧亚板块，再看局部隆起。三组案例各自定位，切换尺度不改进度 | features/earth/plates、motion/plates | check-plates 球面、进出局部、回拖 |

## TECH · 工程与性能

| ID | 来源 | 状态 | 当时的诉求 | 演变原因及去向 | 当前落点 | 验收 |
|---|---|---|---|---|---|---|
| TECH-001 | 18d295e 及 08bf61c | 部分生效 | Workspace 独立仓库，多人并行开发 | 保留按功能拆分，脚本拼接由 TECH-003 取代 | 仓库根目录 | npm test |
| TECH-002 | 08bf61c 至 0.11 | 生效 | 帧内采样、GPU 优先、延迟昂贵计算 | 风粒子、太阳光、玻璃用着色器，地名合批 | runtime/frame、rendering | 性能规范与实测 |
| TECH-003 | 0.11 | 生效 | 减少逐天体特判和隐式依赖 | 显式模块、场景发现、时钟独立，保留离线入口 | build.mjs、src/main.js | npm test |
| TECH-004 | 0.11 | 生效 | 后续 AI 能查清规范、决策和需求演变 | 根目录入口、分级文档和静态检查 | AGENTS、docs | npm run check |
| TECH-005 | 0.11 修复 | 生效 | 本机文件链接提示影像加载失败 | 浏览器文件来源隔离被旧测试启动参数掩盖，改用本地影像包，保留 HTTP 与单文件入口 | build.mjs、runtime/textures.js | 默认文件安全策略下打开地球、切换月球、复核 HTTP |
| TECH-006 | 0.12 | 生效 | 米级航天器与千米级地球连续取景 | 同一轨道锚点，近景相机相对坐标，按需构建和实例合批 | entities/orbit、features/orbit/hardware | check-vehicles、性能规范 |
| TECH-007 | 0.13 | 生效 | 按尺寸、距离与视场过滤不可见的天体和局部细节 | 用包围球投影直径控制提交和延迟构建，保留物理计算及独立标记。继承 TECH-006 | rendering/footprint、runtime/frame、layers/launch | check-rocket 和性能规范 |
| TECH-008 | 0.13.3 | 生效 | 不同机位重复出现先停后放大的问题，要求收敛到统一函数 | CORE-014、CORE-015 的体验要求保留。统一推进、转向与取景中心交接，新目标按目录自动纳入检查 | camera/travel.mjs、camera/approach.js、camera/zoom.js、universe/catalog.mjs | check-contracts 全目录四种步长、check-axis、check-zoom、check-moon、check-vehicles、check-rocket |
| TECH-009 | 0.16 | 生效 | 统一太阳系的位置、遮挡与提交 | 延续 TECH-007。所有焦点共用一组物理位置，按投影过滤网格，光源和标记独立处理 | rendering/solar-system、runtime/frame | check-celestial、check-planets、check-saturn |
| TECH-010 | 公开仓库 | 生效 | 英文首页与中文入口 | 两版 README 分别使用对应语言的五张应用实拍，保留使用说明和素材来源 | README、docs/screenshots | check-contracts |
| TECH-011 | [科学模型提案](SCIENCE-MODELS.md) | 部分生效 | 共用结构数据、按时间求值和固定步长计算的取样接口 | 承接 TECH-002、TECH-007、TECH-009。支持 CORE-020 和 SCENE-018 至 SCENE-021，保留单帧循环。板块部分见 CORE-021、TECH-014、TECH-015 | 拟接入 motion/models、runtime、layers | 多帧率同刻一致，资源有界，停用时无额外绘制 |
| TECH-012 | 地球内部 | 生效 | 按需显示地心剖切模型，保留天体物理遮挡 | 沿用 TECH-007、TECH-009。SCENE-022 和 UI-033 共用裁剪平面、分层数据与命中判断。独立于 TECH-011 的通用接口 | entities/earth、layers/interior、rendering/surface-labels | check-interior、离线单页与同条件性能测量 |
| TECH-013 | 地球标注 | 生效 | 标出剖面可见层级，避免引线穿过地表 | 延续 TECH-012 的射线判定，按 UI-034 合批提交四层文字、引线和端点 | layers/interior、rendering/section-labels | check-interior 检查三种角度、端点像素、背面隐藏和图集复用 |
| TECH-014 | 板块运动 | 生效 | 单帧循环内的局部三维模型 | 按 TECH-007 筛选后创建，按 CORE-021 的绝对时间驱动地形与读数，暂停复用离屏结果。部分实现 TECH-011 | layers/plates、features/earth/plates | check-plates、性能测量 |
| TECH-015 | 全球板块 | 生效 | 离线边界、教学位移和局部镜头衔接 | 沿用 TECH-014 缓存。球面与局部共用 CORE-021 时钟和分区名称，按需切换模型 | layers/plates、camera/plates | check-plates、性能测量 |

## 追加方法

复制相应分类的最后一行，使用下一空闲编号。来源填写版本或可追溯的提交，保留需求原意、动机、替代关系、实现落点和验收方法。多轮修改应让读者能从旧编号顺着去向找到当前规则。仅修实现缺陷时可引用已有编号，在提交说明补充复现和测试。编号冲突时在合并前重新分配并同步引用。
