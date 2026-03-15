// ================================================================
// TECH TREE DATA EXTENSION  v1.0  · TRISOLARIS
// 每线补充 57 个节点，使每线总计达到 100 个
// 接入：在 tech_tree_data.js 之后、tech_tree_engine.js 之前引入
//   <script src="tech_tree_data.js"></script>
//   <script src="tech_tree_data_ext.js"></script>
//   <script src="tech_tree_engine.js"></script>
// ================================================================

(function () {

// ================================================================
// 🔬 SCIENCE 补全  43 → 100 (+57)
// 新增主动技能标记：SPECIAL: 'sci_active_*'
// ================================================================
const SCI_EXT = [

  // ── 主干分叉节点 BACKBONE_ALT（tier 4-8，与主干同tier可选其一）──
  // 注意：前置均为上一级主干，玩家二择其一走向
  {
    id:'sci_ba04', branch:'SCIENCE', sub:'BACKBONE', tier:4, cost:25,
    requires:['sci_b03'],
    effect:{ collapseThreshBonus:-12, predAccuracyBonus:8 },
    name:'社会工程学部门', nameEn:'Social Engineering Dept',
    desc:'科学不只是研究自然，它也可以研究人。第一份报告建议"重新设计社会情绪反应模式"。提交这份报告的人当天申请了内部调岗。'
  },
  {
    id:'sci_ba05', branch:'SCIENCE', sub:'BACKBONE', tier:5, cost:25,
    requires:['sci_b04'],
    effect:{ popGrowthMult:1.25, atmosErosionMult:0.8 },
    name:'生态系统数字孪生', nameEn:'Ecosystem Digital Twin',
    desc:'将整个星球的生态系统完整模拟在一个算法模型里。模型运行三天后，预测了一个没有人相信的结果。七年后，那个结果发生了。没有人提起这件事。'
  },
  {
    id:'sci_ba06', branch:'SCIENCE', sub:'BACKBONE', tier:6, cost:25,
    requires:['sci_b05'],
    effect:{ radDamageMult:0.7, tidalDamageMult:0.8 },
    name:'环境灾害预警矩阵', nameEn:'Hazard Prediction Matrix',
    desc:'整合辐射、潮汐、温度三套数据流，构建统一灾害预警体系。准确率：91%。剩余9%里有三次预警完全准确却被忽视的记录。它们被归档为"异常噪声"。'
  },
  {
    id:'sci_ba07', branch:'SCIENCE', sub:'BACKBONE', tier:7, cost:50,
    requires:['sci_b06'],
    effect:{ SPECIAL:'sci_active_overdrive', tempRangeBonus:10 },
    name:'过载协议', nameEn:'Overdrive Protocol',
    beContrib:true,
    desc:'紧急状态下可临时超频所有科学系统。持续时间：3年。副作用未知，因为没有人在意副作用，每次使用都只是因为没有别的办法了。'
  },
  {
    id:'sci_ba08', branch:'SCIENCE', sub:'BACKBONE', tier:8, cost:50,
    requires:['sci_b07'],
    effect:{ predAccuracyBonus:20, skillPointMult:1.15 },
    name:'量子计算集群', nameEn:'Quantum Compute Cluster',
    beContrib:true,
    desc:'计算速度提升了一万倍。模拟出来的三太阳轨道在未来两百年内精确到小数点后七位。一位物理学家盯着结果看了很久，然后关掉了屏幕，去外面坐了很长时间。没有人知道他想到了什么。'
  },
  {
    id:'sci_ba09', branch:'SCIENCE', sub:'BACKBONE', tier:9, cost:50,
    requires:['sci_b08'],
    effect:{ atmosRecoveryMult:1.8, radDamageMult:0.45 },
    name:'全球自动化基础设施', nameEn:'Global Auto-Infrastructure',
    beContrib:true,
    desc:'城市运转不再需要人的主动维护。系统会自动修复、扩建、优化。一切都很高效。有人注意到城市变安静了，不是因为人变少了，而是因为人变得更像基础设施的一部分了。'
  },
  {
    id:'sci_ba10a', branch:'SCIENCE', sub:'BACKBONE', tier:10, cost:100,
    requires:['sci_b09'],
    effect:{ SPECIAL:'sci_active_emergency_reboot' },
    name:'文明系统重启权限', nameEn:'Civilization Reboot Authority',
    beContrib:true,
    desc:'如果一切都失败了，可以强制重置所有社会系统到一个预设的"最优初始状态"。设计这套系统的人在完成后第一件事是核实：重启后，他们自己是否还会存在。答案是肯定的。他们不觉得轻松。'
  },

  // ── MATERIAL 横向扩展（物质科学，tier 2-8 补充宽度）─────────────
  {
    id:'sci_ma_x01', branch:'SCIENCE', sub:'MATERIAL', tier:2, cost:10,
    requires:['sci_ma01'],
    effect:{ tidalDamageMult:0.85, tempRangeBonus:8 },
    name:'复合防护建材', nameEn:'Composite Shielding Materials',
    desc:'新型建筑材料能同时抵御热应力和潮汐应力。建造这种建筑的工人说，住进去之后感觉像在一个非常安全的笼子里。他们用了"安全"这个词，不是"舒适"。'
  },
  {
    id:'sci_ma_x02', branch:'SCIENCE', sub:'MATERIAL', tier:3, cost:10,
    requires:['sci_ma02'],
    effect:{ atmosErosionMult:0.75, radDamageMult:0.7 },
    name:'高空大气屏障', nameEn:'High-Altitude Atmospheric Barrier',
    desc:'在平流层部署的人工屏障将太阳辐射的峰值削减了30%。鸟类不再飞越那个高度了。研究员记录了这件事，标注为"待跟踪"，然后其他事情让他分了心。'
  },
  {
    id:'sci_ma_x03', branch:'SCIENCE', sub:'MATERIAL', tier:4, cost:25,
    requires:['sci_ma03'],
    effect:{ tempMaxBonus:40, popGrowthMult:1.1 },
    name:'相变储热墙体', nameEn:'Phase-Change Thermal Walls',
    desc:'城市建筑的墙体内嵌相变材料，在高温时吸热，在夜晚释放。城市温度波动降低了60%。居民说他们不再能感受到季节变化了。他们用平淡的语气说这件事，像在描述天气。'
  },
  {
    id:'sci_ma_x04', branch:'SCIENCE', sub:'MATERIAL', tier:5, cost:25,
    requires:['sci_ma04'],
    effect:{ tidalDamageMult:0.6, undergroundCap:2.0 },
    name:'地下减震阵列', nameEn:'Subsurface Shock Absorbers',
    desc:'遍布地壳的减震装置将潮汐应力的传导效率降低了40%。地震减少了。地面变稳了。一个住在海边的老人说，他不再能感觉到潮汐了，那种感觉像失去了一个器官。'
  },
  {
    id:'sci_ma_x05', branch:'SCIENCE', sub:'MATERIAL', tier:6, cost:25,
    requires:['sci_ma05'],
    effect:{ SPECIAL:'sci_active_emergency_shield', tempMaxBonus:30 },
    name:'紧急热屏蔽展开', nameEn:'Emergency Thermal Shield Deploy',
    beContrib:false,
    desc:'轨道上备用的热屏蔽层可以在极端高温来临前紧急展开，持续阻挡2年。展开一次需要消耗大量资源，但不消耗人。这让它在所有主动技能里显得格外清白。'
  },
  {
    id:'sci_ma_x06', branch:'SCIENCE', sub:'MATERIAL', tier:7, cost:50,
    requires:['sci_ma06'],
    effect:{ atmosRecoveryMult:1.6, radDamageMult:0.35 },
    name:'大气层自愈涂层', nameEn:'Atmospheric Self-Healing Coating',
    beContrib:true,
    desc:'喷涂在大气层外缘的催化涂层能加速臭氧层自然修复速度。喷涂之后，日落的颜色变了——不是变美了，是变得更均匀了。像一张经过校色的照片。'
  },
  {
    id:'sci_ma_x07', branch:'SCIENCE', sub:'MATERIAL', tier:8, cost:50,
    requires:['sci_ma07'],
    effect:{ tempRangeBonus:20, tidalDamageMult:0.5 },
    name:'行星应力重分布系统', nameEn:'Planetary Stress Redistribution',
    beContrib:true,
    desc:'通过地下管网将地壳应力主动疏导到无人区。地质活动从此变得"有序"。一位地质学家说这感觉像教会了地球如何克制自己。她没有说这是好事还是坏事。'
  },
  {
    id:'sci_ma_x08', branch:'SCIENCE', sub:'MATERIAL', tier:9, cost:50,
    requires:['sci_ma08'],
    effect:{ atmosErosionMult:0.2, radDamageMult:0.25 },
    name:'多层轨道防护网', nameEn:'Multi-Layer Orbital Defense Grid',
    beContrib:true,
    desc:'在不同轨道高度部署的防护层形成了一个完整的屏蔽系统。从地面向上看，天空多了几条细线。孩子们问那是什么，大人们说那是保护我们的东西，然后停止了解释。'
  },

  // ── BIOTECH 横向扩展（tier 2-8）─────────────────────────────────
  {
    id:'sci_bt_x01', branch:'SCIENCE', sub:'BIOTECH', tier:2, cost:10,
    requires:['sci_bt01'],
    effect:{ popGrowthMult:1.15, dehydRateMult:1.2 },
    name:'脱水效率优化剂', nameEn:'Dehydration Efficiency Drug',
    desc:'一种让人体在脱水状态下维持更高效率的药物。临床数据：完全达标。一名试验参与者在出组时说："感觉自己变成了一台机器。"研究员在备注栏里写了"正面反馈"。'
  },
  {
    id:'sci_bt_x02', branch:'SCIENCE', sub:'BIOTECH', tier:3, cost:10,
    requires:['sci_bt02'],
    effect:{ radDamageMult:0.7, tempRangeBonus:8 },
    name:'皮肤光子屏蔽改造', nameEn:'Dermal Photon Shield Mod',
    desc:'修改皮肤细胞的光子反射特性，减少辐射吸收。改造后的人在强光下看起来颜色更浅。没有人觉得这有什么奇怪的。包括改造后的人自己。'
  },
  {
    id:'sci_bt_x03', branch:'SCIENCE', sub:'BIOTECH', tier:4, cost:25,
    requires:['sci_bt03'],
    effect:{ collapseThreshBonus:-8, popGrowthMult:1.1 },
    name:'应激激素调控系统', nameEn:'Stress Hormone Regulation',
    desc:'植入物可以精确控制肾上腺素和皮质醇的分泌。恐慌反应减少了。社会更稳定了。一个哲学家写了一篇文章，标题是《当恐惧被优化掉之后，剩下的是什么》。文章没有结论。'
  },
  {
    id:'sci_bt_x04', branch:'SCIENCE', sub:'BIOTECH', tier:5, cost:25,
    requires:['sci_bt04'],
    effect:{ tempMinBonus:-40, radDamageMult:0.6 },
    name:'极寒适应基因组', nameEn:'Cryogenic Adaptation Genome',
    desc:'专门针对极寒期优化的基因套件：棕色脂肪活化、末梢循环调控、冻伤耐受。第一批接受改造的人在极寒纪元里存活得很好。他们说感觉不到冷了。他们说这件事的时候没有表情。'
  },
  {
    id:'sci_bt_x05', branch:'SCIENCE', sub:'BIOTECH', tier:6, cost:25,
    requires:['sci_bt05'],
    effect:{ SPECIAL:'sci_active_gene_purge', popReviveOnce:12 },
    name:'基因应急激活库', nameEn:'Emergency Gene Activation Bank',
    beContrib:false,
    desc:'储存了一套极端环境下可以被激活的"沉睡基因"——上古祖先留下的生存冗余。激活过程不可逆。激活之后，人还是人，但某些更古老的东西醒来了。没有人说这是好是坏。'
  },
  {
    id:'sci_bt_x06', branch:'SCIENCE', sub:'BIOTECH', tier:7, cost:50,
    requires:['sci_bt06'],
    effect:{ collapseThreshBonus:-15, dehydRateMult:1.5 },
    name:'集体神经同步网络', nameEn:'Neural Synchronization Net',
    beContrib:true,
    desc:'非侵入式神经同步技术让整个城市的人在紧急状态下可以共享情绪校准信号。恐慌传播速度降低了80%。研究员发现了一个副作用：喜悦的传播速度也降低了80%。报告里没有评价这件事。'
  },
  {
    id:'sci_bt_x07', branch:'SCIENCE', sub:'BIOTECH', tier:8, cost:50,
    requires:['sci_bt07'],
    effect:{ tempMaxBonus:50, popGrowthMult:1.3 },
    name:'耐热细胞膜替代技术', nameEn:'Thermostable Membrane Replace',
    beContrib:true,
    desc:'将细胞膜中的磷脂替换为耐热合成分子。在高温环境里，改造后的人比未改造的人更平静——不是因为他们更勇敢，是因为身体不再释放热应激信号了。'
  },
  {
    id:'sci_bt_x08', branch:'SCIENCE', sub:'BIOTECH', tier:9, cost:50,
    requires:['sci_bt08'],
    effect:{ radDamageMult:0.15, tidalDamageMult:0.3 },
    name:'全身强化骨架植入', nameEn:'Full-Body Exo-Skeleton Implant',
    beContrib:true,
    desc:'碳纤维-钛合金复合骨架能承受普通人体无法承受的应力。改造后的人在外表上没有任何变化。只是走路的声音轻了一点，像踩在软垫上。没有人知道为什么。'
  },

  // ── 事件响应节点 EVENT_RESPONSE（特定游戏条件触发解锁）──────────
  {
    id:'sci_ev01', branch:'SCIENCE', sub:'EVENT', tier:5, cost:25,
    requires:['sci_b04'],
    unlockCondition:{ minChaosDuration:5 },
    effect:{ collapseThreshBonus:-15, predAccuracyBonus:10 },
    name:'混乱纪元快速响应协议', nameEn:'Chaos Response Protocol',
    desc:'在经历了足够多的混乱后，文明终于系统化了自己的应对方式。方法论很清晰。只是这份清晰本身，让老一辈人感到有点难受——像是把某种生命力晒干压平放进档案袋。'
  },
  {
    id:'sci_ev02', branch:'SCIENCE', sub:'EVENT', tier:6, cost:25,
    requires:['sci_b05'],
    unlockCondition:{ minYear:30 },
    effect:{ atmosRecoveryMult:1.4, skillPointMult:1.1 },
    name:'三十年科学积累总结', nameEn:'30-Year Science Synthesis',
    desc:'经过三十年的数据积累，第一份跨学科综合报告出炉。它揭示了二十三条此前未被发现的规律，其中五条没有任何已知的物理机制可以解释。这五条被单独存档，标注"暂搁"。'
  },
  {
    id:'sci_ev03', branch:'SCIENCE', sub:'EVENT', tier:7, cost:50,
    requires:['sci_b06'],
    unlockCondition:{ minYear:50, atmosMin:0.6 },
    effect:{ radDamageMult:0.5, tempRangeBonus:15 },
    name:'大气层健康里程碑', nameEn:'Atmosphere Health Milestone',
    desc:'大气层修复到一个关键阈值，触发自我维持循环。科学家在报告封面上写："从今天起，大气层不再需要我们了。"这句话被删掉了。最终版封面是空白的。'
  },
  {
    id:'sci_ev04', branch:'SCIENCE', sub:'EVENT', tier:8, cost:50,
    requires:['sci_b07'],
    unlockCondition:{ minYear:80 },
    effect:{ SPECIAL:'sci_active_prediction_burst', predAccuracyBonus:25 },
    name:'预测精度突破', nameEn:'Prediction Accuracy Breakthrough',
    beContrib:true,
    desc:'轨道预测精度突破90%，进入一个新的量级。文明第一次能够以近乎完美的精度预知未来几十年的轨道状态。知道未来会发生什么，和已经经历了一样，只是没有情绪。'
  },
  {
    id:'sci_ev05', branch:'SCIENCE', sub:'EVENT', tier:6, cost:25,
    requires:['sci_b05'],
    unlockCondition:{ minYear:20 },
    effect:{ popGrowthMult:1.2, dehydRateMult:1.3 },
    name:'脱水技术科学化', nameEn:'Dehydration Scientification',
    desc:'脱水技术从民间经验升级为精确科学。新的协议显示效率提升了35%，人员损失减少了18%。数字背后是什么，报告没有描述。数字就够了。'
  },
  {
    id:'sci_ev06', branch:'SCIENCE', sub:'EVENT', tier:9, cost:50,
    requires:['sci_b08'],
    unlockCondition:{ minYear:100 },
    effect:{ SPECIAL:'sci_active_total_control' },
    name:'全域环境掌控', nameEn:'Total Environmental Control',
    beContrib:true,
    desc:'行星上再没有科学无法触及的环境变量。温度、辐射、大气、潮汐——全部纳入监控和调控体系。一切尽在掌握。没有人庆祝这件事，不是因为它不重要，而是因为庆祝需要一种不确定感，而不确定感消失了。'
  },
  {
    id:'sci_ev07', branch:'SCIENCE', sub:'EVENT', tier:5, cost:25,
    requires:['sci_b04'],
    unlockCondition:{ minYear:15 },
    effect:{ predAccuracyBonus:15, collapseThreshBonus:-10 },
    name:'科学共识制度化', nameEn:'Scientific Consensus Institutionalized',
    desc:'所有重大决策必须经过"科学共识审查"。效率提升了，争议减少了。有人发现，自从这个制度建立以来，科学界出现了一个新名词："无共识问题"——那些算法无法解答、因此不被允许讨论的问题。'
  },
  {
    id:'sci_ev08', branch:'SCIENCE', sub:'EVENT', tier:7, cost:50,
    requires:['sci_b06'],
    unlockCondition:{ minYear:60 },
    effect:{ atmosRecoveryMult:2.0, radDamageMult:0.4 },
    name:'第二代科学家觉醒', nameEn:'Second-Gen Scientist Emergence',
    desc:'第一批从出生就在"科学共识制度"下成长的科学家进入研究岗位。他们的工作效率是上一代的两倍。他们提出的问题数量是上一代的四分之一。老一代科学家们不知道该如何评价这件事。'
  },
  {
    id:'sci_ev09', branch:'SCIENCE', sub:'EVENT', tier:8, cost:50,
    requires:['sci_b07'],
    unlockCondition:{ minYear:70 },
    effect:{ tempMaxBonus:60, tidalDamageMult:0.55 },
    name:'行星工程学成熟期', nameEn:'Planetary Engineering Maturity',
    beContrib:true,
    desc:'行星工程学从实验阶段进入成熟工业化阶段。每一个参数都有明确的调节按钮，每一个按钮都有清晰的操作手册。一位工程师说，操作这个系统让他想到了修剪盆栽。他后来不再提起这个比喻。'
  },
  {
    id:'sci_ev10', branch:'SCIENCE', sub:'EVENT', tier:9, cost:50,
    requires:['sci_b08'],
    unlockCondition:{ minYear:90, atmosMin:0.75 },
    effect:{ skillPointMult:1.3, predAccuracyBonus:20 },
    name:'人类工效学极限逼近', nameEn:'Human Ergonomics Limit Approach',
    beContrib:true,
    desc:'科学对人类行为的优化已经接近理论极限——人类在这套系统里能做的一切，都已被最大化。还有一件事没有被优化：人类在系统外能做的那些没有意义的事。'
  },

  // ── 跨代传承节点 LEGACY（civGeneration ≥ 3）─────────────────────
  {
    id:'sci_lg01', branch:'SCIENCE', sub:'LEGACY', tier:3, cost:10,
    requires:['sci_b02'],
    unlockCondition:{ minCivGen:3 },
    effect:{ predAccuracyBonus:12, skillPointMult:1.1 },
    name:'前代数据遗产接收', nameEn:'Prior Civilization Data Inheritance',
    desc:'前代文明的科学数据库被完整解码并接入现有系统。其中有些数据与当前已知的物理规律矛盾。科学家们经过讨论，决定把这些矛盾数据归类为"前代测量误差"，继续往前走。'
  },
  {
    id:'sci_lg02', branch:'SCIENCE', sub:'LEGACY', tier:5, cost:25,
    requires:['sci_lg01'],
    unlockCondition:{ minCivGen:3 },
    effect:{ tempRangeBonus:20, collapseThreshBonus:-10 },
    name:'跨代科学传承协议', nameEn:'Cross-Generation Science Protocol',
    desc:'文明建立了一套确保科学知识能跨越灾难传递的协议。编码在基因里，刻在最耐久的材料上，由专门的记忆守护者口耳相传。每一代文明都带着前人的问题走，没有一代知道答案。'
  },
  {
    id:'sci_lg03', branch:'SCIENCE', sub:'LEGACY', tier:7, cost:50,
    requires:['sci_lg02'],
    unlockCondition:{ minCivGen:4 },
    effect:{ atmosRecoveryMult:1.5, radDamageMult:0.5, predAccuracyBonus:18 },
    name:'文明累积效应加速', nameEn:'Civilizational Accumulation Effect',
    beContrib:true,
    desc:'每一代文明的科学积累都被下一代继承。到第四代，文明拥有的知识量已经远超任何一代文明能独自产生的上限。但有些问题，没有任何一代文明选择去问。这些问题也被一代一代地继承了下来。'
  },
  {
    id:'sci_lg04', branch:'SCIENCE', sub:'LEGACY', tier:9, cost:50,
    requires:['sci_lg03'],
    unlockCondition:{ minCivGen:5 },
    effect:{ SPECIAL:'sci_active_legacy_boost', skillPointMult:1.4 },
    beContrib:true,
    name:'第五代文明科学觉醒', nameEn:'5th Gen Scientific Awakening',
    desc:'第五代文明继承了前四代的全部科学积累，并开始看到一幅前所未有的完整图景。这幅图景美丽而令人不安。有几位科学家在看到它之后，写下了人类历史上最短的辞职信：一个字。'
  },
  {
    id:'sci_lg05', branch:'SCIENCE', sub:'LEGACY', tier:11, cost:100,
    requires:['sci_lg04'],
    unlockCondition:{ minCivGen:5, minYear:80 },
    effect:{ tempMaxBonus:80, radDamageMult:0.3, predAccuracyBonus:30 },
    beContrib:true,
    name:'多代科学遗产完全整合', nameEn:'Multi-Gen Science Full Integration',
    desc:'五代文明的科学遗产被完整整合为单一知识体系。它回答了几乎所有问题。只剩最后一个问题没有答案，没有人知道这个问题是什么，因为没有人能在知道答案的同时还想得起来问它。'
  },
  {
    id:'sci_lg06', branch:'SCIENCE', sub:'LEGACY', tier:13, cost:150,
    requires:['sci_lg05'],
    unlockCondition:{ minCivGen:6, minYear:120 },
    effect:{ SPECIAL:'be_trigger_science', skillPointMult:1.6 },
    beContrib:true,
    name:'终态知识收敛', nameEn:'Terminal Knowledge Convergence',
    desc:'知识体系到达了一个边界——不是因为没有更多东西可以知道，而是因为所有可以被知道的东西都已经被知道了。文明很安全，很理性，很完整。文明也很安静。越来越安静。'
  },
  {
    id:'sci_lg07', branch:'SCIENCE', sub:'LEGACY', tier:14, cost:150,
    requires:['sci_lg06'],
    unlockCondition:{ minCivGen:6, minYear:140 },
    effect:{ atmosRecoveryMult:4.0, tempMaxBonus:100, radDamageMult:0.08 },
    beContrib:true,
    name:'后知识文明形态', nameEn:'Post-Knowledge Civilization Form',
    desc:'文明进入了一种新的形态：不再需要学习，不再需要发现，不再需要问问题。一切都已知晓。文明永续，文明安全，文明正确。文明很好。问文明是否快乐，这个问题已经没有接口了。'
  },
];

// ================================================================
// 🔮 FAITH 补全  43 → 100 (+57)
// ================================================================
const FAITH_EXT = [

  // ── 主干分叉节点 BACKBONE_ALT ─────────────────────────────────
  {
    id:'fth_ba04', branch:'FAITH', sub:'BACKBONE', tier:4, cost:25,
    requires:['fth_b03'],
    effect:{ collapseThreshBonus:-12, divineWillMult:1.2 },
    name:'神圣仲裁法庭', nameEn:'Sacred Arbitration Court',
    desc:'所有社会纠纷必须通过神权法庭仲裁。效率很高。争议很少。一位法官在任职十年后退休，说他从未见过任何人在法庭上哭泣。他不知道这是因为案件处理得好，还是因为来的人不再会哭了。'
  },
  {
    id:'fth_ba05', branch:'FAITH', sub:'BACKBONE', tier:5, cost:25,
    requires:['fth_b04'],
    effect:{ popGrowthMult:1.2, dehydRateMult:1.3 },
    name:'圣历法改革', nameEn:'Sacred Calendar Reform',
    desc:'新历法将所有节日、农事、脱水周期都与神权仪式对齐。社会的时间感从此被神权管理。一位老人说，自从新历法施行，他不再知道今天是他活了多少岁了，他只知道今天是哪个仪式周期。'
  },
  {
    id:'fth_ba06', branch:'FAITH', sub:'BACKBONE', tier:6, cost:25,
    requires:['fth_b05'],
    effect:{ radDamageMult:0.65, tidalDamageMult:0.7 },
    name:'神力庇佑范围扩展', nameEn:'Divine Protection Radius Expansion',
    desc:'魔法防护结界的覆盖范围扩大了三倍。更多人生活在"神力庇佑"之内。神力庇佑之外的人越来越少，他们越来越难被看见，也越来越难发声。没有人记录他们说了什么。'
  },
  {
    id:'fth_ba07', branch:'FAITH', sub:'BACKBONE', tier:7, cost:50,
    requires:['fth_b06'],
    effect:{ SPECIAL:'fth_active_divine_decree' },
    beContrib:true,
    name:'神旨紧急颁布', nameEn:'Emergency Divine Decree',
    desc:'在极端危机时，先知议会可以绕过所有常规程序，直接颁布"神旨"，强制全体文明服从某一行动方案。使用过三次，每次都有效。没有人研究为什么没有人反抗。'
  },
  {
    id:'fth_ba08', branch:'FAITH', sub:'BACKBONE', tier:8, cost:50,
    requires:['fth_b07'],
    effect:{ collapseThreshBonus:-18, skillPointMult:1.2 },
    beContrib:true,
    name:'神权全球传教网络', nameEn:'Global Theocratic Mission Network',
    desc:'神权传教者覆盖了所有聚居地。没有任何人在他们不知道的地方生活。这让神权非常安心。也让某些人非常不安。那些不安的人越来越难被找到。'
  },
  {
    id:'fth_ba09', branch:'FAITH', sub:'BACKBONE', tier:9, cost:50,
    requires:['fth_b08'],
    effect:{ collapseThreshBonus:-22, dehydRateMult:1.5 },
    beContrib:true,
    name:'神谕执行自动化', nameEn:'Oracle Execution Automation',
    desc:'神谕的执行不再需要人工传达，由系统直接分发并执行。先知发出指令，系统完成剩余的一切。先知们在完成这套系统的搭建后，普遍感到一种难以描述的空洞感——仪式还在，但仪式里的什么东西消失了。'
  },
  {
    id:'fth_ba10a', branch:'FAITH', sub:'BACKBONE', tier:10, cost:100,
    requires:['fth_b09'],
    effect:{ SPECIAL:'fth_active_mass_prayer' },
    beContrib:true,
    name:'全民祈祷同步仪式', nameEn:'Mass Prayer Synchronization Rite',
    desc:'全体文明在同一时刻进行祈祷。魔法效能出现短暂峰值。社会稳定性在之后的一年内显著提升。第三次进行这个仪式时，一位先知发现魔法峰值比第一次低了。她没有公开这个发现。'
  },

  // ── SOLARIS 横向扩展（光明派，tier 2-8）───────────────────────
  {
    id:'fth_sa_x01', branch:'FAITH', sub:'SOLARIS', tier:2, cost:10,
    requires:['fth_sa01'],
    effect:{ tempMinBonus:-25, divineWillMult:1.15 },
    name:'圣火点燃仪式', nameEn:'Sacred Flame Lighting Rite',
    desc:'每年年初，信徒们用同一根火种点燃全球所有圣火。这根火种据说从未熄灭过。没有人能验证这个说法，因为验证本身会被视为对信仰的冒犯。'
  },
  {
    id:'fth_sa_x02', branch:'FAITH', sub:'SOLARIS', tier:3, cost:10,
    requires:['fth_sa02'],
    effect:{ radDamageMult:0.75, collapseThreshBonus:-6 },
    name:'太阳福音传播网络', nameEn:'Solar Gospel Network',
    desc:'传播光明派教义的网络覆盖了所有定居点。每个人都知道光明派的故事：太阳是神圣的馈赠，热是祝福的形式。这个故事在极热期特别有用。'
  },
  {
    id:'fth_sa_x03', branch:'FAITH', sub:'SOLARIS', tier:4, cost:25,
    requires:['fth_sa03'],
    effect:{ popGrowthMult:1.25, tempMaxBonus:30 },
    name:'圣火护卫军团', nameEn:'Sacred Flame Guard Legion',
    desc:'专门保护圣火和神殿的武装力量。他们不对任何政治权威负责，只对神权负责。这让他们在某种意义上比任何政府军都更忠诚，也更危险。他们从不思考这件事。'
  },
  {
    id:'fth_sa_x04', branch:'FAITH', sub:'SOLARIS', tier:5, cost:25,
    requires:['fth_sa04'],
    effect:{ SPECIAL:'fth_active_solar_blessing', atmosRecoveryMult:1.3 },
    name:'太阳祝福仪式', nameEn:'Solar Blessing Ceremony',
    desc:'在特定日期举行的大型仪式，据说可以"净化"空气和土地。举行后的监测数据确实显示辐射有短暂下降。原因不明。科学家们写了报告，选择了不发表。'
  },
  {
    id:'fth_sa_x05', branch:'FAITH', sub:'SOLARIS', tier:6, cost:25,
    requires:['fth_sa05'],
    effect:{ divineWillMult:1.5, collapseThreshBonus:-10 },
    name:'先知直播宣讲', nameEn:'Oracle Live Broadcast Ministry',
    desc:'先知通过全城广播进行实时宣讲。效果很好——不是因为信徒变得更虔诚了，而是因为他们变得更平静了。平静和虔诚在数据上很难区分。没有人试图区分它们。'
  },
  {
    id:'fth_sa_x06', branch:'FAITH', sub:'SOLARIS', tier:7, cost:50,
    requires:['fth_sa06'],
    effect:{ tempMaxBonus:60, radDamageMult:0.5 },
    beContrib:true,
    name:'热量神圣转化炉二期', nameEn:'Solar Heat Converter Phase II',
    desc:'第二代热量转化炉效率提升了40%，输出的能量带着更强的"圣光特质"——这是神职人员对它的描述，物理学家用了另一个词：辐射。两种描述都不准确，也都没错。'
  },
  {
    id:'fth_sa_x07', branch:'FAITH', sub:'SOLARIS', tier:8, cost:50,
    requires:['fth_sa07'],
    effect:{ collapseThreshBonus:-20, popGrowthMult:1.3 },
    beContrib:true,
    name:'圣火永续工程', nameEn:'Eternal Flame Engineering Project',
    desc:'工程上确保圣火永不熄灭的基础设施完工。备用燃料可以维持一千年。先知们在竣工仪式上很高兴。其中一位老先知在私下里说：当圣火变成一项工程，它还圣吗？没有人回应他。'
  },
  {
    id:'fth_sa_x08', branch:'FAITH', sub:'SOLARIS', tier:9, cost:50,
    requires:['fth_sa08'],
    effect:{ radDamageMult:0.25, SPECIAL:'fth_active_solar_surge' },
    beContrib:true,
    name:'太阳涌现仪式', nameEn:'Solar Surge Rite',
    desc:'集合全体先知力量的终极仪式，可以在极端危机时触发短暂的魔法爆发。每次使用都让魔法效能加速衰退。先知们知道这件事，但没有人建议不使用它，因为每次都是真正的危机。'
  },

  // ── NOCTIS 横向扩展（暗夜派，tier 2-8）────────────────────────
  {
    id:'fth_nb_x01', branch:'FAITH', sub:'NOCTIS', tier:2, cost:10,
    requires:['fth_nb01'],
    effect:{ tempMaxBonus:20, collapseThreshBonus:-5 },
    name:'暗夜冥想技术', nameEn:'Night Meditation Techniques',
    desc:'引导信徒在极夜中进行长时间冥想。冥想者说他们在黑暗里遇见了某种东西，但描述各不相同，彼此无法理解对方的描述。教派认为这很正常：黑暗里每个人遇见的，都是自己的那部分黑暗。'
  },
  {
    id:'fth_nb_x02', branch:'FAITH', sub:'NOCTIS', tier:3, cost:10,
    requires:['fth_nb02'],
    effect:{ radDamageMult:0.75, tidalDamageMult:0.75 },
    name:'寒冬生存礼仪', nameEn:'Winter Survival Liturgy',
    desc:'将极寒生存技术包装成神圣礼仪——不是为了欺骗信徒，而是因为这样人们在寒冷中能坚持更久。行为相同，意义不同，结果也不同。信念有时候比技术更耐用。'
  },
  {
    id:'fth_nb_x03', branch:'FAITH', sub:'NOCTIS', tier:4, cost:25,
    requires:['fth_nb03'],
    effect:{ popGrowthMult:1.15, dehydRateMult:1.25 },
    name:'暗夜派庇护所网络', nameEn:'Noctis Sanctuary Network',
    desc:'专为极热期建造的地下庇护所系统，由暗夜派管理。进入庇护所需要通过信仰审查。这让庇护所变成了一种选拔机制。谁被选中，谁被留在外面，有时候和信仰无关。'
  },
  {
    id:'fth_nb_x04', branch:'FAITH', sub:'NOCTIS', tier:5, cost:25,
    requires:['fth_nb04'],
    effect:{ SPECIAL:'fth_active_cold_invocation', tempMaxBonus:35 },
    name:'寒气召唤仪式', nameEn:'Cold Invocation Ceremony',
    desc:'在极热期以仪式召唤"寒气"——实质上是集中施法者的魔法力量进行局部降温。每次仪式结束后，参与者会有几天无法感受到冷暖。他们说这是"净化的代价"。'
  },
  {
    id:'fth_nb_x05', branch:'FAITH', sub:'NOCTIS', tier:6, cost:25,
    requires:['fth_nb05'],
    effect:{ divineWillMult:1.4, collapseThreshBonus:-12 },
    name:'夜语先知制度', nameEn:'Nocturnal Oracle System',
    desc:'只在夜间运作、只接受夜间来访者的先知体系。他们说夜晚让预言更清晰——因为白天有太多干扰让人看不到真相。这套系统产出的预言比日间先知的准确率高出12%。没有人知道原因。'
  },
  {
    id:'fth_nb_x06', branch:'FAITH', sub:'NOCTIS', tier:7, cost:50,
    requires:['fth_nb06'],
    effect:{ tempMinBonus:-60, collapseThreshBonus:-15 },
    beContrib:true,
    name:'极夜生存仪式化', nameEn:'Extreme Night Survival Liturgy',
    desc:'暗夜派将极夜生存技术发展到了极致：在零下一百度中活动、在完全黑暗中导航、在深度冬眠中保持部分意识。这些技术被包裹在繁复的仪式里，以至于旁观者看不出那是技术还是信仰。'
  },
  {
    id:'fth_nb_x07', branch:'FAITH', sub:'NOCTIS', tier:8, cost:50,
    requires:['fth_nb07'],
    effect:{ radDamageMult:0.5, atmosRecoveryMult:1.4 },
    beContrib:true,
    name:'黑暗净化气息', nameEn:'Dark Purification Breath',
    desc:'一套以呼吸为核心的魔法净化技术，据说能净化空气中的有害辐射。数据上，使用后辐射确实下降了一些。不多，但是真实的。没有任何理论可以解释这件事，所以它被归类为"信仰现象"。'
  },
  {
    id:'fth_nb_x08', branch:'FAITH', sub:'NOCTIS', tier:9, cost:50,
    requires:['fth_nb08'],
    effect:{ SPECIAL:'fth_active_long_sleep', collapseThreshBonus:-20 },
    beContrib:true,
    name:'长眠协议', nameEn:'Long Sleep Protocol',
    desc:'先知议会可以集体进入深度冬眠，跳过最危险的轨道期。他们在深眠中仍然可以进行某种程度的集体决策——或者说，是某种比清醒状态更纯粹的决策。他们不解释这是什么感觉。'
  },

  // ── 事件响应节点 EVENT ─────────────────────────────────────────
  {
    id:'fth_ev01', branch:'FAITH', sub:'EVENT', tier:4, cost:25,
    requires:['fth_b03'],
    unlockCondition:{ minChaosDuration:3 },
    effect:{ collapseThreshBonus:-15, divineWillMult:1.3 },
    name:'信仰危机应对仪式', nameEn:'Faith Crisis Response Rite',
    desc:'在社会动荡期，神权会举行特殊仪式来稳定信仰。效果很好。每次危机过后，信仰都更深了一点。一位神学家说，信仰被灾难磨砺，就像刀被磨刀石磨砺，变得更锋利，但也变得更薄了。'
  },
  {
    id:'fth_ev02', branch:'FAITH', sub:'EVENT', tier:5, cost:25,
    requires:['fth_b04'],
    unlockCondition:{ minYear:25 },
    effect:{ magicPotencyBoost:0.1, atmosRecoveryMult:1.2 },
    name:'魔法复苏节', nameEn:'Arcane Revival Festival',
    desc:'据说在特定星相时举行的仪式可以短暂增强魔法效能。准确率：不稳定。但每次举行之后，信徒们的状态都明显好转。也许增强的不是魔法，而是相信魔法的能力。'
  },
  {
    id:'fth_ev03', branch:'FAITH', sub:'EVENT', tier:6, cost:25,
    requires:['fth_b05'],
    unlockCondition:{ minYear:40 },
    effect:{ collapseThreshBonus:-18, popGrowthMult:1.15 },
    name:'40年神权纪念典礼', nameEn:'40-Year Theocracy Commemoration',
    desc:'神权统治四十年的纪念仪式。规模盛大，全民参与。一位历史学家在日记里写下：今天所有人都在庆祝一件没有人记得是如何开始的事情。他烧掉了那页日记。'
  },
  {
    id:'fth_ev04', branch:'FAITH', sub:'EVENT', tier:7, cost:50,
    requires:['fth_b06'],
    unlockCondition:{ minYear:60 },
    effect:{ SPECIAL:'fth_active_prophecy_chain', theocracyBoost:10 },
    beContrib:true,
    name:'预言链激活', nameEn:'Prophecy Chain Activation',
    desc:'将多位先知的预言串联起来，形成一套相互印证的叙事体系。叙事体系越完整，它就越难被质疑——不是因为它更正确，而是因为任何质疑都会找不到立足点，因为所有缺口都被其他预言填上了。'
  },
  {
    id:'fth_ev05', branch:'FAITH', sub:'EVENT', tier:5, cost:25,
    requires:['fth_b04'],
    unlockCondition:{ minYear:20 },
    effect:{ dehydRateMult:1.4, collapseThreshBonus:-10 },
    name:'神圣脱水仪式标准化', nameEn:'Sacred Dehydration Standardization',
    desc:'脱水协议被纳入神权管理，成为神圣仪式的一部分。人们更愿意服从神圣命令了，即使那个命令实质上是要求他们进入一种死亡相邻的状态。信仰降低了这件事的门槛。'
  },
  {
    id:'fth_ev06', branch:'FAITH', sub:'EVENT', tier:8, cost:50,
    requires:['fth_b07'],
    unlockCondition:{ minYear:75 },
    effect:{ collapseThreshBonus:-25, SPECIAL:'fth_active_grand_ceremony' },
    beContrib:true,
    name:'盛世大典', nameEn:'Grand Era Ceremony',
    desc:'当文明存续达到一定年数时，先知议会举行空前规模的庆典。魔法效能在典礼当天出现历史峰值，然后开始比以往更快地衰退。没有人公开讨论这件事。但每个参加过典礼的先知都知道。'
  },
  {
    id:'fth_ev07', branch:'FAITH', sub:'EVENT', tier:9, cost:50,
    requires:['fth_b08'],
    unlockCondition:{ minYear:100 },
    effect:{ skillPointMult:1.3, theocracyBoost:15 },
    beContrib:true,
    name:'百年神权稳固', nameEn:'Century of Theocratic Stability',
    desc:'神权统治一百年。没有革命，没有叛乱，没有裂变。一位历史学家试图写一篇关于这段历史的文章，发现他找不到任何足够戏剧性的事件可以描述。这本身就是这段历史最戏剧性的特征。'
  },
  {
    id:'fth_ev08', branch:'FAITH', sub:'EVENT', tier:8, cost:50,
    requires:['fth_b07'],
    unlockCondition:{ minYear:80 },
    effect:{ radDamageMult:0.45, tidalDamageMult:0.55 },
    beContrib:true,
    name:'神力壁垒巅峰', nameEn:'Divine Barrier Peak',
    desc:'魔法防护在衰退之前的最后一次全盛期。神职魔法师们将所有力量汇聚，构筑起有史以来最强的防护结界。那一年是魔法最辉煌的一年，也是它开始真正消亡的一年。'
  },
  {
    id:'fth_ev09', branch:'FAITH', sub:'EVENT', tier:6, cost:25,
    requires:['fth_b05'],
    unlockCondition:{ minYear:45 },
    effect:{ popGrowthMult:1.2, collapseThreshBonus:-12 },
    name:'第二代信徒成年礼', nameEn:'Second-Gen Believers Coming of Age',
    desc:'第一批从出生就在神权统治下成长的人进入成年。他们不知道神权之前的世界是什么样的，这让他们对神权的信仰比父辈更自然、更彻底，也更难从内部质疑。'
  },
  {
    id:'fth_ev10', branch:'FAITH', sub:'EVENT', tier:7, cost:50,
    requires:['fth_b06'],
    unlockCondition:{ minYear:65 },
    effect:{ SPECIAL:'fth_active_purge_doubt', collapseThreshBonus:-20 },
    beContrib:true,
    name:'疑惑净化运动', nameEn:'Doubt Purification Movement',
    desc:'一场由神权主导的社会运动，目的是"净化社会中的不信任情绪"。非常成功。成功之后，社会变得更稳定了，也更难产生新的先知了——因为新先知的产生，往往从一种不可解释的怀疑开始。'
  },

  // ── 跨代传承节点 LEGACY ────────────────────────────────────────
  {
    id:'fth_lg01', branch:'FAITH', sub:'LEGACY', tier:3, cost:10,
    requires:['fth_b02'],
    unlockCondition:{ minCivGen:3 },
    effect:{ divineWillMult:1.25, collapseThreshBonus:-8 },
    name:'前代神谕遗产', nameEn:'Prior Oracle Legacy',
    desc:'前代文明的神谕记录被整理传承。其中有些预言在当代才应验了，有些预言的意思直到现在仍然不明。被传承最多的不是答案，而是那些没有答案的问题。'
  },
  {
    id:'fth_lg02', branch:'FAITH', sub:'LEGACY', tier:5, cost:25,
    requires:['fth_lg01'],
    unlockCondition:{ minCivGen:3 },
    effect:{ theocracyBoost:12, collapseThreshBonus:-10 },
    name:'跨代神权连续性协议', nameEn:'Cross-Gen Theocratic Continuity',
    desc:'确保神权体制能跨越文明崩溃和重建的协议。体制比任何一代文明都更持久。第四代文明继承了第一代神权的律法，没有人知道当时为什么要制定那些律法，但所有人都在遵守它们。'
  },
  {
    id:'fth_lg03', branch:'FAITH', sub:'LEGACY', tier:7, cost:50,
    requires:['fth_lg02'],
    unlockCondition:{ minCivGen:4 },
    effect:{ magicPotencyBoost:-0.05, collapseThreshBonus:-20, divineWillMult:2.0 },
    beContrib:true,
    name:'神权累积代价显现', nameEn:'Theocratic Accumulation Cost Revealed',
    desc:'第四代文明发现，魔法的衰退速度在世代传承中加速了。每一代神权都在"使用"一些什么，而不是"积累"一些什么。这个发现被秘密归档。神权仍然有效，仍然需要。先知议会选择了继续。'
  },
  {
    id:'fth_lg04', branch:'FAITH', sub:'LEGACY', tier:9, cost:50,
    requires:['fth_lg03'],
    unlockCondition:{ minCivGen:5 },
    effect:{ SPECIAL:'fth_active_legacy_miracle' },
    beContrib:true,
    name:'第五代神权奇迹', nameEn:'5th Gen Theocratic Miracle',
    desc:'第五代文明在魔法几乎消失的情况下，出现了一次意外的魔法奇迹——规模小，无法重复，无法解释。神权将其解读为"魔法尚未完全离去"的证明。也许是，也许不是。但那天有人哭了。很久没有人哭了。'
  },
  {
    id:'fth_lg05', branch:'FAITH', sub:'LEGACY', tier:11, cost:100,
    requires:['fth_lg04'],
    unlockCondition:{ minCivGen:5, minYear:80 },
    effect:{ collapseThreshBonus:-30, skillPointMult:1.4 },
    beContrib:true,
    name:'无魔神权成熟体', nameEn:'Post-Magic Theocracy Mature Form',
    desc:'神权在没有魔法的情况下仍然完整运转。这件事本身成了新的信仰基础：神权不依赖神迹，神权本身就是神迹。先知们学会了如何在不感受到魔法的情况下继续充当先知。这需要一种特殊的勇气，或者特殊的麻木。'
  },
  {
    id:'fth_lg06', branch:'FAITH', sub:'LEGACY', tier:13, cost:150,
    requires:['fth_lg05'],
    unlockCondition:{ minCivGen:6, minYear:110 },
    effect:{ SPECIAL:'be_trigger_faith', collapseThreshBonus:-35 },
    beContrib:true,
    name:'神权终态确立', nameEn:'Final Theocratic Form Established',
    desc:'神权进入最终形态：完整、稳固、永续、空洞。它保护着所有人，控制着所有人，管理着所有人。先知的位置有人坐着，神殿的门是开着的，仪式每天都在进行。权者自神，神者无权。'
  },
  {
    id:'fth_lg07', branch:'FAITH', sub:'LEGACY', tier:14, cost:150,
    requires:['fth_lg06'],
    unlockCondition:{ minCivGen:6, minYear:130 },
    effect:{ collapseThreshBonus:-40, dehydRateMult:2.0, popGrowthMult:1.5 },
    beContrib:true,
    name:'永恒神权纪念碑', nameEn:'Eternal Theocracy Monument',
    desc:'刻在最坚硬材料上、建造在最稳固地基上的神权宣言。它会比任何文明都活得更长。几千年后，当那块石头被某个不知道神权是什么的存在发现时，上面的文字仍然清晰：权者自神，神者无权。没有人知道这句话是悲剧还是真理。也许两者都是。'
  },
];

// ================================================================
// 🌑 VOID 补全  43 → 100 (+57)
// ================================================================
const VOID_EXT = [

  // ── 主干分叉节点 BACKBONE_ALT ─────────────────────────────────
  {
    id:'vd_ba04', branch:'VOID', sub:'BACKBONE', tier:4, cost:25,
    requires:['vd_b03'],
    effect:{ entropyDecayBonus:5, collapseThreshBonus:-8 },
    name:'信号净化协议', nameEn:'Signal Sanitization Protocol',
    desc:'系统性消除文明产生的所有可探测信号。第一阶段完成后，一位工程师意识到：他们为了不被发现，让自己变得越来越像什么都没有。他想了很久，最终认为这是正确的方向。'
  },
  {
    id:'vd_ba05', branch:'VOID', sub:'BACKBONE', tier:5, cost:25,
    requires:['vd_b04'],
    effect:{ entropyGainMult:0.6, undergroundCap:2.2 },
    name:'无痕建设标准', nameEn:'Traceless Construction Standard',
    desc:'所有建设活动必须满足"零可见度"标准——不产生热痕迹，不产生电磁干扰，不在地表留下印迹。建造难度大幅增加，但文明的存在感在宇宙中降到了新低。这是值得的。'
  },
  {
    id:'vd_ba06', branch:'VOID', sub:'BACKBONE', tier:6, cost:25,
    requires:['vd_b05'],
    effect:{ entropyDecayBonus:7, radDamageMult:0.55 },
    name:'被动防御最大化', nameEn:'Passive Defense Maximization',
    desc:'不主动反制任何威胁，而是最大化被动防御能力。这是一种极端的谦逊——我们不值得被攻击，因为我们不值得被发现，因为我们不存在。这套逻辑在数学上是完整的。'
  },
  {
    id:'vd_ba07', branch:'VOID', sub:'BACKBONE', tier:7, cost:50,
    requires:['vd_b06'],
    effect:{ SPECIAL:'vd_active_entropy_purge', entropyDecayBonus:12 },
    beContrib:true,
    name:'熵值紧急清零', nameEn:'Emergency Entropy Purge',
    desc:'当暴露风险达到警戒线时，可以紧急执行大规模熵值清除——代价是临时关闭部分文明基础功能。文明在那几年里更接近死了。但那是有意为之的，这让它和真正的死不同。'
  },
  {
    id:'vd_ba08', branch:'VOID', sub:'BACKBONE', tier:8, cost:50,
    requires:['vd_b07'],
    effect:{ entropyDecayBonus:10, entropyGainMult:0.3 },
    beContrib:true,
    name:'宇宙噪声融合协议', nameEn:'Cosmic Noise Integration Protocol',
    desc:'让文明的所有技术输出与宇宙微波背景辐射的统计特征完全一致。从信息论角度，文明已经不可区分于物理背景。文明还在运转，但已经对宇宙来说"不存在"了。没有人讨论这件事的意义。'
  },
  {
    id:'vd_ba09', branch:'VOID', sub:'BACKBONE', tier:9, cost:50,
    requires:['vd_b08'],
    effect:{ entropyGainMult:0.2, collapseThreshBonus:-15 },
    beContrib:true,
    name:'存在最小化理论完成', nameEn:'Existence Minimization Theory Complete',
    desc:'关于如何将文明存在感降至物理极限的完整理论体系建立完成。它很美，从纯理论角度看。美丽和正确的理论，告诉你如何让自己消失。这需要一种特殊的诗意，或者绝望。'
  },
  {
    id:'vd_ba10a', branch:'VOID', sub:'BACKBONE', tier:10, cost:100,
    requires:['vd_b09'],
    effect:{ SPECIAL:'vd_active_void_collapse' },
    beContrib:true,
    name:'虚空收缩协议', nameEn:'Void Collapse Protocol',
    desc:'将所有文明活动压缩到理论最小体积。执行后，文明占用的空间、能量、信息都降到极限。有人描述这个过程像一颗星球学会了把自己缩进一粒尘埃。他们说这个比喻，带着比喻该有的沉默。'
  },

  // ── WATCHER 横向扩展（观察者，tier 2-8）────────────────────────
  {
    id:'vd_wa_x01', branch:'VOID', sub:'WATCHER', tier:2, cost:10,
    requires:['vd_wa01'],
    effect:{ entropyDecayBonus:4, entropyGainMult:0.7 },
    name:'感知优先级重排', nameEn:'Perception Priority Reordering',
    desc:'训练自己感知而不行动，观察而不干预。这需要一种反本能的自律——人类的本能是看到威胁就反应，而观察者路线要求你看到威胁后更深地藏起来。这需要很长时间才能做到自然。'
  },
  {
    id:'vd_wa_x02', branch:'VOID', sub:'WATCHER', tier:3, cost:10,
    requires:['vd_wa02'],
    effect:{ radDamageMult:0.5, entropyGainMult:0.65 },
    name:'辐射被动转化材料', nameEn:'Passive Radiation Conversion Material',
    desc:'不屏蔽辐射，而是将其转化为无害形式。文明不对环境施加任何可探测的力，只是默默地转化从外部来的一切。这让文明越来越像一块海绵，而不是一面墙。'
  },
  {
    id:'vd_wa_x03', branch:'VOID', sub:'WATCHER', tier:4, cost:25,
    requires:['vd_wa03'],
    effect:{ tidalDamageMult:0.65, collapseThreshBonus:-10 },
    name:'潮汐顺应架构', nameEn:'Tidal Compliance Architecture',
    desc:'建筑设计原则：不抵抗潮汐应力，而是设计成能随应力变形的弹性结构。建筑在潮汐高峰期会轻微弯曲，像草在风中弯腰。居民说住在里面感觉很奇怪，但也有点像活着。'
  },
  {
    id:'vd_wa_x04', branch:'VOID', sub:'WATCHER', tier:5, cost:25,
    requires:['vd_wa04'],
    effect:{ SPECIAL:'vd_active_deep_scan', predAccuracyBonus:20 },
    name:'被动宇宙深度扫描', nameEn:'Passive Deep Space Scan',
    desc:'一套只接收不发送的被动扫描系统，可以监测到极远距离的天文事件。它感知到了很多东西。其中有一些东西，感知到之后，文明决定藏得更深了。没有人说那是什么。'
  },
  {
    id:'vd_wa_x05', branch:'VOID', sub:'WATCHER', tier:6, cost:25,
    requires:['vd_wa05'],
    effect:{ entropyDecayBonus:8, entropyGainMult:0.4 },
    name:'信息单向阀完善', nameEn:'Information One-Way Valve Completion',
    desc:'完善单向信息流系统，确保任何信息只能进入而不能流出。文明像一个巨大的感受器，吸收一切，不表达任何东西。这在信息论上是一种特殊的存在形式：只有输入，没有输出。'
  },
  {
    id:'vd_wa_x06', branch:'VOID', sub:'WATCHER', tier:7, cost:50,
    requires:['vd_wa06'],
    effect:{ collapseThreshBonus:-15, entropyGainMult:0.2 },
    beContrib:true,
    name:'绝对被动状态', nameEn:'Absolute Passive State',
    desc:'文明进入理论上可能的最低主动度状态。所有活动都是被动的——被迫的代谢、被动的防御、被动的存在。这不是死亡，只是接近死亡的程度足以让宇宙把你忽略。'
  },
  {
    id:'vd_wa_x07', branch:'VOID', sub:'WATCHER', tier:8, cost:50,
    requires:['vd_wa07'],
    effect:{ entropyDecayBonus:14, entropyGainMult:0.15 },
    beContrib:true,
    name:'宇宙观察者形态', nameEn:'Cosmic Observer Form',
    desc:'文明完整地演化为"观察者"形态：只感知，只记录，不干预，不表达，不改变任何东西。宇宙中有文明存在，但宇宙不知道。文明知道宇宙，但宇宙不知道文明。这是一种单方面的关系，像单向的爱，只是比那更冷。'
  },
  {
    id:'vd_wa_x08', branch:'VOID', sub:'WATCHER', tier:9, cost:50,
    requires:['vd_wa08'],
    effect:{ SPECIAL:'vd_active_perfect_stillness', entropyDecayBonus:18 },
    beContrib:true,
    name:'完全静止协议', nameEn:'Perfect Stillness Protocol',
    desc:'文明的存在波动趋近于零。在统计意义上，这个星球上的文明和不存在没有区别。只有他们自己知道他们还在。这个知道，是他们最后拥有的东西。'
  },

  // ── HUNTER 横向扩展（猎手，tier 2-8）──────────────────────────
  {
    id:'vd_ht_x01', branch:'VOID', sub:'HUNTER', tier:2, cost:10,
    requires:['vd_ht01'],
    effect:{ predAccuracyBonus:10, entropyDecayBonus:3 },
    name:'威胁分类体系', nameEn:'Threat Classification System',
    desc:'将所有已知威胁按危险程度和可打击性分类。制作这套分类体系的人后来说，最困难的部分不是给威胁分类，而是给"打击行为本身"分类——他们一直不确定把它归在哪一栏。'
  },
  {
    id:'vd_ht_x02', branch:'VOID', sub:'HUNTER', tier:3, cost:10,
    requires:['vd_ht02'],
    effect:{ radDamageMult:0.5, tidalDamageMult:0.7 },
    name:'被动防御附加武器层', nameEn:'Passive Defense Weapon Layer',
    desc:'在被动防御系统的外层附加了一套被动武器系统——不主动攻击，但会自动响应任何接近信号。这让防御和攻击之间的边界变得模糊了。制定这套系统的人认为这是进步，因为现实本身就没有清晰的边界。'
  },
  {
    id:'vd_ht_x03', branch:'VOID', sub:'HUNTER', tier:4, cost:25,
    requires:['vd_ht03'],
    effect:{ SPECIAL:'vd_active_sun_scan', entropyDecayBonus:4 },
    name:'恒星威胁实时评估', nameEn:'Real-Time Stellar Threat Assessment',
    desc:'持续实时评估三个太阳的威胁等级。系统运行后，文明第一次有了关于自己面对的威胁的清晰图像。这幅图像很美，也很可怕。大多数人选择不去看它。'
  },
  {
    id:'vd_ht_x04', branch:'VOID', sub:'HUNTER', tier:5, cost:25,
    requires:['vd_ht04'],
    effect:{ tempMaxBonus:40, radDamageMult:0.6 },
    name:'精准打击窗口计算', nameEn:'Precision Strike Window Calculation',
    desc:'计算每次打击的最优时机，使暴露风险最小化。算法完美，窗口精确。在窗口打击，然后藏起来，等待下一个窗口。这成了一种节奏，一种文明的节奏，像呼吸，只是呼吸里有武器。'
  },
  {
    id:'vd_ht_x05', branch:'VOID', sub:'HUNTER', tier:6, cost:25,
    requires:['vd_ht05'],
    effect:{ entropyDecayBonus:8, entropyGainMult:0.5 },
    name:'打击后快速隐匿协议', nameEn:'Post-Strike Rapid Concealment',
    desc:'在每次打击结束后立即执行的一套最小化熵值程序。消除所有打击痕迹，归还所有被打乱的信号特征。完成后，从外部看什么都没有发生。只有文明自己知道它做了什么。这开始成为一种负担。'
  },
  {
    id:'vd_ht_x06', branch:'VOID', sub:'HUNTER', tier:7, cost:50,
    requires:['vd_ht06'],
    effect:{ SPECIAL:'vd_active_cold_strike', tempMinBonus:-40 },
    beContrib:true,
    name:'冷打击技术', nameEn:'Cold Strike Technology',
    desc:'一种不产生热痕迹的打击技术，在暗物质层面操作，不留下任何电磁记录。使用后，目标受影响，但没有任何可观测的打击事件发生。这让打击从道德上变得更方便了。文明没有讨论这件事是否合理。'
  },
  {
    id:'vd_ht_x07', branch:'VOID', sub:'HUNTER', tier:8, cost:50,
    requires:['vd_ht07'],
    effect:{ entropyDecayBonus:12, entropyGainMult:0.6 },
    beContrib:true,
    name:'攻击性隐匿平衡', nameEn:'Aggressive Concealment Balance',
    desc:'在攻击性和隐匿性之间找到了一种平衡：攻击，但不让攻击成为暴露的证据。这需要的技术精度极高，更需要的是一种心理上的平静——在杀死什么的时候，像什么都没做一样平静。'
  },
  {
    id:'vd_ht_x08', branch:'VOID', sub:'HUNTER', tier:9, cost:50,
    requires:['vd_ht08'],
    effect:{ SPECIAL:'vd_active_hunter_burst', entropyDecayBonus:16 },
    beContrib:true,
    name:'猎手终极冲刺', nameEn:'Hunter Final Sprint',
    desc:'集中所有打击能力进行一次全力行动，可以对目标造成极大影响，同时产生大量熵值。这是一次赌注——赌你在暴露之前就完成了所有需要完成的事情。有时候赌赢了，有时候没有。'
  },

  // ── 事件响应节点 EVENT ─────────────────────────────────────────
  {
    id:'vd_ev01', branch:'VOID', sub:'EVENT', tier:4, cost:25,
    requires:['vd_b03'],
    unlockCondition:{ minChaosDuration:5 },
    effect:{ entropyDecayBonus:6, collapseThreshBonus:-10 },
    name:'混乱纪元隐匿加强', nameEn:'Chaos Era Enhanced Concealment',
    desc:'在混乱纪元，整个宇宙的噪声背景升高，这让文明的隐匿变得相对更容易。文明学会了如何利用混乱——不去应对它，而是藏在它后面。混乱成了一种保护色。'
  },
  {
    id:'vd_ev02', branch:'VOID', sub:'EVENT', tier:5, cost:25,
    requires:['vd_b04'],
    unlockCondition:{ minYear:20 },
    effect:{ entropyGainMult:0.55, undergroundCap:2.8 },
    name:'地下城市完全化', nameEn:'Complete Underground Civilization',
    desc:'所有地表活动完全转移至地下。地表变成了一片精心维护的废土——不是真的废弃，而是精心设计的废弃，每一块看起来自然的岩石背后都有人工维护的系统。'
  },
  {
    id:'vd_ev03', branch:'VOID', sub:'EVENT', tier:6, cost:25,
    requires:['vd_b05'],
    unlockCondition:{ minYear:40 },
    effect:{ entropyDecayBonus:8, radDamageMult:0.5 },
    name:'四十年沉默里程碑', nameEn:'40-Year Silence Milestone',
    desc:'沉默了四十年。没有信号泄漏，没有意外暴露，没有任何可观测的文明行为。从外部看，这是一颗死星。从内部看，文明一直在运转。只是它的运转越来越像自言自语。'
  },
  {
    id:'vd_ev04', branch:'VOID', sub:'EVENT', tier:7, cost:50,
    requires:['vd_b06'],
    unlockCondition:{ minYear:60 },
    effect:{ SPECIAL:'vd_active_camo_burst', entropyDecayBonus:14 },
    beContrib:true,
    name:'全域伪装强化波', nameEn:'Global Camouflage Burst',
    desc:'当感知网格探测到可疑信号时，可以触发全域伪装强化——临时将文明的所有可见特征降至最低。执行期间，文明会有短暂的通信中断。在那段时间里，文明内部也是沉默的。'
  },
  {
    id:'vd_ev05', branch:'VOID', sub:'EVENT', tier:5, cost:25,
    requires:['vd_b04'],
    unlockCondition:{ minYear:25 },
    effect:{ collapseThreshBonus:-12, entropyGainMult:0.45 },
    name:'虚空生存第一代', nameEn:'Void Survival First Generation',
    desc:'第一批从出生就在零熵文明里成长的人进入成年。他们从未见过节日，从未听过广播，从未在公开场合唱过歌。他们不知道这些东西，所以也不觉得缺少它们。这是有意的。'
  },
  {
    id:'vd_ev06', branch:'VOID', sub:'EVENT', tier:8, cost:50,
    requires:['vd_b07'],
    unlockCondition:{ minYear:80 },
    effect:{ SPECIAL:'vd_active_entropy_zero', entropyDecayBonus:20 },
    beContrib:true,
    name:'熵值零点突破', nameEn:'Entropy Zero Breakthrough',
    desc:'文明首次将熵值降至个位数。在那一刻，某个遥远的被动传感器探测到了三体星系，又把它和背景噪声区分不开，继续扫向下一个方向。文明得救了，不是因为它足够强大，而是因为它足够像什么都没有。'
  },
  {
    id:'vd_ev07', branch:'VOID', sub:'EVENT', tier:6, cost:25,
    requires:['vd_b05'],
    unlockCondition:{ minYear:35 },
    effect:{ popGrowthMult:0.9, entropyDecayBonus:6 },
    name:'自愿人口减少运动', nameEn:'Voluntary Population Reduction Movement',
    desc:'文明中出现了一种思潮：主动减少人口，以降低存在的痕迹。参与者不觉得这悲哀，他们觉得这是一种奉献。也许是，也许这种想法本身就是虚空哲学渗透到个人层面之后不可避免的产物。'
  },
  {
    id:'vd_ev08', branch:'VOID', sub:'EVENT', tier:7, cost:50,
    requires:['vd_b06'],
    unlockCondition:{ minYear:55 },
    effect:{ entropyDecayBonus:10, tidalDamageMult:0.5 },
    beContrib:true,
    name:'被动生存技术巅峰', nameEn:'Passive Survival Technology Peak',
    desc:'所有不产生可观测副作用的生存技术都达到了已知极限。文明在理论上已经可以维持生存而不被发现。但"可以维持生存"和"想要维持生存"之间，随着时间推移，距离越来越难以判断。'
  },
  {
    id:'vd_ev09', branch:'VOID', sub:'EVENT', tier:8, cost:50,
    requires:['vd_b07'],
    unlockCondition:{ minYear:70 },
    effect:{ entropyGainMult:0.18, collapseThreshBonus:-18 },
    beContrib:true,
    name:'不可见文明认定', nameEn:'Invisible Civilization Certification',
    desc:'内部评估确认：文明已达到"宇宙不可见"标准。庆典在地下举行，全程无声，不产生任何可探测信号。出席者都知道这是历史性的一刻。他们在黑暗中相视而笑，没有人知道那个笑容里有什么。'
  },
  {
    id:'vd_ev10', branch:'VOID', sub:'EVENT', tier:9, cost:50,
    requires:['vd_b08'],
    unlockCondition:{ minYear:95, maxEntropy:30 },
    effect:{ SPECIAL:'vd_active_perfect_void', entropyDecayBonus:22 },
    beContrib:true,
    name:'完美虚空状态', nameEn:'Perfect Void State',
    desc:'文明进入完美虚空状态，理论上不可被任何手段探测。这是文明历史上最安全的时刻，也是最孤独的时刻——因为完全的安全需要完全的不被感知，而不被感知意味着，对宇宙来说，你从未存在。'
  },

  // ── 跨代传承节点 LEGACY ────────────────────────────────────────
  {
    id:'vd_lg01', branch:'VOID', sub:'LEGACY', tier:3, cost:10,
    requires:['vd_b02'],
    unlockCondition:{ minCivGen:3 },
    effect:{ entropyDecayBonus:5, entropyGainMult:0.75 },
    name:'虚空哲学代际传承', nameEn:'Void Philosophy Cross-Gen Inheritance',
    desc:'每一代文明都更深地接受了虚空哲学。第三代文明的孩子从小被教导：不被看见是生存的前提，存在是一种需要谨慎使用的权利。这些孩子长大后，走路都比父辈更轻。'
  },
  {
    id:'vd_lg02', branch:'VOID', sub:'LEGACY', tier:5, cost:25,
    requires:['vd_lg01'],
    unlockCondition:{ minCivGen:3 },
    effect:{ entropyGainMult:0.5, undergroundCap:3.0 },
    name:'跨代隐匿技术积累', nameEn:'Cross-Gen Concealment Accumulation',
    desc:'每代文明都将自己的隐匿技术传给下一代，并要求下一代做到更好。技术在累积，但文明在每次传递中也丢失了一点什么——某种对地表的记忆，对光的记忆，对被看见的记忆。'
  },
  {
    id:'vd_lg03', branch:'VOID', sub:'LEGACY', tier:7, cost:50,
    requires:['vd_lg02'],
    unlockCondition:{ minCivGen:4 },
    effect:{ entropyDecayBonus:15, entropyGainMult:0.35, collapseThreshBonus:-12 },
    beContrib:true,
    name:'四代虚空积累效应', nameEn:'4-Gen Void Accumulation Effect',
    desc:'四代文明的虚空哲学积累带来了一种奇特效应：文明越来越不需要主动努力就能保持低熵状态，就像一个人学会了在睡觉时保持警觉。但这种状态消耗的，是文明主动存在的意志。'
  },
  {
    id:'vd_lg04', branch:'VOID', sub:'LEGACY', tier:9, cost:50,
    requires:['vd_lg03'],
    unlockCondition:{ minCivGen:5 },
    effect:{ SPECIAL:'vd_active_void_heritage', entropyDecayBonus:25 },
    beContrib:true,
    name:'第五代虚空遗产激活', nameEn:'5th Gen Void Heritage Activation',
    desc:'第五代文明继承了前四代积累的虚空技术，可以激活一种被称为"虚空遗产"的能力——短暂将文明的存在感降至绝对零点，持续时间短暂但完整。在那段时间里，文明经历了真正的不存在。所有经历过这件事的人都说：那很安静。'
  },
  {
    id:'vd_lg05', branch:'VOID', sub:'LEGACY', tier:11, cost:100,
    requires:['vd_lg04'],
    unlockCondition:{ minCivGen:5, minYear:75 },
    effect:{ entropyDecayBonus:30, entropyGainMult:0.15, collapseThreshBonus:-20 },
    beContrib:true,
    name:'五代虚空完全体', nameEn:'5-Gen Void Complete Form',
    desc:'五代积累的虚空哲学形成了完全体。文明不再需要"努力"保持低熵——低熵状态成了文明的本能，就像呼吸一样自然，不需要思考，不需要选择，只是存在，只是消失。'
  },
  {
    id:'vd_lg06', branch:'VOID', sub:'LEGACY', tier:13, cost:150,
    requires:['vd_lg05'],
    unlockCondition:{ minCivGen:6, minYear:100 },
    effect:{ SPECIAL:'be_trigger_void', entropyDecayBonus:35 },
    beContrib:true,
    name:'虚空遗产最终形态', nameEn:'Void Legacy Final Form',
    desc:'文明到达了虚空哲学的终点：不只是让宇宙看不见自己，而是让自己也看不见自己。没有历史，没有记忆，没有名字。行星还在转，地下还有人，但没有人知道曾经发生过什么。我们成功消失了，彻底地……'
  },
  {
    id:'vd_lg07', branch:'VOID', sub:'LEGACY', tier:14, cost:150,
    requires:['vd_lg06'],
    unlockCondition:{ minCivGen:6, minYear:120 },
    effect:{ entropyDecayBonus:40, entropyGainMult:0.05, radDamageMult:0.05 },
    beContrib:true,
    name:'完美的尸体·继承者', nameEn:'Perfect Corpse · Inheritor',
    desc:'六代文明的终点与第一代的终点相同：完美消失。但这一次，连消失的记忆都消失了。第一代文明在消失时还知道自己在消失。第六代文明消失，连这个知道也消失了。这是更完整的完成，还是更深的失去，没有人能评价，因为评价需要记忆。'
  },
];

// ================================================================
// 补充主动技能到 SKILL_DEFS（接入 tech_tree_engine.js）
// ================================================================
const window_skill_defs = {
  // SCIENCE
  sci_active_overdrive:        { label:'Overdrive Protocol',       cd:10, costLabel:'10% population',       desc:'Overclock all science systems for 3 years. Temp range +20K, SP gain ×1.5. Unknown side effects.' },
  sci_active_emergency_reboot: { label:'Civilization Reboot',      cd:40, costLabel:'30% population',       desc:'Reset all social systems to optimal preset state. Collapses social stress to zero for 5 years.' },
  sci_active_emergency_shield: { label:'Emergency Thermal Shield', cd:12, costLabel:'15% population',       desc:'Deploy orbital thermal shield. Temp max +50K for 2 years. One-time deploy per activation.' },
  sci_active_gene_purge:       { label:'Emergency Gene Activation',cd:15, costLabel:'Irreversible mod',     desc:'Activate dormant survival genes. Permanent +10K temp tolerance. Cannot be reversed.' },
  sci_active_prediction_burst: { label:'Prediction Burst',         cd:8,  costLabel:'20 skill pts',         desc:'Spend 20 SP to instantly preview next 5 years of orbital configuration.' },
  sci_active_total_control:    { label:'Total Environmental Ctrl', cd:20, costLabel:'25% population',       desc:'Lock all environmental variables to optimal for 5 years. Requires year ≥ 100.' },
  sci_active_legacy_boost:     { label:'5th Gen Awakening Burst',  cd:25, costLabel:'20 skill pts',         desc:'Spend 20 SP to gain a massive prediction accuracy boost and SP gain ×2 for 3 years.' },
  // FAITH
  fth_active_divine_decree:    { label:'Emergency Divine Decree',  cd:8,  costLabel:'10% population',       desc:'Override all social processes. Force mass dehydration compliance for 2 years. Pop -10%.' },
  fth_active_mass_prayer:      { label:'Mass Prayer Sync',         cd:6,  costLabel:'5% population',        desc:'Synchronize all civilization in prayer. Magic potency +0.15 for 1 year. Social stability +20.' },
  fth_active_solar_blessing:   { label:'Solar Blessing',           cd:5,  costLabel:'5 skill pts',          desc:'Short arcane ceremony. Radiation -15% for 1 year. Requires solar worship nodes.' },
  fth_active_solar_surge:      { label:'Solar Surge Rite',         cd:15, costLabel:'20% population',       desc:'Full oracle power surge. All faith effects ×2 for 2 years. Magic potency -0.2 afterward.' },
  fth_active_prophecy_chain:   { label:'Prophecy Chain',           cd:10, costLabel:'15 skill pts',         desc:'Spend 15 SP to chain 3 oracle predictions. Next 3 era changes revealed in advance.' },
  fth_active_grand_ceremony:   { label:'Grand Era Ceremony',       cd:20, costLabel:'10% population',       desc:'Mass ceremony triggers magic potency peak. All temp/rad/tidal stress halved for 1 year.' },
  fth_active_purge_doubt:      { label:'Doubt Purification',       cd:12, costLabel:'15% population',       desc:'Social engineering campaign. Collapse threshold -25 for 5 years. Magic potency -0.05.' },
  fth_active_long_sleep:       { label:'Oracle Council Sleep',     cd:20, costLabel:'5% population',        desc:'Send all oracles into deep hibernation. Skip next CHAOS era. Pop -5%.' },
  fth_active_legacy_miracle:   { label:'5th Gen Miracle',          cd:50, costLabel:'Unrepeatable',         desc:'One-time miracle event. Magic potency +0.3. Can only be used once ever.' },
  // VOID
  vd_active_entropy_purge:     { label:'Entropy Emergency Purge',  cd:8,  costLabel:'20% population',       desc:'Emergency entropy reduction. Entropy -30 instantly. Requires shutting down functions for 2 years.' },
  vd_active_void_collapse:     { label:'Void Collapse Protocol',   cd:25, costLabel:'25% population',       desc:'Compress all civilization activity to minimum. Entropy -50. All growth halted for 3 years.' },
  vd_active_deep_scan:         { label:'Deep Space Passive Scan',  cd:5,  costLabel:'5 skill pts',          desc:'Spend 5 SP to activate deep scan. Reveals incoming threats 5 years in advance.' },
  vd_active_sun_scan:          { label:'Stellar Threat Assessment', cd:3, costLabel:'3 skill pts',           desc:'Spend 3 SP to get real-time threat level of all three suns.' },
  vd_active_cold_strike:       { label:'Cold Strike',              cd:10, costLabel:'20% population',       desc:'Traceless dark matter strike. Sun lum -20% for 4 years. Entropy +8 only (vs 20 for normal).' },
  vd_active_hunter_burst:      { label:'Hunter Final Sprint',      cd:20, costLabel:'40% population',       desc:'Maximum strike output. All suns -25% lum for 3 years. Entropy +40. High risk.' },
  vd_active_camo_burst:        { label:'Global Camouflage Burst',  cd:6,  costLabel:'10% population',       desc:'Emergency full camouflage. Entropy -20 instantly. Communication blackout for 1 year.' },
  vd_active_entropy_zero:      { label:'Entropy Zero Protocol',    cd:15, costLabel:'15% population',       desc:'Bring entropy to near-zero for 2 years. All damage halved while active.' },
  vd_active_perfect_stillness: { label:'Perfect Stillness',        cd:12, costLabel:'10% population',       desc:'Total halt of all detectable activity for 1 year. Entropy cannot increase during this period.' },
  vd_active_void_heritage:     { label:'Void Heritage Activation', cd:20, costLabel:'20 skill pts',         desc:'Spend 20 SP to activate 5-gen accumulated void energy. Entropy drops to 0 for 3 years.' },
  vd_active_perfect_void:      { label:'Perfect Void State',       cd:20, costLabel:'20% population',       desc:'Enter perfect undetectable state for 2 years. All incoming damage zeroed. Entropy locked at 0.' },
};

// ================================================================
// MERGE INTO EXISTING ARRAYS
// ================================================================
const _w = (typeof window !== 'undefined') ? window : {};

if (typeof SCIENCE_NODES !== 'undefined') {
  SCI_EXT.forEach(n => SCIENCE_NODES.push(n));
  FAITH_EXT.forEach(n => FAITH_NODES.push(n));
  VOID_EXT.forEach(n => VOID_NODES.push(n));

  // Rebuild ALL_NODES and NODE_MAP
  ALL_NODES.length = 0;
  SCIENCE_NODES.forEach(n => ALL_NODES.push(n));
  FAITH_NODES.forEach(n => ALL_NODES.push(n));
  VOID_NODES.forEach(n => ALL_NODES.push(n));
  ALL_NODES.forEach(n => { NODE_MAP[n.id] = n; });

  // Expose skill defs for engine to pick up
  _w._TECH_EXT_SKILL_DEFS = _w._TECH_EXT_SKILL_DEFS || {};
  Object.assign(_w._TECH_EXT_SKILL_DEFS, window_skill_defs);

  // If engine already loaded, merge immediately
  if (_w.TS) {
    Object.assign(_w._PENDING_SKILL_DEFS = _w._PENDING_SKILL_DEFS || {}, window_skill_defs);
  }

  // Update counts
  if (typeof NODE_COUNT !== 'undefined') {
    NODE_COUNT.SCIENCE = SCIENCE_NODES.length;
    NODE_COUNT.FAITH   = FAITH_NODES.length;
    NODE_COUNT.VOID    = VOID_NODES.length;
    NODE_COUNT.TOTAL   = ALL_NODES.length;
  }

  console.log('[TechTree Ext] merged · SCIENCE:', SCIENCE_NODES.length,
    '· FAITH:', FAITH_NODES.length, '· VOID:', VOID_NODES.length,
    '· TOTAL:', ALL_NODES.length);
} else {
  console.warn('[TechTree Ext] tech_tree_data.js must be loaded first');
}

})();
