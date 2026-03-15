// ================================================================
// TECH TREE DATA  v1.0  · TRISOLARIS
// 三主线各100节点，选一专精，互不共存
// 节点效果下一年年初生效，BE结局条件满足自动触发但游戏继续
// ================================================================

// ── 花费曲线（阶段型）──────────────────────────────────────────
const TIER_COST = {
  1:10, 2:10, 3:10,
  4:25, 5:25, 6:25,
  7:50, 8:50, 9:50,
  10:100, 11:100, 12:100,
  13:150, 14:150, 15:200,
};

// ── 节点效果键名 → main.js 变量映射 ────────────────────────────
// tempMaxBonus         叠加到 TEMP_ABSOLUTE_MAX
// tempMinBonus         叠加到 TEMP_ABSOLUTE_MIN（负值=降低死亡下限）
// tempRangeBonus       getTempLimits() max+X, min-X
// atmosRecoveryMult    大气层恢复速度倍率
// atmosErosionMult     大气层侵蚀速度倍率（<1=减缓）
// collapseThreshBonus  getCollapseThreshold() 加减（负=更难崩溃）
// popGrowthMult        baseGrowth 倍率
// popReviveOnce        人口归零时自动复活到该值(%)，只触发一次
// dehydRateMult        actualDehydrate 追随 theoryDehydrate 速度倍率
// radDamageMult        radStress 倍率（<1=减伤）
// tidalDamageMult      tidalStress 倍率
// undergroundCap       undergroundCityBonus 上限覆盖
// skillPointMult       本线每年技能点收益倍率
// predAccuracyBonus    预测精度加成（科学线专用）
// divineWillMult       神意值变化速度倍率（信仰线专用）
// entropyDecayBonus    熵值每年自然衰减量（虚空线专用）
// entropyGainMult      人口/事件导致熵值增加的倍率（<1=更难暴露）
// SPECIAL              字符串，引擎单独处理的特殊逻辑

// ================================================================
// 🔬 科学线 SCIENCE · 寂静的春天 · 克苏鲁式
// 技能点：populationReal × 0.08 × civLevel × (STABLE?1.5:0.6)
// 核心变量：predictionAccuracy (0~100)
// BE「干净的世界」：atmosphere≥0.95 && radiation≤0.05 && year≥150
// ================================================================
const SCIENCE_NODES = [

  // ── 主干 BACKBONE ─────────────────────────────────────────────
  {
    id:'sci_b01', branch:'SCIENCE', sub:'BACKBONE', tier:1, cost:10,
    requires:[],
    effect:{ tempRangeBonus:15 },
    name:'气象观测网', nameEn:'Meteorological Grid',
    desc:'散布全球的传感器阵列开始记录三太阳的辐射曲线。数据很美。科学家们第一次感到不安——不是因为数据混乱，而是因为它过于规整。'
  },
  {
    id:'sci_b02', branch:'SCIENCE', sub:'BACKBONE', tier:2, cost:10,
    requires:['sci_b01'],
    effect:{ predAccuracyBonus:10 },
    name:'轨道力学研究所', nameEn:'Orbital Mechanics Institute',
    desc:'三百名数学家住进了同一栋楼。六个月后，其中九人申请调离，理由相同：反复做同一个梦。没有人记录梦的内容。研究继续。'
  },
  {
    id:'sci_b03', branch:'SCIENCE', sub:'BACKBONE', tier:3, cost:10,
    requires:['sci_b02'],
    effect:{ atmosErosionMult:0.7 },
    name:'行星工程学院', nameEn:'Planetary Engineering Academy',
    desc:'第一批学生毕业时，院长在典礼上说："我们不是在学习如何改造世界，我们在学习如何向世界道歉。"没有人明白他的意思。五年后，所有人都明白了。'
  },
  {
    id:'sci_b04', branch:'SCIENCE', sub:'BACKBONE', tier:4, cost:25,
    requires:['sci_b03'],
    effect:{ predAccuracyBonus:15, skillPointMult:1.2 },
    name:'数据整合中枢', nameEn:'Data Integration Nexus',
    desc:'所有传感器的数据流汇入同一个算法。第一天运行时系统输出了一行无人能解释的警告，然后自动删除了。工程师们决定不追究这件事。'
  },
  {
    id:'sci_b05', branch:'SCIENCE', sub:'BACKBONE', tier:5, cost:25,
    requires:['sci_b04'],
    effect:{ radDamageMult:0.6 },
    name:'辐射屏蔽工程', nameEn:'Radiation Shield Program',
    desc:'新型材料能阻挡98%的有害辐射。测试工人健康报告一切正常。唯一异常是：测试组成员三个月后集体失去了做梦的能力。报告将此归类为"无关联偶发事件"。'
  },
  {
    id:'sci_b06', branch:'SCIENCE', sub:'BACKBONE', tier:6, cost:25,
    requires:['sci_b05'],
    effect:{ tidalDamageMult:0.65, undergroundCap:1.8 },
    name:'深地质稳定计划', nameEn:'Deep Geology Stabilization',
    desc:'在地壳深处注入稳定剂。地震减少了，潮汐应力下降了。一位地质学家在退休前写道："我们塞住了星球的呼吸孔。它现在很安静。安静得像一具标本。"'
  },
  {
    id:'sci_b07', branch:'SCIENCE', sub:'BACKBONE', tier:7, cost:50,
    requires:['sci_b06'],
    effect:{ atmosRecoveryMult:2.5, tempRangeBonus:20 },
    beContrib:true,
    name:'大气层再造框架', nameEn:'Atmospheric Recomposition',
    desc:'将大气成分精确调配至理论最优值。鸟类迁徙路线在同年发生了不明原因的偏移。研究员提交了关联性报告，上级批注"证据不足"后归档。报告从未再被提起。'
  },
  {
    id:'sci_b08', branch:'SCIENCE', sub:'BACKBONE', tier:8, cost:50,
    requires:['sci_b07'],
    effect:{ radDamageMult:0.2, atmosErosionMult:0.3 },
    beContrib:true,
    name:'零辐射协议', nameEn:'Zero-Radiation Protocol',
    desc:'辐射监测仪的数值开始趋近于零。城市里的植物长势异常茂盛，颜色深得不自然。没有人觉得这有什么问题——事实上，没有人觉得任何事情有问题了。'
  },
  {
    id:'sci_b09', branch:'SCIENCE', sub:'BACKBONE', tier:9, cost:50,
    requires:['sci_b08'],
    effect:{ tempMaxBonus:120, tempMinBonus:-80, tempRangeBonus:40 },
    beContrib:true,
    name:'温度锁定系统', nameEn:'Thermal Equilibrium Lock',
    desc:'行星温度被锁定在舒适区间。技术报告措辞精准：偏差±2K，历史最优。撰写报告的工程师在提交后当天申请了长期休假，在假期期间没有联系任何人。'
  },
  {
    id:'sci_b10', branch:'SCIENCE', sub:'BACKBONE', tier:10, cost:100,
    requires:['sci_b09'],
    effect:{ SPECIAL:'abyss_protocol_unlock' },
    beContrib:true,
    name:'深渊计划总部', nameEn:'Abyss Initiative HQ',
    desc:'最高机密设施，位于地下三千米。进入过的人出来后都说"一切正常"。没有人进去过两次。外部观察者注意到：进入前后，这些人的笑容完全相同——不是相似，是完全相同。'
  },

  // ── 支线A 物质科学 MATERIAL（改造环境，前置 sci_b03）──────────
  {
    id:'sci_ma01', branch:'SCIENCE', sub:'MATERIAL', tier:1, cost:10,
    requires:['sci_b03'],
    effect:{ tempRangeBonus:10 },
    name:'合金冶炼革命', nameEn:'Alloy Metallurgy Revolution',
    desc:'新合金能在900K高温下保持结构完整。冶炼厂工人的离职率在同期下降了——不是因为待遇改善，而是因为他们不再提出申请。'
  },
  {
    id:'sci_ma02', branch:'SCIENCE', sub:'MATERIAL', tier:2, cost:10,
    requires:['sci_ma01'],
    effect:{ atmosRecoveryMult:1.8 },
    name:'纳米大气修复剂', nameEn:'Nano Atmospheric Repair',
    desc:'数以亿计的纳米颗粒被释放入大气层。它们按照程序工作，精确、沉默、不知疲倦。大气数据显著改善。没有人知道纳米颗粒在完成任务后去了哪里。'
  },
  {
    id:'sci_ma03', branch:'SCIENCE', sub:'MATERIAL', tier:3, cost:10,
    requires:['sci_ma02'],
    effect:{ tempMaxBonus:60 },
    name:'地表热反射网格', nameEn:'Surface Thermal Grid',
    desc:'覆盖大陆表面的反射涂层将多余热量折返太空。夜晚的星空开始显得比以前更暗。天文学家们讨论了很久，最终将结论写成一份报告，然后集体决定不发表它。'
  },
  {
    id:'sci_ma04', branch:'SCIENCE', sub:'MATERIAL', tier:4, cost:25,
    requires:['sci_ma03'],
    effect:{ tempRangeBonus:15, tidalDamageMult:0.75 },
    name:'深海热能存储库', nameEn:'Deep Ocean Thermal Sink',
    desc:'将极端热量泵入深海储存。深海生物的行为出现了某种同步性——不同物种、不同地点，在相同时刻做出相同动作。海洋学家称之为"数据噪声"。'
  },
  {
    id:'sci_ma05', branch:'SCIENCE', sub:'MATERIAL', tier:5, cost:25,
    requires:['sci_ma04'],
    effect:{ radDamageMult:0.5 },
    name:'磁场强化工程', nameEn:'Magnetosphere Enhancement',
    desc:'极光变得异常频繁且色彩单一——只有白色。物理学家们说这在理论上不可能，然后测量了三遍数据，然后停止了讨论。'
  },
  {
    id:'sci_ma06', branch:'SCIENCE', sub:'MATERIAL', tier:6, cost:25,
    requires:['sci_ma05'],
    effect:{ tempMinBonus:-60, popGrowthMult:1.3 },
    penalty:{ skillPointMult:0.9 },
    name:'核聚变供暖网络', nameEn:'Fusion Heating Grid',
    desc:'聚变反应堆为地下城市供暖。运营工程师轮班表显示出一个异常：没有人在夜班结束后记录任何异常事件，哪怕是例行的设备响声。'
  },
  {
    id:'sci_ma07', branch:'SCIENCE', sub:'MATERIAL', tier:7, cost:50,
    requires:['sci_ma06'],
    effect:{ atmosRecoveryMult:2.0, atmosErosionMult:0.4 },
    beContrib:true,
    name:'大气成分精准控制', nameEn:'Atmospheric Composition Control',
    desc:'大气成分可以像调音台一样精确操控。氧气比例提升了3%。三个月后，全球记录到一个现象：人们的呼吸变得更浅了，但血氧水平反而更高。没有人找到解释，也没有人觉得需要找。'
  },
  {
    id:'sci_ma08', branch:'SCIENCE', sub:'MATERIAL', tier:8, cost:50,
    requires:['sci_ma07'],
    effect:{ tempMaxBonus:80, tempRangeBonus:25 },
    beContrib:true,
    name:'行星反照率改造', nameEn:'Albedo Modification Program',
    desc:'从轨道上看，行星变得更白了——像一颗煮熟的眼球。地面上的人不知道这件事。地面上的人很少抬头看天了。'
  },
  {
    id:'sci_ma09', branch:'SCIENCE', sub:'MATERIAL', tier:9, cost:50,
    requires:['sci_ma08'],
    effect:{ radDamageMult:0.1, atmosErosionMult:0.15 },
    beContrib:true,
    name:'戴森球原型环', nameEn:'Dyson Ring Prototype',
    desc:'第一段戴森结构在轨道上展开。施工队在完成最后一块拼接后集体沉默了整整一分钟。事后问起来，他们说什么都不记得了。任务日志显示那一分钟完全空白。'
  },
  {
    id:'sci_ma10', branch:'SCIENCE', sub:'MATERIAL', tier:10, cost:100,
    requires:['sci_ma09'],
    effect:{ SPECIAL:'orbital_nudge_unlock' },
    beContrib:true,
    name:'轨道推进器阵列', nameEn:'Orbital Propulsion Array',
    desc:'理论上可以微调行星轨道了。第一次启动测试后，所有参与工程师在同一天提交了退休申请。他们给出的理由各不相同，但措辞的节奏完全一致，像是同一个人用不同的词写的。'
  },

  // 物质科学 隐藏节点（轨道推进器 + year≥100）
  {
    id:'sci_ma_h01', branch:'SCIENCE', sub:'MATERIAL', tier:11, cost:100,
    requires:['sci_ma10'], unlockCondition:{ minYear:100 },
    effect:{ SPECIAL:'orbit_stabilize_10yr' }, beContrib:true,
    name:'静止轨道协议', nameEn:'Geostationary Protocol',
    desc:'行星轨道被锁定在一个"最优解"上。三太阳的引力方程从此变成了有解的。数学上，这意味着未来是可以预测的。这个发现没有引起任何庆祝。'
  },
  {
    id:'sci_ma_h02', branch:'SCIENCE', sub:'MATERIAL', tier:12, cost:100,
    requires:['sci_ma_h01'], unlockCondition:{ minYear:120 },
    effect:{ tempMaxBonus:200, SPECIAL:'sun_lum_reduce_01' }, beContrib:true,
    name:'恒星冷却注射', nameEn:'Stellar Cooling Injection',
    desc:'向最近的恒星注射冷却物质。太阳变暗了0.1%。文明欢呼。没有人记录这一天恒星表面短暂出现的那个图案——它持续了三秒，然后消散，像是某种回应。'
  },
  {
    id:'sci_ma_h03', branch:'SCIENCE', sub:'MATERIAL', tier:13, cost:150,
    requires:['sci_ma_h02'], unlockCondition:{ minYear:140 },
    effect:{ tidalDamageMult:0.3, tempMinBonus:-120 }, beContrib:true,
    name:'行星地核激活', nameEn:'Planetary Core Activation',
    desc:'重新激活星球内部热核。地质传感器同时记录到一个规律性的次声波脉冲，频率与成年人的心跳完全相同。传感器已被校准三次。数据没有改变。'
  },
  {
    id:'sci_ma_h04', branch:'SCIENCE', sub:'MATERIAL', tier:14, cost:150,
    requires:['sci_ma_h03'], unlockCondition:{ minYear:160 },
    effect:{ atmosRecoveryMult:5.0, SPECIAL:'atmos_self_repair' }, beContrib:true,
    name:'完全自动化大气', nameEn:'Autonomous Atmosphere',
    desc:'大气层开始自我修复，不再需要人工干预。监控室的工程师们失业了。他们说感到轻松。他们说感到轻松的方式也完全相同，像一个预设好的短语。'
  },
  {
    id:'sci_ma_h05', branch:'SCIENCE', sub:'MATERIAL', tier:15, cost:200,
    requires:['sci_ma_h04'], unlockCondition:{ minYear:180, atmosMin:0.92 },
    effect:{ SPECIAL:'be_trigger_science' }, beContrib:true,
    name:'完美世界协议', nameEn:'Perfect World Protocol',
    desc:'最后一个参数归位。辐射：零。温度：完美。一名研究员在日志里写下最后一行字："我们做到了。"她的字迹工整，没有感叹号，没有多余的标点，就像一份设备验收报告。'
  },

  // ── 支线B 生命科学 BIOTECH（改造人类，前置 sci_b03）──────────
  {
    id:'sci_bt01', branch:'SCIENCE', sub:'BIOTECH', tier:1, cost:10,
    requires:['sci_b03'],
    effect:{ tempRangeBonus:12 },
    name:'极端温度适应研究', nameEn:'Extreme Temp Adaptation',
    desc:'筛选出能在极端温度下存活的基因变体。志愿者在高温舱里待了八小时，走出来时说"感觉不错"。研究员注意到他们的瞳孔大小改变了。没有写入报告。'
  },
  {
    id:'sci_bt02', branch:'SCIENCE', sub:'BIOTECH', tier:2, cost:10,
    requires:['sci_bt01'],
    effect:{ popGrowthMult:1.2, dehydRateMult:1.3 },
    name:'代谢调节药物', nameEn:'Metabolic Regulator',
    desc:'服用后基础代谢率可以精确调节。副作用一栏写着"轻微情绪平稳化"。"轻微"这个词在后续版本的说明书中被删除了。'
  },
  {
    id:'sci_bt03', branch:'SCIENCE', sub:'BIOTECH', tier:3, cost:10,
    requires:['sci_bt02'],
    effect:{ radDamageMult:0.55 },
    name:'耐辐射基因编辑', nameEn:'Radiation-Resistant Gene Edit',
    desc:'修改DNA修复机制，使细胞在辐射损伤后能更快自愈。第三代接受改造的儿童出生时没有哭声。医生说这是正常变异。儿童看起来健康，也很安静。'
  },
  {
    id:'sci_bt04', branch:'SCIENCE', sub:'BIOTECH', tier:4, cost:25,
    requires:['sci_bt03'],
    effect:{ collapseThreshBonus:-12, popGrowthMult:1.15 },
    name:'神经韧性强化', nameEn:'Neural Resilience Enhancement',
    desc:'强化神经系统对极端压力的耐受性。测试对象在高压模拟环境中表现优异：没有恐慌，没有崩溃，没有求救。也没有任何人提出过终止测试的请求。'
  },
  {
    id:'sci_bt05', branch:'SCIENCE', sub:'BIOTECH', tier:5, cost:25,
    requires:['sci_bt04'],
    effect:{ SPECIAL:'emergency_dormancy_unlock' },
    name:'休眠基因激活', nameEn:'Dormancy Gene Activation',
    desc:'激活远古休眠基因，使人体可以主动进入低代谢状态。第一批休眠者在醒来后说感觉"像睡了一觉"。研究员记录到一个细节：所有人醒来的第一句话，词序完全相同。'
  },
  {
    id:'sci_bt06', branch:'SCIENCE', sub:'BIOTECH', tier:6, cost:25,
    requires:['sci_bt05'],
    effect:{ popReviveOnce:18, popGrowthMult:1.25 },
    name:'克隆储备库', nameEn:'Clone Reserve Bank',
    desc:'储存完整基因组样本，可在文明几近灭绝时紧急复苏。第一批克隆体健康，能完整表达情绪。唯一奇怪的是：他们彼此之间从不发生争执。'
  },
  {
    id:'sci_bt07', branch:'SCIENCE', sub:'BIOTECH', tier:7, cost:50,
    requires:['sci_bt06'],
    effect:{ collapseThreshBonus:-20, SPECIAL:'social_panic_immune' },
    penalty:{ SPECIAL:'emotion_flat_start' },
    beContrib:true,
    name:'情绪稳定素', nameEn:'Emotional Stabilizer Compound',
    desc:'一种空气传播的化学物质，能大幅降低群体性恐慌。被批准用于混乱纪元期间的城市供气系统。批准文件签署于一个异常平静的会议，与会者没有任何异议。'
  },
  {
    id:'sci_bt08', branch:'SCIENCE', sub:'BIOTECH', tier:8, cost:50,
    requires:['sci_bt07'],
    effect:{ tempMaxBonus:100, tempMinBonus:-100 },
    beContrib:true,
    name:'后人类体温调节', nameEn:'Post-Human Thermoregulation',
    desc:'改造后的人体可以在更宽的温度范围内维持正常运作。死于温度极值的案例归零了。医院的急诊室开始显得空旷。空旷的地方越来越多。'
  },
  {
    id:'sci_bt09', branch:'SCIENCE', sub:'BIOTECH', tier:9, cost:50,
    requires:['sci_bt08'],
    effect:{ SPECIAL:'extinction_shield' },
    beContrib:true,
    name:'全物种基因档案', nameEn:'Total Species Gene Archive',
    desc:'所有已知物种的完整基因组被数字化存档。生物学家在归档完成后集体休了很长的假。他们回来后工作质量没有下降，只是笑的时候少了。'
  },
  {
    id:'sci_bt10', branch:'SCIENCE', sub:'BIOTECH', tier:10, cost:100,
    requires:['sci_bt09'],
    effect:{ SPECIAL:'temp_death_immune', popGrowthMult:0.6 },
    penalty:{ SPECIAL:'no_positive_pop_events' },
    beContrib:true,
    name:'后人类协议', nameEn:'Post-Human Protocol',
    desc:'人类不再能被温度直接杀死。颁奖典礼在一个标准礼堂里举行，与会者鼓掌，鼓掌的节奏完全一致。录像回放时，工作人员发现所有人的表情都一样——不是相似，是一样。'
  },

  // 生命科学 隐藏节点（后人类协议 + year≥120）
  {
    id:'sci_bt_h01', branch:'SCIENCE', sub:'BIOTECH', tier:11, cost:100,
    requires:['sci_bt10'], unlockCondition:{ minYear:120 },
    effect:{ predAccuracyBonus:20, collapseThreshBonus:-15 }, beContrib:true,
    name:'集体记忆共享网络', nameEn:'Collective Memory Network',
    desc:'神经接口将所有人连接成一个松散的信息网络。知识共享效率提升了400%。文化多样性指标在同期下降了……研究员删除了后半句，提交了前半句。'
  },
  {
    id:'sci_bt_h02', branch:'SCIENCE', sub:'BIOTECH', tier:12, cost:100,
    requires:['sci_bt_h01'], unlockCondition:{ minYear:140 },
    effect:{ collapseThreshBonus:-25, SPECIAL:'zero_social_stress' }, beContrib:true,
    name:'情绪手术', nameEn:'Emotional Neurosurgery',
    desc:'精准切除引发社会不稳定的情绪回路。手术自愿，但等待名单很长。术后满意度调查结果：100%满意。调查由术后人员自己填写。'
  },
  {
    id:'sci_bt_h03', branch:'SCIENCE', sub:'BIOTECH', tier:13, cost:150,
    requires:['sci_bt_h02'], unlockCondition:{ minYear:160 },
    effect:{ radDamageMult:0.05, tidalDamageMult:0.2 }, beContrib:true,
    name:'无痛感物种改造', nameEn:'Painless Species Mod',
    desc:'移除痛感神经通路。灾难发生时，没有尖叫，没有逃跑，只有沉稳的、有序的应急响应。死亡率下降了。恐惧消失了。文明继续。'
  },
  {
    id:'sci_bt_h04', branch:'SCIENCE', sub:'BIOTECH', tier:14, cost:150,
    requires:['sci_bt_h03'], unlockCondition:{ minYear:170 },
    effect:{ popGrowthMult:1.5, skillPointMult:1.4 },
    penalty:{ SPECIAL:'be_progress_accelerate' }, beContrib:true,
    name:'无意识高效人口', nameEn:'Optimized Population',
    desc:'人口效率达到理论最优。每个人都在做最适合自己的事情。没有人做出意料之外的决定。没有人做出任何人意料之外的事情。这很好。'
  },
  {
    id:'sci_bt_h05', branch:'SCIENCE', sub:'BIOTECH', tier:15, cost:200,
    requires:['sci_bt_h04'], unlockCondition:{ minYear:185, radMax:0.08 },
    effect:{ SPECIAL:'be_trigger_science' }, beContrib:true,
    name:'情感清零计划', nameEn:'Affective Nullification',
    desc:'最后一项干预措施部署完成。幸福指数不再被测量，因为没有基准可以比较。有人在某面墙上划了一道痕迹，没有人知道原因，包括划痕的人。'
  },

  // ── 融合节点 CONVERGENCE（物质tier≥7 AND 生命tier≥7）──────────
  {
    id:'sci_cv01', branch:'SCIENCE', sub:'CONVERGENCE', tier:8, cost:50,
    requires:['sci_ma07','sci_bt07'],
    effect:{ tempRangeBonus:30, radDamageMult:0.3 }, beContrib:true,
    name:'人机环境同步', nameEn:'Bio-Environment Sync',
    desc:'改造后的人体与改造后的环境开始相互适应。边界变得模糊。研究员在报告里第一次使用了"共生"这个词，随即划掉，改成了"协同优化"。'
  },
  {
    id:'sci_cv02', branch:'SCIENCE', sub:'CONVERGENCE', tier:9, cost:50,
    requires:['sci_cv01'],
    effect:{ atmosRecoveryMult:3.0, popGrowthMult:1.2, radDamageMult:0.15 }, beContrib:true,
    name:'星球级体内平衡', nameEn:'Planetary Homeostasis',
    desc:'行星与文明作为单一系统运作。输入扰动，系统自动补偿。没有灾难，没有意外，没有惊喜。一切运转完美，像一台上好发条的钟。'
  },
  {
    id:'sci_cv03', branch:'SCIENCE', sub:'CONVERGENCE', tier:10, cost:100,
    requires:['sci_cv02'],
    effect:{ SPECIAL:'be_accelerate_all' }, beContrib:true,
    name:'终态方程', nameEn:'Terminal Equation',
    desc:'科学家们推导出了文明演化的终态方程。方程有解，解是唯一的。他们将解写在黑板上，对视了三秒，然后一起去食堂吃午饭。没有人拍照留念。'
  },
];

// ================================================================
// 🔮 信仰线 FAITH · 无神神权 · 古希腊美学
// 技能点：populationReal × 0.08 × civLevel × (CHAOS?1.5:0.8)
// 核心变量：divineWill(0~100), magicPotency(1.0→0), theocracyLevel(0~100)
// BE「最后的神谕」：magicPotency≤0.1 && theocracy≥90 && year≥120
// ================================================================
const FAITH_NODES = [

  // ── 主干 BACKBONE ─────────────────────────────────────────────
  {
    id:'fth_b01', branch:'FAITH', sub:'BACKBONE', tier:1, cost:10,
    requires:[],
    effect:{ collapseThreshBonus:-10, divineWillMult:1.2 },
    name:'太阳崇拜教团', nameEn:'Solar Cult Foundation',
    desc:'没有神。只有仪式。仪式足够了——人们需要的从来不是神，而是一个可以一起低头的理由。教团的第一批信徒在入教时都哭了。没有人知道他们在哭什么。'
  },
  {
    id:'fth_b02', branch:'FAITH', sub:'BACKBONE', tier:2, cost:10,
    requires:['fth_b01'],
    effect:{ SPECIAL:'oracle_preview_unlock' },
    name:'先知选拔制度', nameEn:'Oracle Selection System',
    desc:'先知不是天生的，是筛选出来的。筛选标准保密。入选者在宣誓仪式后的第一件事是把筛选标准的记忆丢掉。这是制度的一部分。'
  },
  {
    id:'fth_b03', branch:'FAITH', sub:'BACKBONE', tier:3, cost:10,
    requires:['fth_b02'],
    effect:{ collapseThreshBonus:-8, SPECIAL:'magic_potency_track_start' },
    name:'魔法律法编纂', nameEn:'Arcane Law Codification',
    desc:'魔法第一次被写进法典。最后一条律法规定：任何不在法典内的魔法现象一律视为幻觉。'
  },
  {
    id:'fth_b04', branch:'FAITH', sub:'BACKBONE', tier:4, cost:25,
    requires:['fth_b03'],
    effect:{ popGrowthMult:1.3, collapseThreshBonus:-10 },
    name:'神殿城市规划', nameEn:'Temple City Planning',
    desc:'城市以神殿为中心向外辐射，每座建筑的高度都不得超过主神殿。建筑师们说这是美学考量。信徒们说这是神意。效果相同。'
  },
  {
    id:'fth_b05', branch:'FAITH', sub:'BACKBONE', tier:5, cost:25,
    requires:['fth_b04'],
    effect:{ tidalDamageMult:0.6, radDamageMult:0.6 },
    penalty:{ SPECIAL:'magic_potency_decay_start' },
    name:'魔法军事化', nameEn:'Arcane Militarization',
    desc:'魔法被纳入军事体系，用于灾害防御。训练有素的施法者排成方阵对抗太阳风暴。老一辈魔法学者私下说：魔法变了。它更强了，也更……空了。'
  },
  {
    id:'fth_b06', branch:'FAITH', sub:'BACKBONE', tier:6, cost:25,
    requires:['fth_b05'],
    effect:{ SPECIAL:'era_preview_3yr', collapseThreshBonus:-12 },
    name:'先知议会', nameEn:'Council of Oracles',
    desc:'十二位先知组成最高议会。他们偶尔会在会议室里长时间沉默，然后给出一致的结论。没有人知道他们在沉默中看到了什么。没有人问。'
  },
  {
    id:'fth_b07', branch:'FAITH', sub:'BACKBONE', tier:7, cost:50,
    requires:['fth_b06'],
    effect:{ collapseThreshBonus:-20, dehydRateMult:1.4, skillPointMult:1.3 },
    beContrib:true,
    name:'神权国家体制', nameEn:'Theocratic State System',
    desc:'神权成为唯一合法的权力来源。反对声音不是被压制——压制还需要力气，反对声音是被包容的，被微笑着聆听，然后被礼貌地归类为"心智未开"。这更有效。'
  },
  {
    id:'fth_b08', branch:'FAITH', sub:'BACKBONE', tier:8, cost:50,
    requires:['fth_b07'],
    effect:{ popGrowthMult:1.4, SPECIAL:'chaos_stability_bonus' },
    penalty:{ SPECIAL:'magic_potency_decay_accelerate' },
    beContrib:true,
    name:'仪式工业化', nameEn:'Ritual Industrialization',
    desc:'祭祀仪式被精确计时、标准化执行、大规模复制。老先知们说魔法的感觉像流水一样慢慢漏走了，但数据显示社会稳定性空前高涨。数据是对的。'
  },
  {
    id:'fth_b09', branch:'FAITH', sub:'BACKBONE', tier:9, cost:50,
    requires:['fth_b08'],
    effect:{ dehydRateMult:1.6, collapseThreshBonus:-15 },
    beContrib:true,
    name:'神谕广播网络', nameEn:'Oracle Broadcast Network',
    desc:'先知的声音通过扩音系统传遍每座城市。三年后，开场白成了最常用的日常问候语，取代了所有其他打招呼的方式。'
  },
  {
    id:'fth_b10', branch:'FAITH', sub:'BACKBONE', tier:10, cost:100,
    requires:['fth_b09'],
    effect:{ SPECIAL:'theocracy_max_unlock', collapseThreshBonus:-30 },
    beContrib:true,
    name:'神权永续宣言', nameEn:'Eternal Theocracy Decree',
    desc:'宣言由最后一位具有真正魔力的先知在弥留之际签署。他在签字前看着笔沉默了很久。没有人知道他想说什么。他什么也没说。他的继任者是一位优秀的行政官员。'
  },

  // ── 支线A 光明派 SOLARIS（崇拜热与魔法之火）────────────────────
  {
    id:'fth_sa01', branch:'FAITH', sub:'SOLARIS', tier:1, cost:10,
    requires:['fth_b03'],
    effect:{ tempMinBonus:-30, divineWillMult:1.3 },
    name:'圣火祭坛', nameEn:'Sacred Flame Altar',
    desc:'每座城市建立永不熄灭的圣火。信徒们说靠近圣火时感到"被看见"。没有人解释这是什么感觉。没有人觉得需要解释。'
  },
  {
    id:'fth_sa02', branch:'FAITH', sub:'SOLARIS', tier:2, cost:10,
    requires:['fth_sa01'],
    effect:{ popGrowthMult:1.4, collapseThreshBonus:-8 },
    name:'热血狂信徒团', nameEn:'Fervent Believers Corps',
    desc:'在混乱纪元，当大多数人恐惧时，狂信徒逆向行走，认为灾难是神的召唤。人口损失在此期间异常低。研究者将其归因为"信念提供心理韧性"。信徒们有不同的解释。'
  },
  {
    id:'fth_sa03', branch:'FAITH', sub:'SOLARIS', tier:3, cost:10,
    requires:['fth_sa02'],
    effect:{ radDamageMult:0.65, tempMaxBonus:50 },
    name:'魔法熔炉技术', nameEn:'Arcane Furnace Technology',
    desc:'用魔法强化冶炼技术。产出的金属带有轻微的暖光，在黑暗中可见。工人说握在手里有一种"被握住"的感觉，方向相反。没有人追究这句话的意思。'
  },
  {
    id:'fth_sa04', branch:'FAITH', sub:'SOLARIS', tier:4, cost:25,
    requires:['fth_sa03'],
    effect:{ radDamageMult:0.4, divineWillMult:1.4 },
    name:'太阳辐射转化仪式', nameEn:'Solar Radiation Ritual',
    desc:'先知们在辐射峰值期举行仪式，将有害辐射"转化为神的注视"。辐射损伤在仪式期间确实下降了。物理学家们有三种互相矛盾的解释。信徒有一种。'
  },
  {
    id:'fth_sa05', branch:'FAITH', sub:'SOLARIS', tier:5, cost:25,
    requires:['fth_sa04'],
    effect:{ SPECIAL:'chaos_early_warning_2yr' },
    name:'火焰预言学', nameEn:'Pyromantic Prophecy',
    desc:'通过观察圣火的燃烧方式预判气候变化。准确率在统计上显著高于随机，更高于大多数气象模型。气象学家拒绝评论这件事。'
  },
  {
    id:'fth_sa06', branch:'FAITH', sub:'SOLARIS', tier:6, cost:25,
    requires:['fth_sa05'],
    effect:{ tempMinBonus:-70, popGrowthMult:1.3 },
    penalty:{ SPECIAL:'magic_potency_decay_fast' },
    name:'魔法供暖网络', nameEn:'Arcane Heating Grid',
    desc:'用魔法为城市供暖。使用魔法的先知们在供暖季结束后会有一段时期无法施法。他们说感觉像"被抽空了"。每年如此。每年他们都回来了。到目前为止。'
  },
  {
    id:'fth_sa07', branch:'FAITH', sub:'SOLARIS', tier:7, cost:50,
    requires:['fth_sa06'],
    effect:{ tempMaxBonus:90, SPECIAL:'heatwave_half_damage' },
    beContrib:true,
    name:'神圣热浪庇护', nameEn:'Sacred Heatwave Sanctuary',
    desc:'在极端高温期，神殿开放为庇护所，魔法结界降低内部温度。神殿内外温差有时超过200K。信徒们排队进入，秩序井然，没有恐慌，没有推挤。非信徒不在队列里。'
  },
  {
    id:'fth_sa08', branch:'FAITH', sub:'SOLARIS', tier:8, cost:50,
    requires:['fth_sa07'],
    effect:{ radDamageMult:0.2, atmosRecoveryMult:1.5 },
    beContrib:true,
    name:'太阳馈赠转化炉', nameEn:'Solar Gift Converter',
    desc:'辐射被转化为可用能量，通过魔法储存在神圣容器里。容器发出淡金色的光。没有人能解释为什么靠近它们时会感到平静。'
  },
  {
    id:'fth_sa09', branch:'FAITH', sub:'SOLARIS', tier:9, cost:50,
    requires:['fth_sa08'],
    effect:{ collapseThreshBonus:-25, SPECIAL:'purge_negative_events' },
    penalty:{ SPECIAL:'magic_potency_decay_critical' },
    beContrib:true,
    name:'火焰审判仪式', nameEn:'Flame Judgment Ritual',
    desc:'用魔法之火"净化"社会不稳定因素。这个仪式从不失败。参与过的人事后都说感到"清净"。被净化的区域之后极少再出现社会动荡。极少。'
  },
  {
    id:'fth_sa10', branch:'FAITH', sub:'SOLARIS', tier:10, cost:100,
    requires:['fth_sa09'],
    effect:{ SPECIAL:'be_trigger_faith_light' },
    beContrib:true,
    name:'涅槃协议', nameEn:'Nirvana Protocol',
    desc:'最后一位真正的魔法先知在仪式上消失了——不是死，是消失。没有遗体，没有遗言，只有圣火燃烧得更亮了，维持了三秒，然后恢复正常。神权宣布这是预言的完成。'
  },

  // 光明派 隐藏节点（涅槃协议 + divineWill≥80 + year≥100）
  {
    id:'fth_sa_h01', branch:'FAITH', sub:'SOLARIS', tier:11, cost:100,
    requires:['fth_sa10'], unlockCondition:{ minYear:100, minDivineWill:80 },
    effect:{ tempMinBonus:-100, radDamageMult:0.1 }, beContrib:true,
    name:'永恒圣火', nameEn:'Eternal Sacred Flame',
    desc:'圣火被宣布为永恒存在。维护圣火的神职人员轮流驻守。没有人记录圣火是否真的从未改变。这不重要，重要的是大家都相信它不会。'
  },
  {
    id:'fth_sa_h02', branch:'FAITH', sub:'SOLARIS', tier:12, cost:100,
    requires:['fth_sa_h01'], unlockCondition:{ minYear:115 },
    effect:{ tempMaxBonus:120, tempRangeBonus:30 },
    penalty:{ SPECIAL:'magic_potency_near_zero' }, beContrib:true,
    name:'神权气候控制', nameEn:'Theocratic Climate Control',
    desc:'用制度化的魔法进行大规模气候干预。效果显著。施法者事后已经无法感受到魔法了——他们仍然能"执行动作"，但内在空了。他们说这是进化。'
  },
  {
    id:'fth_sa_h03', branch:'FAITH', sub:'SOLARIS', tier:13, cost:150,
    requires:['fth_sa_h02'], unlockCondition:{ minYear:130, magicPotencyMax:0.3 },
    effect:{ collapseThreshBonus:-35, dehydRateMult:1.8 }, beContrib:true,
    name:'无焰信仰', nameEn:'Flameless Faith',
    desc:'魔法几乎消失了，但信仰没有。信徒们仍然在圣火旁祈祷——尽管圣火现在只是普通的燃烧反应。这不重要了，仪式本身就是全部。'
  },
  {
    id:'fth_sa_h04', branch:'FAITH', sub:'SOLARIS', tier:14, cost:150,
    requires:['fth_sa_h03'], unlockCondition:{ minYear:145 },
    effect:{ skillPointMult:1.5, popGrowthMult:1.4 }, beContrib:true,
    name:'神权永动机', nameEn:'Theocratic Perpetual Machine',
    desc:'神权体系完全自运转，不需要奇迹，不需要魔法，只需要足够完善的制度。一位老先知在遗嘱里写道："我们建了一座没有神的神殿，它比任何有神的神殿都坚固。"遗嘱被列为秘密档案。'
  },
  {
    id:'fth_sa_h05', branch:'FAITH', sub:'SOLARIS', tier:15, cost:200,
    requires:['fth_sa_h04'], unlockCondition:{ minYear:160, magicPotencyMax:0.1, theocracyMin:90 },
    effect:{ SPECIAL:'be_trigger_faith' }, beContrib:true,
    name:'最后的神谕', nameEn:'The Final Oracle',
    desc:'神殿运转，仪式继续，神权稳固。最后一个真正有魔力的人已经不在了，但没有人注意到，因为没有人见过真正的魔力了。权者自神，神者无权。这是最后一条神谕，没有人颁布它，它只是变成了真的。'
  },

  // ── 支线B 暗夜派 NOCTIS（崇拜寒冷与魔法沉眠）────────────────────
  {
    id:'fth_nb01', branch:'FAITH', sub:'NOCTIS', tier:1, cost:10,
    requires:['fth_b03'],
    effect:{ tempMaxBonus:30, divineWillMult:1.2 },
    name:'暗夜教义', nameEn:'Doctrine of Night',
    desc:'暗夜派相信真正的神圣存在于黑暗与寒冷中——太阳是试炼，夜晚才是归宿。这种信仰在极寒期迅速传播。绝望需要一个框架，暗夜派提供了一个。'
  },
  {
    id:'fth_nb02', branch:'FAITH', sub:'NOCTIS', tier:2, cost:10,
    requires:['fth_nb01'],
    effect:{ collapseThreshBonus:-10, SPECIAL:'low_pop_stress_reduce' },
    name:'苦行者公会', nameEn:'Ascetic Brotherhood',
    desc:'苦行者主动选择在极寒中生活，以证明信仰战胜肉体。奇怪的是，他们的死亡率并不高——仿佛肉体真的听从了信仰，或者信仰改变了肉体对寒冷的诠释方式。'
  },
  {
    id:'fth_nb03', branch:'FAITH', sub:'NOCTIS', tier:3, cost:10,
    requires:['fth_nb02'],
    effect:{ tempMaxBonus:40, tidalDamageMult:0.7 },
    name:'冰封咒术', nameEn:'Glacial Arcane Arts',
    desc:'一种使用寒冷魔法的技术，用于在极热期创造局部低温庇护所。施法者在使用后会感到异常平静，像是"触碰了某种更深的东西"。没有人用语言描述那种东西的样子。'
  },
  {
    id:'fth_nb04', branch:'FAITH', sub:'NOCTIS', tier:4, cost:25,
    requires:['fth_nb03'],
    effect:{ SPECIAL:'heatwave_early_warning_3yr' },
    name:'永夜预言体系', nameEn:'Eternal Night Prophecy',
    desc:'暗夜派声称可以预测极热期的到来，依据是某种"寒意涌动"的感知。验证率超过70%。没有物理学机制可以解释这件事。物理学家选择不发表相关论文。'
  },
  {
    id:'fth_nb05', branch:'FAITH', sub:'NOCTIS', tier:5, cost:25,
    requires:['fth_nb04'],
    effect:{ SPECIAL:'mass_hibernation_unlock' },
    penalty:{ SPECIAL:'magic_potency_decay_start' },
    name:'魔法冬眠技术', nameEn:'Arcane Hibernation',
    desc:'用魔法使人进入深度冬眠，代谢降至近零。第一批从冬眠中醒来的人说，在冬眠中他们"去了某个地方"。所有人描述的地方完全相同，尽管彼此从未交流。'
  },
  {
    id:'fth_nb06', branch:'FAITH', sub:'NOCTIS', tier:6, cost:25,
    requires:['fth_nb05'],
    effect:{ tempMaxBonus:60, collapseThreshBonus:-15 },
    name:'寒冬守护神殿', nameEn:'Winter Guardian Temple',
    desc:'在高海拔地区建立巨型神殿，用魔法冷却周边区域。神殿里很安静。不是因为禁止喧哗，是因为人们进去之后自然而然地不想说话。'
  },
  {
    id:'fth_nb07', branch:'FAITH', sub:'NOCTIS', tier:7, cost:50,
    requires:['fth_nb06'],
    effect:{ tempMinBonus:-80, SPECIAL:'coldspell_bonus' },
    beContrib:true,
    name:'寒冷感知强化', nameEn:'Cold Perception Enhancement',
    desc:'通过仪式训练，先知们可以感知到某种被描述为"远方的低语"的东西。没有人追问低语说了什么。这是惯例。'
  },
  {
    id:'fth_nb08', branch:'FAITH', sub:'NOCTIS', tier:8, cost:50,
    requires:['fth_nb07'],
    effect:{ tempMaxBonus:80, radDamageMult:0.45 },
    penalty:{ SPECIAL:'magic_potency_decay_accelerate' },
    beContrib:true,
    name:'黑冰魔法结界', nameEn:'Black Ice Barrier',
    desc:'用魔法在城市外围创建热屏蔽结界。先知们说每次维持结界都感觉像"借用了一笔不知道怎么还的债"。'
  },
  {
    id:'fth_nb09', branch:'FAITH', sub:'NOCTIS', tier:9, cost:50,
    requires:['fth_nb08'],
    effect:{ divineWillMult:2.0, collapseThreshBonus:-20 },
    penalty:{ SPECIAL:'magic_potency_decay_critical' },
    beContrib:true,
    name:'寒冬神启仪式', nameEn:'Winter Revelation Rite',
    desc:'在极寒之夜举行的顶级仪式。参与者说他们"见到了某种东西"，但拒绝描述。仪式结束后，他们的预测准确率会在接下来的一年里显著提高，然后回落。他们不说为什么。'
  },
  {
    id:'fth_nb10', branch:'FAITH', sub:'NOCTIS', tier:10, cost:100,
    requires:['fth_nb09'],
    effect:{ SPECIAL:'civilization_freeze_unlock' },
    beContrib:true,
    name:'黑冰契约', nameEn:'Black Ice Covenant',
    desc:'接受文明可以"冻结"，在冰封中存续，等待某个不知名的时机解封。第一批进入冰封的先知留下了信，信的内容相同：一片空白，只有落款。'
  },

  // 暗夜派 隐藏节点（黑冰契约 + year≥100 + 混乱纪元累积≥30年）
  {
    id:'fth_nb_h01', branch:'FAITH', sub:'NOCTIS', tier:11, cost:100,
    requires:['fth_nb10'], unlockCondition:{ minYear:100, minChaosDuration:30 },
    effect:{ SPECIAL:'long_term_hibernation', collapseThreshBonus:-20 }, beContrib:true,
    name:'深眠先知院', nameEn:'Deep Slumber Oracle House',
    desc:'先知可以主动进入数十年的冬眠，在冬眠中持续"接收信息"。醒来后他们带着大量预言，准确且令人不安。没有人问他们信息从哪里来。这是不成文的规定。'
  },
  {
    id:'fth_nb_h02', branch:'FAITH', sub:'NOCTIS', tier:12, cost:100,
    requires:['fth_nb_h01'], unlockCondition:{ minYear:115, magicPotencyMax:0.4 },
    effect:{ divineWillMult:2.5, collapseThreshBonus:-15 }, beContrib:true,
    name:'魔法枯竭礼赞', nameEn:'Hymn of Arcane Depletion',
    desc:'当魔法开始消退，暗夜派不惊慌，他们歌颂这一过程。他们说魔法的消失是它完成使命的证明，像一根蜡烛燃尽了才说明它照亮了什么。信徒们泪流满面，没有人知道他们在哭什么。'
  },
  {
    id:'fth_nb_h03', branch:'FAITH', sub:'NOCTIS', tier:13, cost:150,
    requires:['fth_nb_h02'], unlockCondition:{ minYear:130 },
    effect:{ collapseThreshBonus:-30, dehydRateMult:1.7 }, beContrib:true,
    name:'无魔时代准则', nameEn:'Post-Magic Era Codex',
    desc:'为魔法彻底消失后的时代制定行为准则。这份文件的存在本身就是一种预言：神权已经在为没有神迹的未来做准备，并称之为"成熟"。'
  },
  {
    id:'fth_nb_h04', branch:'FAITH', sub:'NOCTIS', tier:14, cost:150,
    requires:['fth_nb_h03'], unlockCondition:{ minYear:145 },
    effect:{ skillPointMult:1.4, popGrowthMult:1.3, collapseThreshBonus:-20 }, beContrib:true,
    name:'空神殿体制', nameEn:'Empty Temple System',
    desc:'神殿里不再有魔法，先知们也不再真正预言——他们只是说出人们需要听到的话。神殿依然满员。信仰依然坚固。也许信仰从来就不是关于神迹的。'
  },
  {
    id:'fth_nb_h05', branch:'FAITH', sub:'NOCTIS', tier:15, cost:200,
    requires:['fth_nb_h04'], unlockCondition:{ minYear:160, magicPotencyMax:0.1, theocracyMin:90 },
    effect:{ SPECIAL:'be_trigger_faith' }, beContrib:true,
    name:'永夜降临', nameEn:'The Eternal Night Falls',
    desc:'暗夜派的终极预言实现了：不是真正的黑暗，而是魔法的永久沉寂。先知们站在祭坛前感受到的只有空气。权者自神，神者无权。两派殊途同归，在同一句话里结束。'
  },

  // ── 融合节点 CONVERGENCE（光明tier≥7 AND 暗夜tier≥7）──────────
  {
    id:'fth_cv01', branch:'FAITH', sub:'CONVERGENCE', tier:8, cost:50,
    requires:['fth_sa07','fth_nb07'],
    effect:{ collapseThreshBonus:-30, divineWillMult:1.8 }, beContrib:true,
    name:'光暗统一神学', nameEn:'Unified Solar-Night Theology',
    desc:'两派合并，宣称光与暗是同一神力的两面。神学上这很圆满。政治上这意味着反对派消失了。没有迫害，只是兼并。这更彻底。'
  },
  {
    id:'fth_cv02', branch:'FAITH', sub:'CONVERGENCE', tier:9, cost:50,
    requires:['fth_cv01'],
    effect:{ radDamageMult:0.3, tempRangeBonus:40, SPECIAL:'magic_potency_final_flare' },
    penalty:{ SPECIAL:'magic_potency_permanent_zero_after' }, beContrib:true,
    name:'全谱系魔法整合', nameEn:'Full-Spectrum Arcane Integration',
    desc:'将热魔法与冷魔法整合，产生一次历史上最强大的魔法爆发，解决了当时最迫切的危机。之后，魔法彻底消失了，就好像那是它最后能给的全部，它给了。'
  },
  {
    id:'fth_cv03', branch:'FAITH', sub:'CONVERGENCE', tier:10, cost:100,
    requires:['fth_cv02'],
    effect:{ SPECIAL:'be_accelerate_faith' }, beContrib:true,
    name:'神权最终形态', nameEn:'Final Form of Theocracy',
    desc:'没有魔法、没有神迹、没有奇迹，只有制度与信念。神权在这种状态下比任何时候都更稳固，因为它不再依赖任何可能失去的东西。这是一种完成。不是结束，是完成。'
  },
];

// ================================================================
// 🌑 虚空线 VOID · 黑暗森林 · 躲避宇宙文明
// 技能点：(100 - populationReal) × 0.12 × (entropy<40?1.8:1.0)
// 核心变量：entropyLevel(0~100, 初始50)
// BE「完美的尸体」：entropyLevel≤5 && year≥100
// ================================================================
const VOID_NODES = [

  // ── 主干 BACKBONE ─────────────────────────────────────────────
  {
    id:'vd_b01', branch:'VOID', sub:'BACKBONE', tier:1, cost:10,
    requires:[],
    effect:{ entropyDecayBonus:2, SPECIAL:'disable_broadcast_events' },
    name:'沉默律令', nameEn:'Edict of Silence',
    desc:'停止所有对外广播。不是因为有人命令，是因为第一个接收到那个信号、然后看着那个文明消失的人，用他剩下的时间做了一件事：把所有天线拆掉。'
  },
  {
    id:'vd_b02', branch:'VOID', sub:'BACKBONE', tier:2, cost:10,
    requires:['vd_b01'],
    effect:{ entropyDecayBonus:3, entropyGainMult:0.75 },
    name:'熵减生活方式', nameEn:'Entropy-Reduction Lifestyle',
    desc:'文明开始系统性地缩减自身存在的痕迹。建筑变矮，城市变暗，声音变小。私下里，有人在角落里保留着一盏灯。'
  },
  {
    id:'vd_b03', branch:'VOID', sub:'BACKBONE', tier:3, cost:10,
    requires:['vd_b02'],
    effect:{ SPECIAL:'temp_death_delay_40pct' },
    name:'暗物质伪装技术', nameEn:'Dark Matter Camouflage',
    desc:'利用宇宙背景辐射的噪声特征遮蔽文明存在的信号。代价是文明必须让自己的辐射特征与死星一致——你要先假装死了，才能活着。'
  },
  {
    id:'vd_b04', branch:'VOID', sub:'BACKBONE', tier:4, cost:25,
    requires:['vd_b03'],
    effect:{ undergroundCap:2.5, entropyDecayBonus:4 },
    name:'地下化城市迁移', nameEn:'Underground City Migration',
    desc:'所有地表建筑拆除，人口迁入地下。侦察卫星经过时拍到的是一颗死寂的星球。这是好的。这正是想要的。'
  },
  {
    id:'vd_b05', branch:'VOID', sub:'BACKBONE', tier:5, cost:25,
    requires:['vd_b04'],
    effect:{ entropyGainMult:0.5, SPECIAL:'void_skill_point_bonus' },
    name:'零熵社会准则', nameEn:'Zero-Entropy Social Code',
    desc:'一套关于如何最小化存在感的社会规范。老人们说以前的文明有广场，有节日，有焰火。年轻人不知道焰火是什么。这是好的。'
  },
  {
    id:'vd_b06', branch:'VOID', sub:'BACKBONE', tier:6, cost:25,
    requires:['vd_b05'],
    effect:{ entropyDecayBonus:6, entropyGainMult:0.35 },
    name:'量子迷彩幕布', nameEn:'Quantum Camouflage Veil',
    desc:'在星球外层部署量子散射层，使文明的电磁特征与背景宇宙无法区分。尚未被实践验证——因为如果有人来验证，就说明失败了，而失败者不会有机会提交报告。'
  },
  {
    id:'vd_b07', branch:'VOID', sub:'BACKBONE', tier:7, cost:50,
    requires:['vd_b06'],
    effect:{ entropyDecayBonus:8, SPECIAL:'low_entropy_damage_halve' },
    beContrib:true,
    name:'熵值零点逼近', nameEn:'Entropy Zero Approach',
    desc:'文明的存在感接近宇宙背景噪声水平。从外部看，这个星球与一块普通岩石无法区分。从内部看，文明仍然在运转——在黑暗里，在沉默里，在没有任何人知道他们存在的情况下，继续存在。'
  },
  {
    id:'vd_b08', branch:'VOID', sub:'BACKBONE', tier:8, cost:50,
    requires:['vd_b07'],
    effect:{ SPECIAL:'history_redact', entropyDecayBonus:10 },
    penalty:{ SPECIAL:'timeline_blackout' },
    beContrib:true,
    name:'记忆清洗协议', nameEn:'Memory Purge Protocol',
    desc:'消除文明的历史记录——不是销毁，是让记录变得无法被外部解读。文明自己也开始记不住哪些人做过什么。这是可以接受的代价。'
  },
  {
    id:'vd_b09', branch:'VOID', sub:'BACKBONE', tier:9, cost:50,
    requires:['vd_b08'],
    effect:{ entropyGainMult:0.15, SPECIAL:'entropy_cap_20' },
    beContrib:true,
    name:'宇宙背景融合', nameEn:'Cosmic Background Fusion',
    desc:'文明的所有信号特征与宇宙微波背景辐射完全一致。即使你向这个星球发射探测信号，也只会得到宇宙的回声。文明消失了，但没有消亡。这是成功，还是别的什么，已经没有人能分辨。'
  },
  {
    id:'vd_b10', branch:'VOID', sub:'BACKBONE', tier:10, cost:100,
    requires:['vd_b09'],
    effect:{ SPECIAL:'dark_forest_mode_unlock', popGrowthMult:0.5 },
    penalty:{ SPECIAL:'pop_cap_40' },
    beContrib:true,
    name:'黑暗森林法则', nameEn:'Dark Forest Law',
    desc:'接受并内化宇宙法则：宇宙是黑暗森林，每个文明都是带枪的猎人。文明的最终形态不是繁荣，是隐形。'
  },

  // ── 支线A 观察者 WATCHER（被动极限）──────────────────────────
  {
    id:'vd_wa01', branch:'VOID', sub:'WATCHER', tier:1, cost:10,
    requires:['vd_b03'],
    effect:{ SPECIAL:'all_events_disabled', entropyDecayBonus:5 },
    penalty:{ SPECIAL:'timeline_stops' },
    name:'绝对沉默协议', nameEn:'Absolute Silence Protocol',
    desc:'停止所有主动行为。没有建设，没有外交，没有庆典。历史时间线停止记录，因为没有值得记录的事情发生。这是一种选择，但选择之后它看起来越来越像是一种命运。'
  },
  {
    id:'vd_wa02', branch:'VOID', sub:'WATCHER', tier:2, cost:10,
    requires:['vd_wa01'],
    effect:{ SPECIAL:'death_skip_30pct' },
    name:'量子不确定性盾', nameEn:'Quantum Uncertainty Shield',
    desc:'使文明的存在状态在量子层面保持不确定。理论物理学家提出的方案，没有人能完全理解它，它工作了。这也许是最令人不安的部分。'
  },
  {
    id:'vd_wa03', branch:'VOID', sub:'WATCHER', tier:3, cost:10,
    requires:['vd_wa02'],
    effect:{ SPECIAL:'low_pop_immunity_buff' },
    name:'极简人口策略', nameEn:'Minimal Population Strategy',
    desc:'将人口主动维持在最低可持续水平。在这种密度下，文明更难被发现，也更脆弱。这两件事是同一件事。'
  },
  {
    id:'vd_wa04', branch:'VOID', sub:'WATCHER', tier:4, cost:25,
    requires:['vd_wa03'],
    effect:{ radDamageMult:0.3, entropyGainMult:0.6 },
    name:'被动辐射吸收', nameEn:'Passive Radiation Absorption',
    desc:'不主动屏蔽辐射，而是设计建筑材料被动吸收并转化。灵感来自深海生物：它们不抵抗压力，它们成为压力的一部分。'
  },
  {
    id:'vd_wa05', branch:'VOID', sub:'WATCHER', tier:5, cost:25,
    requires:['vd_wa04'],
    effect:{ SPECIAL:'incoming_events_only', predAccuracyBonus:15 },
    name:'单向信息过滤', nameEn:'One-Way Information Filter',
    desc:'只接收信息，从不发送。文明像一只眼睛，只看不说。有人问：一个只观察不行动的文明，算是活着吗？没有人回答。'
  },
  {
    id:'vd_wa06', branch:'VOID', sub:'WATCHER', tier:6, cost:25,
    requires:['vd_wa05'],
    effect:{ entropyDecayBonus:10, entropyGainMult:0.25 },
    name:'宇宙噪声共鸣', nameEn:'Cosmic Noise Resonance',
    desc:'文明的所有技术运作与宇宙背景辐射的自然节律同步。最高级的伪装不是假扮别的东西，而是真的成为那个东西。'
  },
  {
    id:'vd_wa07', branch:'VOID', sub:'WATCHER', tier:7, cost:50,
    requires:['vd_wa06'],
    effect:{ SPECIAL:'stability_lock_60_when_low_pop', collapseThreshBonus:-15 },
    beContrib:true,
    name:'锁定社会稳定态', nameEn:'Social Stability Lock',
    desc:'在低人口状态下，社会稳定性被动锁定。小社区有某种大社会没有的韧性——每个人都认识所有人，这创造了一种没有法律的秩序。'
  },
  {
    id:'vd_wa08', branch:'VOID', sub:'WATCHER', tier:8, cost:50,
    requires:['vd_wa07'],
    effect:{ SPECIAL:'danger_passive_detect', predAccuracyBonus:25 },
    beContrib:true,
    name:'感知网格', nameEn:'Perception Grid',
    desc:'一个被动传感器网络，不发出任何信号，只接收和分析。它能感知到某些无法解释的方向性信号。感知到了之后，文明选择更深地隐藏。'
  },
  {
    id:'vd_wa09', branch:'VOID', sub:'WATCHER', tier:9, cost:50,
    requires:['vd_wa08'],
    effect:{ SPECIAL:'pop_0_not_death', entropyDecayBonus:15 },
    beContrib:true,
    name:'奇点收缩意识', nameEn:'Singularity Consciousness',
    desc:'将集体意识压缩为最小单位。理论上，一个人携带的记忆与文明等价。理论上，一个人就足够了。'
  },
  {
    id:'vd_wa10', branch:'VOID', sub:'WATCHER', tier:10, cost:100,
    requires:['vd_wa09'],
    effect:{ SPECIAL:'be_trigger_void_watcher' },
    beContrib:true,
    name:'奇点隐退', nameEn:'Singularity Withdrawal',
    desc:'文明压缩为单一意识节点。从外部看，没有任何文明的迹象。从内部看，什么都在，以某种无法被外部理解的方式，继续存在。这是一种成功，与所有关于成功的定义都不同。'
  },

  // 观察者 隐藏节点（奇点隐退 + entropy≤20 + year≥100）
  {
    id:'vd_wa_h01', branch:'VOID', sub:'WATCHER', tier:11, cost:100,
    requires:['vd_wa10'], unlockCondition:{ minYear:100, maxEntropy:20 },
    effect:{ SPECIAL:'ghost_mode_passive_all' }, beContrib:true,
    name:'宇宙幽灵协议', nameEn:'Cosmic Ghost Protocol',
    desc:'文明进入完全被动模式，不参与任何宇宙事件，只接收，只存在，不表达。有人在地下室墙上画了一幅画——一个人站在宇宙里，宇宙空无一人。没有人知道那是悲剧还是成功。'
  },
  {
    id:'vd_wa_h02', branch:'VOID', sub:'WATCHER', tier:12, cost:100,
    requires:['vd_wa_h01'], unlockCondition:{ minYear:115, maxEntropy:15 },
    effect:{ entropyGainMult:0.05, entropyDecayBonus:20 }, beContrib:true,
    name:'无痕存在论', nameEn:'Traceless Existence Theory',
    desc:'存在本身不应该留下任何痕迹。呼吸不排放热量，脚步不留下印记，死亡不留下遗体。这被称为"最高礼貌"——不给宇宙增加任何负担。'
  },
  {
    id:'vd_wa_h03', branch:'VOID', sub:'WATCHER', tier:13, cost:150,
    requires:['vd_wa_h02'], unlockCondition:{ minYear:130, maxEntropy:10 },
    effect:{ SPECIAL:'entropy_floor_0', radDamageMult:0.01 }, beContrib:true,
    name:'背景辐射人格化', nameEn:'Background Radiation Personification',
    desc:'文明的存在与宇宙微波背景辐射完全同频。文明已经成为宇宙的一部分，就像3K背景温度一样普遍，一样无处不在，一样无法被单独指出。'
  },
  {
    id:'vd_wa_h04', branch:'VOID', sub:'WATCHER', tier:14, cost:150,
    requires:['vd_wa_h03'], unlockCondition:{ minYear:145 },
    effect:{ SPECIAL:'all_damage_mult_01' }, beContrib:true,
    name:'终极匿名', nameEn:'Ultimate Anonymity',
    desc:'没有名字，没有历史，没有记录，没有痕迹。有人在地下最深处的墙上刻了一句话，用的是已经没有人使用的古老文字：我们曾经在这里。没有人能读懂它，包括刻下它的人。'
  },
  {
    id:'vd_wa_h05', branch:'VOID', sub:'WATCHER', tier:15, cost:200,
    requires:['vd_wa_h04'], unlockCondition:{ minYear:160, maxEntropy:5 },
    effect:{ SPECIAL:'be_trigger_void' }, beContrib:true,
    name:'宇宙幽灵', nameEn:'Cosmic Ghost',
    desc:'文明成功消失了，彻底地……行星仍在，地下仍有人，但没有人知道自己是谁，没有历史，没有记忆，没有名字。宇宙中没有任何存在知道这里有文明。包括这里的文明自己。'
  },

  // ── 支线B 猎手 HUNTER（主动清除威胁）──────────────────────────
  {
    id:'vd_ht01', branch:'VOID', sub:'HUNTER', tier:1, cost:10,
    requires:['vd_b03'],
    effect:{ SPECIAL:'sun_threat_tag' },
    name:'威胁识别系统', nameEn:'Threat Identification System',
    desc:'开始对三太阳的行为进行威胁评级。这是一种哲学转变：不是把太阳看作自然现象，而是把它看作需要被管理的危险存在。这种看法的下一步是显而易见的。没有人愿意说出来。'
  },
  {
    id:'vd_ht02', branch:'VOID', sub:'HUNTER', tier:2, cost:10,
    requires:['vd_ht01'],
    effect:{ SPECIAL:'strike_unlock_basic' },
    name:'黑暗打击准则', nameEn:'Dark Strike Doctrine',
    desc:'制定了在威胁超过阈值时主动打击的原则。文件在写作时用的是中性语言，技术性措辞，没有任何情绪色彩。所有签署人都知道这份文件意味着什么，没有人写在文件里。'
  },
  {
    id:'vd_ht03', branch:'VOID', sub:'HUNTER', tier:3, cost:10,
    requires:['vd_ht02'],
    effect:{ radDamageMult:0.4, SPECIAL:'sun_lum_reduce_ability' },
    name:'辐射武器化实验', nameEn:'Radiation Weaponization Test',
    desc:'将防御性辐射吸收技术反向使用，开发出可以干扰恒星表面的装置。第一次测试后，一位工程师在日志里只写了一个字，然后删除了，提交了空白日志。'
  },
  {
    id:'vd_ht04', branch:'VOID', sub:'HUNTER', tier:4, cost:25,
    requires:['vd_ht03'],
    effect:{ SPECIAL:'sun_lum_reduce_10pct_5yr', tempMaxBonus:50 },
    name:'恒星干扰阵列', nameEn:'Stellar Interference Array',
    desc:'可以使目标恒星亮度降低10%，持续五年。第一次使用前，全体委员会开了一个非常安静的会议，通过了一项没有记录在议程里的决议。太阳变暗了，没有人宣布这件事。'
  },
  {
    id:'vd_ht05', branch:'VOID', sub:'HUNTER', tier:5, cost:25,
    requires:['vd_ht04'],
    effect:{ SPECIAL:'preemptive_strike_unlock' },
    penalty:{ entropyGainMult:1.5, SPECIAL:'strike_entropy_risk' },
    name:'轨道武器部署', nameEn:'Orbital Weapon Deployment',
    desc:'在轨道上部署永久性打击装置。主动攻击是一种信号——这就是为什么打击必须足够快，足够彻底，不留任何观察窗口。理论上。'
  },
  {
    id:'vd_ht06', branch:'VOID', sub:'HUNTER', tier:6, cost:25,
    requires:['vd_ht05'],
    effect:{ SPECIAL:'entropy_reset_on_threshold' },
    name:'宇宙法庭协议', nameEn:'Cosmic Court Protocol',
    desc:'当熵值过高时，主动执行"清洗"——牺牲一部分文明痕迹，使暴露风险归零。这份协议有一个非正式的名称，没有出现在任何官方文件里：它被叫做"必要代价"。'
  },
  {
    id:'vd_ht07', branch:'VOID', sub:'HUNTER', tier:7, cost:50,
    requires:['vd_ht06'],
    effect:{ SPECIAL:'sun_extinguish_3yr', tempMinBonus:-60 },
    penalty:{ SPECIAL:'extreme_cold_risk' },
    beContrib:true,
    name:'黑暗打击·升级', nameEn:'Dark Strike Upgrade',
    desc:'可以使一颗恒星"熄灭"三年。文明测算过，这是合算的——用三年寒冷换取更长的存续。计算是正确的。数字不会说谎。'
  },
  {
    id:'vd_ht08', branch:'VOID', sub:'HUNTER', tier:8, cost:50,
    requires:['vd_ht07'],
    effect:{ SPECIAL:'dark_matter_strike' },
    penalty:{ entropyGainMult:2.0 },
    beContrib:true,
    name:'暗物质武器化', nameEn:'Dark Matter Weaponization',
    desc:'越主动越暴露，越暴露越需要主动。这个循环没有出口。'
  },
  {
    id:'vd_ht09', branch:'VOID', sub:'HUNTER', tier:9, cost:50,
    requires:['vd_ht08'],
    effect:{ SPECIAL:'hunter_damage_reduce_all', entropyDecayBonus:12 },
    beContrib:true,
    name:'宇宙猎手协议', nameEn:'Cosmic Hunter Protocol',
    desc:'完整的猎手哲学形成：我们不是在躲避宇宙，我们是在管理宇宙对我们的影响。这是一种傲慢，也是一种绝望——只有在隐藏已经不够的时候，才会有人开始猎击。'
  },
  {
    id:'vd_ht10', branch:'VOID', sub:'HUNTER', tier:10, cost:100,
    requires:['vd_ht09'],
    effect:{ SPECIAL:'dimension_reduction_30yr', tempRangeBonus:999 },
    penalty:{ SPECIAL:'countdown_30yr_end' },
    beContrib:true,
    name:'二向箔', nameEn:'Two-Dimensional Foil',
    desc:'将三体系统降维。从此温度不再是威胁，辐射不再是威胁。倒计时30年后，过渡完成。文明将在一种奇异的平静中度过最后的日子，知道结局，接受结局，不再恐惧。'
  },

  // 猎手 隐藏节点（二向箔 + year≥80 + 至少使用过1次打击）
  {
    id:'vd_ht_h01', branch:'VOID', sub:'HUNTER', tier:11, cost:100,
    requires:['vd_ht10'], unlockCondition:{ minYear:80, strikeUsedMin:1 },
    effect:{ SPECIAL:'strike_entropy_cost_halve', entropyDecayBonus:18 }, beContrib:true,
    name:'沉默猎手信条', nameEn:'Silent Hunter Creed',
    desc:'完善打击技术，使每次攻击的熵值代价减半。猎手磨刀的声音比猎手本身更安静。有人说这是文明的成熟。有人说这是文明的终结。两种说法都是对的。'
  },
  {
    id:'vd_ht_h02', branch:'VOID', sub:'HUNTER', tier:12, cost:100,
    requires:['vd_ht_h01'], unlockCondition:{ minYear:95 },
    effect:{ SPECIAL:'advanced_strike_all', tempMaxBonus:150 },
    penalty:{ entropyGainMult:3.0 }, beContrib:true,
    name:'预防性降维论', nameEn:'Preemptive Dimensionalism',
    desc:'不等威胁形成就主动降维。实践上，这意味着用宇宙最终武器，对着一个还不知道你存在的对象。第一次应用这个理论的文明，会成为宇宙中最孤独的存在。'
  },
  {
    id:'vd_ht_h03', branch:'VOID', sub:'HUNTER', tier:13, cost:150,
    requires:['vd_ht_h02'], unlockCondition:{ minYear:110 },
    effect:{ SPECIAL:'all_threats_neutralize', entropyDecayBonus:25 }, beContrib:true,
    name:'黑暗森林猎手守则', nameEn:'Dark Forest Hunter Code',
    desc:'十二条规则，每一条都用最简洁的语言写成，没有情感词汇，没有道德评判，只有逻辑。读完这十二条规则后，有人哭了。没有人记录这件事。'
  },
  {
    id:'vd_ht_h04', branch:'VOID', sub:'HUNTER', tier:14, cost:150,
    requires:['vd_ht_h03'], unlockCondition:{ minYear:130 },
    effect:{ SPECIAL:'be_progress_accelerate_void', entropyDecayBonus:30 }, beContrib:true,
    name:'最后猎手', nameEn:'The Last Hunter',
    desc:'文明意识到：所有的威胁都被清除之后，猎手本身就成了宇宙中最大的威胁。这是逻辑的终点——猎手最终要面对的，是镜子。'
  },
  {
    id:'vd_ht_h05', branch:'VOID', sub:'HUNTER', tier:15, cost:200,
    requires:['vd_ht_h04'], unlockCondition:{ minYear:145, strikeUsedMin:3 },
    effect:{ SPECIAL:'be_trigger_void_hunter' }, beContrib:true,
    name:'猎手的眼睛', nameEn:"The Hunter's Eye",
    desc:'某种东西开始向三体星系靠近，速度很慢，但方向不变。沉默才是安全的。我们忘记了这一点。文明还没有结束，但它知道结局了。知道结局，继续活着，这是猎手最后的尊严。'
  },

  // ── 融合节点 CONVERGENCE（观察者tier≥7 AND 猎手tier≥7）──────────
  {
    id:'vd_cv01', branch:'VOID', sub:'CONVERGENCE', tier:8, cost:50,
    requires:['vd_wa07','vd_ht07'],
    effect:{ entropyDecayBonus:15, SPECIAL:'entropy_balanced_mode' }, beContrib:true,
    name:'观察与打击平衡论', nameEn:'Observe-Strike Balance',
    desc:'不是猎手，不是幽灵，是两者之间那个不存在的东西，没有名字，因为命名本身就是暴露。'
  },
  {
    id:'vd_cv02', branch:'VOID', sub:'CONVERGENCE', tier:9, cost:50,
    requires:['vd_cv01'],
    effect:{ entropyGainMult:0.1, SPECIAL:'void_passive_all_damage_reduce' }, beContrib:true,
    name:'暗物质文明态', nameEn:'Dark Matter Civilization State',
    desc:'文明存在于暗物质相，无法被普通物质文明探测。生活在这种状态里，感觉像是一直站在别人看不见的地方，看着一切，不能说话，不能被看见，永远。'
  },
  {
    id:'vd_cv03', branch:'VOID', sub:'CONVERGENCE', tier:10, cost:100,
    requires:['vd_cv02'],
    effect:{ SPECIAL:'be_trigger_void' }, beContrib:true,
    name:'完美的尸体', nameEn:'The Perfect Corpse',
    desc:'熵值归零。从宇宙中看，这里有一颗死寂的星球。从星球内看，什么都在——但没有人知道自己是谁，没有记忆，没有历史，没有名字。行星还在转，地下还有人，但没有人知道曾经发生过什么。我们成功消失了，彻底地……'
  },
];

// ── 全节点索引 ──────────────────────────────────────────────────
const ALL_NODES = [...SCIENCE_NODES, ...FAITH_NODES, ...VOID_NODES];
const NODE_MAP  = {};
ALL_NODES.forEach(n => { NODE_MAP[n.id] = n; });

// ── Expose to window for engine ─────────────────────────────────
window.ALL_NODES    = ALL_NODES;
window.NODE_MAP     = NODE_MAP;
window.SCIENCE_NODES = SCIENCE_NODES;
window.FAITH_NODES   = FAITH_NODES;
window.VOID_NODES    = VOID_NODES;

// 节点统计
const NODE_COUNT = {
  SCIENCE: SCIENCE_NODES.length,
  FAITH:   FAITH_NODES.length,
  VOID:    VOID_NODES.length,
  TOTAL:   ALL_NODES.length,
};
window.NODE_COUNT = NODE_COUNT;

// ── BE结局触发条件 ───────────────────────────────────────────────
const BE_CONDITIONS = {
  SCIENCE: {
    id:'be_science', title:'干净的世界', titleEn:'The Clean World',
    check: s => s.planetAtmosphere >= 0.95 && s.planetRadiation <= 0.05 && s.gameTime >= 150,
    epitaph:'文明终于永恒，可文明本身……没有',
  },
  FAITH: {
    id:'be_faith', title:'最后的神谕', titleEn:'The Final Oracle',
    check: s => s.magicPotency <= 0.1 && s.theocracyLevel >= 90 && s.gameTime >= 120,
    epitaph:'权者自神，神者无权',
  },
  VOID: {
    id:'be_void', title:'完美的尸体', titleEn:'The Perfect Corpse',
    check: s => s.entropyLevel <= 5 && s.gameTime >= 100,
    epitaph:'我们成功消失了，彻底地……',
  },
};

window.BE_CONDITIONS = BE_CONDITIONS;

// ── Node.js 环境导出（浏览器环境忽略）───────────────────────────
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ALL_NODES, NODE_MAP, NODE_COUNT, TIER_COST, BE_CONDITIONS,
    SCIENCE_NODES, FAITH_NODES, VOID_NODES };
}
