// ================================================================
// TECH TREE ENGINE  v3.0  · TRISOLARIS
// 接入：在 main.html 的 <script src="main.js"> 之后插入：
//   <script src="tech_tree_data.js"></script>
//   <script src="tech_tree_engine.js"></script>
// ================================================================

(function () {
'use strict';

// ── Init timing ──────────────────────────────────────────────────
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', init);
else
  setTimeout(init, 400);

// ================================================================
// STATE
// ================================================================
const TS = {
  branch: null,
  skillPoints: 0,
  activeEffects: {},
  pendingEffects: {},
  unlockedIds: new Set(),
  specialFlags: new Set(),
  pinnedSkills: new Set(), // nodeIds pinned to HUD
  cooldowns: {},          // nodeId → remaining years
  strikeUsedCount: 0,
  beTriggered: false,
  // SCIENCE
  predictionAccuracy: 50,
  // FAITH
  magicPotency: 1.0,
  theocracyLevel: 0,
  divineWill: 50,
  // VOID
  entropyLevel: 50,
  // ENGINE
  engineActive: false,
  engineFuelRate: 0,
  engineDir: { x: 0, y: 0 },
  engineKeyDown: {},
  // Active skill state
  dormancyYearsLeft: 0,
  oraclePeekYears: [],      // array of upcoming era predictions
  orbitLockYearsLeft: 0,
  freezeYearsLeft: 0,
};
window.TS = TS;

const TIER_COST = {
  1:10,2:10,3:10, 4:25,5:25,6:25,
  7:50,8:50,9:50, 10:100,11:100,12:100,
  13:150,14:150,  15:200,
};

// ================================================================
// ACTIVE SKILL CATALOGUE
// Each entry: label, nameZh, desc, cost (fn→string), cd (years),
//             execute (fn), unlockFlag (special that gates it)
// ================================================================
const SKILL_CATALOGUE = {

  // ── SCIENCE ──────────────────────────────────────────────────
  emergency_dormancy_unlock: {
    label: 'Dormancy Protocol',
    nameZh: '冬眠协议',
    icon: '❄',
    desc: 'Put 60% of the population into biological hibernation. They are immune to temperature death for 3 years. Population resumes after awakening.',
    descZh: '将60%人口强制冬眠，冬眠期间免疫温度死亡，3年后自动苏醒。',
    costLabel: (ts) => '−60% population (当前: '+Math.round(window.populationReal||0)+'%)',
    cd: 10,
    branch: 'SCIENCE',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 5) { toast('POPULATION TOO LOW · 人口不足', false); return false; }
      window.populationReal = Math.max(3, p * 0.4);
      ts.dormancyYearsLeft = 3;
      ts.specialFlags.add('dormancy_active');
      toast('DORMANCY PROTOCOL · ' + Math.round(p*0.6) + '% 进入冬眠 · 3年温度免疫', true, 5000);
      return true;
    },
  },

  orbital_nudge_unlock: {
    label: 'Orbital Nudge',
    nameZh: '轨道微调',
    icon: '🔄',
    desc: 'Consume 25% population as propellant to apply a calculated velocity nudge to the planet. Direction is randomised — use the Planet Engine for precise control.',
    descZh: '消耗25%人口作为推进剂，对行星施加轨道微调脉冲。方向随机——精确控制请使用行星发动机。',
    costLabel: () => '−25% population',
    cd: 20,
    branch: 'SCIENCE',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 10) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = Math.max(2, p * 0.75);
      if (window.planet) {
        const angle = Math.random() * Math.PI * 2;
        const mag = 0.12 + Math.random() * 0.08;
        window.planet.vx += Math.cos(angle) * mag;
        window.planet.vy += Math.sin(angle) * mag;
      }
      toast('ORBITAL NUDGE · 轨道脉冲执行 · Δv applied', true, 4000);
      return true;
    },
  },

  orbit_stabilize_10yr: {
    label: 'Orbit Lock',
    nameZh: '轨道锁定',
    icon: '⊙',
    desc: 'Consume 30% population to deploy orbit-stabilisation thrusters. Suppresses chaotic orbital transitions for 10 years. Chaos index capped.',
    descZh: '消耗30%人口部署轨道稳定推进器，10年内抑制混乱纪元转变。',
    costLabel: () => '−30% population',
    cd: 30,
    branch: 'SCIENCE',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 15) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = Math.max(2, p * 0.7);
      ts.orbitLockYearsLeft = 10;
      ts.specialFlags.add('orbit_lock_active');
      toast('ORBIT LOCK · 轨道锁定 10 年 · 混乱指数受抑', true, 5000);
      return true;
    },
  },

  sun_lum_reduce_10pct_5yr: {
    label: 'Stellar Dimmer',
    nameZh: '恒星减光装置',
    icon: '☀',
    desc: 'Launch a reflective shroud array at a randomly selected sun, reducing its luminosity by 10% for 5 years. Moderate population cost.',
    descZh: '向随机一颗太阳发射反射幕，使其亮度降低10%持续5年。',
    costLabel: () => '−20% population',
    cd: 15,
    branch: 'SCIENCE',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 10) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = Math.max(2, p * 0.8);
      const suns = window.suns || [];
      if (!suns.length) { toast('NO SUNS FOUND', false); return false; }
      const sun = suns[Math.floor(Math.random() * suns.length)];
      const orig = sun.lum;
      sun.lum = Math.max(0.05, sun.lum * 0.9);
      setTimeout(() => { sun.lum = orig; }, 5 * 60000);
      toast('STELLAR DIMMER · ' + sun.name + ' −10% lum · 5年', true, 5000);
      return true;
    },
  },

  sun_extinguish_3yr: {
    label: 'Dark Strike',
    nameZh: '黑暗打击',
    icon: '◼',
    desc: 'Deploy a stellar-quench device targeting a random sun. Reduces luminosity by ~95% for 3 years. Extreme cold risk. After recovery the sun returns to normal.',
    descZh: '向随机太阳发射星体熄灭装置，亮度降低95%持续3年。极寒风险极高。',
    costLabel: () => '−35% population',
    cd: 20,
    branch: 'SCIENCE',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 15) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = Math.max(2, p * 0.65);
      ts.strikeUsedCount++;
      const suns = window.suns || [];
      if (!suns.length) { toast('NO SUNS FOUND', false); return false; }
      const sun = suns[Math.floor(Math.random() * suns.length)];
      const orig = sun.lum;
      sun.lum = 0.02;
      setTimeout(() => { sun.lum = orig; }, 3 * 60000);
      toast('DARK STRIKE · ' + sun.name + ' EXTINGUISHED · 3年 · 极寒警告', false, 7000);
      return true;
    },
  },

  // ── FAITH ─────────────────────────────────────────────────────
  oracle_preview_unlock: {
    label: 'Oracle Vision',
    nameZh: '神谕预视',
    icon: '👁',
    desc: 'The oracle council reads the magic flux to forecast the next 3 years\' era states. Costs skill points. Revealed in the status footer.',
    descZh: '先知议会解读魔法流动，预测未来3年的纪元状态。消耗技能点。',
    costLabel: () => '−15 skill pts',
    cd: 5,
    branch: 'FAITH',
    execute (ts) {
      if (ts.skillPoints < 15) { toast('INSUFFICIENT SKILL POINTS · 技能点不足', false); return false; }
      ts.skillPoints -= 15;
      // Simulate 3-year era forecast based on current chaos index
      const eras = [];
      for (let i = 0; i < 3; i++) {
        const r = Math.random();
        const chaosChance = window.currentEra === 'CHAOS' ? 0.65 : 0.35;
        eras.push(r < chaosChance ? 'CHAOS' : 'STABLE');
      }
      ts.oraclePeekYears = eras;
      const preview = eras.map((e, i) => 'Y+'+(i+1)+':'+e).join(' / ');
      toast('ORACLE · ' + preview, true, 8000);
      return true;
    },
  },

  era_preview_3yr: {
    label: 'Prophetic Sight',
    nameZh: '预言者之眼',
    icon: '⊕',
    desc: 'Deep prophecy. Consult the high council for a 5-year forecast. More accurate than Oracle Vision. Costs more skill points.',
    descZh: '深度预言，向高级先知议会请示未来5年纪元。比普通预言更准确。',
    costLabel: () => '−25 skill pts',
    cd: 3,
    branch: 'FAITH',
    execute (ts) {
      if (ts.skillPoints < 25) { toast('INSUFFICIENT SKILL POINTS', false); return false; }
      ts.skillPoints -= 25;
      const eras = [];
      for (let i = 0; i < 5; i++) {
        const base = window.currentEra === 'CHAOS' ? 0.6 : 0.3;
        eras.push(Math.random() < base ? 'CHAOS' : 'STABLE');
      }
      ts.oraclePeekYears = eras;
      const preview = eras.map((e,i)=>'Y+'+(i+1)+':'+e).join(' / ');
      toast('PROPHECY · ' + preview, true, 9000);
      return true;
    },
  },

  mass_hibernation_unlock: {
    label: 'Mass Hibernation',
    nameZh: '大规模冬眠',
    icon: '❄',
    desc: 'Arcane sleep ritual puts 50% of the population into magical hibernation for 2 years, granting temperature immunity. Magic potency decays faster.',
    descZh: '魔法睡眠仪式使50%人口进入魔法冬眠2年，温度免疫。魔法效能衰减加速。',
    costLabel: () => '−50% population',
    cd: 8,
    branch: 'FAITH',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 10) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = Math.max(3, p * 0.5);
      ts.dormancyYearsLeft = 2;
      ts.specialFlags.add('dormancy_active');
      ts.specialFlags.add('magic_potency_decay_accelerate');
      toast('MASS HIBERNATION · ' + Math.round(p*0.5) + '% 魔法冬眠 · 2年', true, 5000);
      return true;
    },
  },

  chaos_early_warning_2yr: {
    label: 'Flame Warning',
    nameZh: '火焰预兆',
    icon: '🔥',
    desc: 'Read the sacred flames to detect an incoming chaos period up to 2 years in advance. Costs divine will.',
    descZh: '读取圣火燃烧模式，提前最多2年感知混乱纪元到来。消耗神意值。',
    costLabel: () => '−20 divine will',
    cd: 4,
    branch: 'FAITH',
    execute (ts) {
      if (ts.divineWill < 20) { toast('DIVINE WILL TOO LOW · 神意不足', false); return false; }
      ts.divineWill = Math.max(0, ts.divineWill - 20);
      const isChaos = window.currentEra === 'CHAOS';
      const msg = isChaos
        ? 'FLAME WARNING · 当前正处混乱纪元 — 凶兆已至'
        : 'FLAME WARNING · 稳定纪元持续中 — 暂无异兆';
      toast(msg, !isChaos, 6000);
      return true;
    },
  },

  civilization_freeze_unlock: {
    label: 'Civiliz. Freeze',
    nameZh: '文明冰封',
    icon: '◈',
    desc: 'Invoke the Black Ice Covenant. The entire civilization enters magical stasis for 100 years, bypassing any dangerous orbital configuration. Population resumes at 10% on awakening. IRREVERSIBLE.',
    descZh: '触发黑冰契约，文明进入100年魔法封存，跳过危险轨道期。苏醒时人口为10%。不可逆。',
    costLabel: () => '−90% population + IRREVERSIBLE',
    cd: 999,
    branch: 'FAITH',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 20) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = 10;
      ts.freezeYearsLeft = 100;
      ts.specialFlags.add('civ_freeze_active');
      // Suppress temperature death during freeze
      ts.specialFlags.add('dormancy_active');
      toast('BLACK ICE · 文明冰封启动 · 100年封存 · 苏醒时人口=10%', false, 10000);
      return true;
    },
  },

  heatwave_early_warning_3yr: {
    label: 'Night Prophecy',
    nameZh: '永夜预言',
    icon: '🌑',
    desc: 'The Noctis priests sense an incoming extreme heat event up to 3 years ahead, giving time to prepare dehydration protocols.',
    descZh: '暗夜祭司感知即将到来的极热事件，提前3年预警，为脱水协议准备时间。',
    costLabel: () => '−10 skill pts',
    cd: 6,
    branch: 'FAITH',
    execute (ts) {
      if (ts.skillPoints < 10) { toast('INSUFFICIENT SKILL POINTS', false); return false; }
      ts.skillPoints -= 10;
      const temp = window.planetTemp || 285;
      const warning = temp > 400
        ? '⚠ HEAT INCOMING · 当前温度已升高 — 高危预警'
        : '☁ TEMPERATURE NOMINAL · 暂无极热风险';
      toast('NIGHT PROPHECY · ' + warning, temp <= 400, 7000);
      return true;
    },
  },

  // ── VOID ──────────────────────────────────────────────────────
  strike_unlock_basic: {
    label: 'Dark Strike I',
    nameZh: '黑暗打击 I',
    icon: '▸',
    desc: 'Basic stellar interference. Reduce target sun brightness by 15% for 3 years. Entropy rises by 8. Population cost is moderate.',
    descZh: '基础恒星干扰。目标太阳亮度降低15%持续3年，熵值+8。',
    costLabel: () => '−20% population · entropy +8',
    cd: 8,
    branch: 'VOID',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 10) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = Math.max(2, p * 0.8);
      ts.entropyLevel = Math.min(100, ts.entropyLevel + 8);
      ts.strikeUsedCount++;
      const suns = window.suns || [];
      if (!suns.length) { toast('NO SUNS', false); return false; }
      const sun = suns[Math.floor(Math.random()*suns.length)];
      const orig = sun.lum;
      sun.lum = Math.max(0.05, sun.lum * 0.85);
      setTimeout(() => { sun.lum = orig; }, 3 * 60000);
      toast('DARK STRIKE I · ' + sun.name + ' −15% · 3yr · ENT +8', false, 5000);
      return true;
    },
  },

  preemptive_strike_unlock: {
    label: 'Dark Strike II',
    nameZh: '黑暗打击 II',
    icon: '▶▶',
    desc: 'Upgraded strike. Deploys orbital weapons to cut a sun\'s luminosity by 40% for 5 years. Entropy +15. Significant population cost.',
    descZh: '升级版打击。轨道武器使太阳亮度降低40%持续5年，熵值+15。',
    costLabel: () => '−30% population · entropy +15',
    cd: 15,
    branch: 'VOID',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 15) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = Math.max(2, p * 0.7);
      ts.entropyLevel = Math.min(100, ts.entropyLevel + 15);
      ts.strikeUsedCount++;
      const suns = window.suns || [];
      if (!suns.length) { toast('NO SUNS', false); return false; }
      const sun = suns[Math.floor(Math.random()*suns.length)];
      const orig = sun.lum;
      sun.lum = Math.max(0.02, sun.lum * 0.6);
      setTimeout(() => { sun.lum = orig; }, 5 * 60000);
      toast('DARK STRIKE II · ' + sun.name + ' −40% · 5yr · ENT +15', false, 6000);
      return true;
    },
  },

  dark_matter_strike: {
    label: 'Dark Matter Burst',
    nameZh: '暗物质武器',
    icon: '◼◼',
    desc: 'Full-spectrum dark matter weapon. All three suns dim by 25% for 4 years. Entropy +35. Catastrophic population cost. The universe may notice.',
    descZh: '全谱系暗物质武器。三颗太阳全部亮度降低25%持续4年，熵值+35。宇宙可能注意到你。',
    costLabel: () => '−50% population · entropy +35',
    cd: 30,
    branch: 'VOID',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 20) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = Math.max(2, p * 0.5);
      ts.entropyLevel = Math.min(100, ts.entropyLevel + 35);
      ts.strikeUsedCount++;
      (window.suns || []).forEach(sun => {
        const orig = sun.lum;
        sun.lum = Math.max(0.02, sun.lum * 0.75);
        setTimeout(() => { sun.lum = orig; }, 4 * 60000);
      });
      toast('DARK MATTER BURST · ALL SUNS −25% · 4yr · ENT +35 · ⚠ EXPOSED', false, 8000);
      return true;
    },
  },

  entropy_reset_on_threshold: {
    label: 'Cosmic Purge',
    nameZh: '宇宙清洗',
    icon: '◌',
    desc: 'The Cosmic Court Protocol: sacrifice 20% population and 10 years\' worth of civilization data to wipe entropy back to 20. Use when exposure risk is critical.',
    descZh: '宇宙法庭协议：牺牲20%人口和10年文明数据，将熵值清零至20。暴露风险临界时使用。',
    costLabel: () => '−20% population · history cleared',
    cd: 12,
    branch: 'VOID',
    execute (ts) {
      const p = window.populationReal || 0;
      if (p < 10) { toast('POPULATION TOO LOW', false); return false; }
      window.populationReal = Math.max(2, p * 0.8);
      ts.entropyLevel = 20;
      // Wipe recent history
      if (window.history && window.history.length)
        window.history.splice(0, Math.min(10, window.history.length));
      toast('COSMIC PURGE · 熵值重置为 20 · 部分历史已清除', true, 6000);
      return true;
    },
  },

  dimension_reduction_30yr: {
    label: '2D Foil · Two-Dimensional Reduction',
    nameZh: '二向箔·降维',
    icon: '▣',
    desc: 'The final weapon. Initiate dimensional reduction of the Trisolaris system. All temperature damage becomes zero. A 30-year countdown begins after which the process completes. IRREVERSIBLE — the civilization and the suns enter two-dimensional space.',
    descZh: '终极武器。启动三体星系降维。温度伤害归零，30年倒计时后过程完成。不可逆——文明和太阳进入二维空间。',
    costLabel: () => 'IRREVERSIBLE · no return',
    cd: 9999,
    branch: 'VOID',
    execute (ts) {
      ts.specialFlags.add('dimension_reducing');
      ts.specialFlags.add('dormancy_active');   // temp death immune
      toast('⚠ 2D FOIL INITIATED · 降维倒计时 30 年 · 温度伤害归零 · 不可撤销', false, 12000);
      // Fade all suns toward white (2D effect)
      let t = 0;
      const iv = setInterval(() => {
        t += 0.005;
        if (t >= 1) { clearInterval(iv); return; }
        (window.suns||[]).forEach(s => {
          s.color = `rgba(255,255,255,${t})`;
        });
      }, 200);
      return true;
    },
  },

}; // end SKILL_CATALOGUE

// ================================================================
// YEAR TICK
// ================================================================
// ── SP mini-tick (every 0.1 game-year) ────────────────────────
window.techTreeSpTick = function () {
  const pop = window.populationReal || 0;
  const civ = window.civLevel || 1;
  const era = window.currentEra || 'STABLE';

  let earn = 0;
  if (!TS.branch) {
    // Pre-branch: small trickle so player can afford first node on selection
    earn = pop * 0.003 * civ;
  } else if (TS.branch === 'SCIENCE') {
    earn = pop * 0.008 * civ * (era === 'STABLE' ? 1.5 : 0.6);
  } else if (TS.branch === 'FAITH') {
    earn = pop * 0.008 * civ * (era === 'CHAOS' ? 1.5 : 0.8);
  } else if (TS.branch === 'VOID') {
    earn = (100 - pop) * 0.012 * (TS.entropyLevel < 40 ? 1.8 : 1.0);
  }

  const earnAmt = Math.max(0, earn * (TS.activeEffects.skillPointMult || 1));
  if (earnAmt > 0) {
    TS.skillPoints += earnAmt;
    if (earnAmt >= 0.8) _spFloat(earnAmt);   // show float only for meaningful amounts
  }
};

window.techTreeYearTick = function () {
  if (!TS.branch) return;
  applyPending();

  // SP earning is now handled by techTreeSpTick (every 0.1 year)
  // This tick handles cooldowns and effects only

  // Tick cooldowns
  for (const id in TS.cooldowns) {
    TS.cooldowns[id] = Math.max(0, (TS.cooldowns[id]||0) - 1);
    if (TS.cooldowns[id] <= 0) delete TS.cooldowns[id];
  }

  // Dormancy countdown
  if (TS.dormancyYearsLeft > 0) {
    TS.dormancyYearsLeft--;
    if (TS.dormancyYearsLeft <= 0) {
      TS.specialFlags.delete('dormancy_active');
      toast('DORMANCY ENDED · 冬眠结束 · 人口苏醒', true, 4000);
    }
  }

  // Orbit lock countdown
  if (TS.orbitLockYearsLeft > 0) {
    TS.orbitLockYearsLeft--;
    if (TS.orbitLockYearsLeft <= 0) {
      TS.specialFlags.delete('orbit_lock_active');
      toast('ORBIT LOCK EXPIRED · 轨道锁定解除', false, 3000);
    }
  }

  // Civ freeze countdown
  if (TS.freezeYearsLeft > 0) {
    TS.freezeYearsLeft--;
    if (TS.freezeYearsLeft <= 0) {
      TS.specialFlags.delete('civ_freeze_active');
      TS.specialFlags.delete('dormancy_active');
      window.populationReal = 10;
      toast('CIVILIZATION AWAKENED · 文明从冰封中苏醒 · 人口=10%', true, 6000);
    }
  }

  // VOID entropy
  if (TS.branch === 'VOID') {
    const decay = TS.activeEffects.entropyDecayBonus || 0;
    TS.entropyLevel = Math.max(0, TS.entropyLevel - decay * 0.1
      - (TS.unlockedIds.size * 0.05));
    TS.entropyLevel = Math.min(100,
      TS.entropyLevel + pop * 0.03 * (TS.activeEffects.entropyGainMult || 1));
    // High entropy warning
    if (TS.entropyLevel > 75 && !TS.specialFlags.has('entropy_warned')) {
      TS.specialFlags.add('entropy_warned');
      toast('⚠ ENTROPY CRITICAL · 熵值过高 — 暴露风险极大', false, 6000);
    }
    if (TS.entropyLevel < 60) TS.specialFlags.delete('entropy_warned');
  }

  // FAITH magic decay
  if (TS.branch === 'FAITH' && TS.specialFlags.has('magic_potency_decay_start')) {
    let r = 0.003;
    if (TS.specialFlags.has('magic_potency_decay_fast'))           r = 0.006;
    if (TS.specialFlags.has('magic_potency_decay_accelerate'))     r = 0.009;
    if (TS.specialFlags.has('magic_potency_decay_critical'))       r = 0.015;
    if (TS.specialFlags.has('magic_potency_near_zero'))            r = 0.025;
    if (TS.specialFlags.has('magic_potency_permanent_zero_after')) r = 1.0;
    TS.magicPotency = Math.max(0, TS.magicPotency - r);
  }

  // FAITH theocracy build & divine will
  if (TS.branch === 'FAITH') {
    if (TS.unlockedIds.size > 4)
      TS.theocracyLevel = Math.min(100,
        TS.theocracyLevel + 1.2 * (TS.activeEffects.divineWillMult || 1));
    const eraBonus = era === 'CHAOS' ? 3 : -1;
    TS.divineWill = Math.max(0, Math.min(100, TS.divineWill + eraBonus));
  }

  // SCIENCE prediction
  if (TS.branch === 'SCIENCE')
    TS.predictionAccuracy = Math.min(100,
      TS.predictionAccuracy + (TS.activeEffects.predAccuracyBonus || 0) * 0.05);

  // Orbit lock effect: reduce chaos probability
  if (TS.specialFlags.has('orbit_lock_active')) {
    // Nudge planet back toward a calmer velocity
    if (window.planet) {
      // Orbit-lock: gentle velocity damping while active
      window.planet.vx *= 0.996;
      window.planet.vy *= 0.996;
    }
  }

  checkBE();
  uiRefresh();
};

// ================================================================
// EFFECTS ENGINE
// ================================================================
function applyPending () {
  for (const k in TS.pendingEffects) {
    if (k === 'SPECIAL') continue;
    if (k.endsWith('Mult'))
      TS.activeEffects[k] = (TS.activeEffects[k] || 1) * TS.pendingEffects[k];
    else
      TS.activeEffects[k] = (TS.activeEffects[k] || 0) + TS.pendingEffects[k];
  }
  TS.pendingEffects = {};
  pushGlobals();
}

function rebuildEffects () {
  const a = {};
  TS.unlockedIds.forEach(id => {
    const n = getNode(id);
    if (!n?.effect) return;
    for (const k in n.effect) {
      if (k === 'SPECIAL') continue;
      if (k.endsWith('Mult')) a[k] = (a[k] || 1) * n.effect[k];
      else                    a[k] = (a[k] || 0) + n.effect[k];
    }
  });
  TS.activeEffects = a;
  pushGlobals();
}

function pushGlobals () {
  if (!window._bMax) return;
  window.TEMP_ABSOLUTE_MAX = window._bMax + (TS.activeEffects.tempMaxBonus || 0);
  window.TEMP_ABSOLUTE_MIN = Math.max(1,
    window._bMin + (TS.activeEffects.tempMinBonus || 0));
  // Temperature range bonus fed to getTempLimits via globals
  window._techTempRangeBonus = TS.activeEffects.tempRangeBonus || 0;
  window._techRadMult        = TS.activeEffects.radDamageMult   || 1;
  window._techTidalMult      = TS.activeEffects.tidalDamageMult || 1;
  window._techPopMult        = TS.activeEffects.popGrowthMult   || 1;
  window._techCollapseBonus  = TS.activeEffects.collapseThreshBonus || 0;
  window._techAtmosRecov     = TS.activeEffects.atmosRecoveryMult || 1;
  window._techAtmosErosion   = TS.activeEffects.atmosErosionMult  || 1;
  window._techDehydRate      = TS.activeEffects.dehydRateMult     || 1;
  window._techUGCap          = TS.activeEffects.undergroundCap    || null;
}

window.getTechMult   = (k, fb=1) => TS.activeEffects[k] ?? fb;
window.getTechBonus  = (k, fb=0) => TS.activeEffects[k] ?? fb;
window.hasTechFlag   = f => TS.specialFlags.has(f);
window.getTechBranch = () => TS.branch;

// ================================================================
// NODE UNLOCK
// ================================================================
window.unlockNode = function (id) {
  const n = getNode(id);
  if (!n) return;
  if (TS.unlockedIds.has(id)) { toast('ALREADY UNLOCKED · 已解锁', false); return; }
  if (TS.branch && n.branch !== TS.branch) {
    toast('BRANCH LOCKED · 已专精 ' + TS.branch, false); return;
  }
  if (!TS.branch) {
    TS.branch = n.branch;
    toast('BRANCH SELECTED · 专精: ' + n.branch + ' · 不可更改', true, 5000);
  }
  const cost = TIER_COST[n.tier] || 999;
  if (TS.skillPoints < cost) {
    toast('INSUFFICIENT POINTS · 需要 ' + cost + ' pts (当前 '+Math.floor(TS.skillPoints)+')', false); return;
  }
  for (const r of (n.requires || []))
    if (!TS.unlockedIds.has(r)) {
      toast('PREREQUISITE · 需先解锁: ' + (getNode(r)?.nameEn || r), false); return;
    }

  const uc = n.unlockCondition;
  if (uc) {
    const yr = window.gameTime || 0;
    if (uc.minYear && yr < uc.minYear) {
      toast('YEAR LOCK · 需存活 ' + uc.minYear + ' 年 (当前 ' + Math.floor(yr) + ')', false); return;
    }
    if (uc.maxEntropy != null && TS.entropyLevel > uc.maxEntropy) {
      toast('ENTROPY LOCK · ENT≤' + uc.maxEntropy + ' (当前 '+Math.round(TS.entropyLevel)+')', false); return;
    }
    if (uc.magicPotencyMax != null && TS.magicPotency > uc.magicPotencyMax) {
      toast('MAGIC LOCK · 需魔法效能≤' + Math.round(uc.magicPotencyMax*100) + '%', false); return;
    }
    if (uc.theocracyMin != null && TS.theocracyLevel < uc.theocracyMin) {
      toast('THEOCRACY LOCK · 神权≥' + uc.theocracyMin, false); return;
    }
    if (uc.strikeUsedMin != null && TS.strikeUsedCount < uc.strikeUsedMin) {
      toast('STRIKE LOCK · 需使用打击 '+uc.strikeUsedMin+' 次', false); return;
    }
    if (uc.minChaosDuration != null && (window.consecutiveChaosDuration||0) < uc.minChaosDuration) {
      toast('CHAOS LOCK · 混乱纪元需累积 '+uc.minChaosDuration+' 年', false); return;
    }
    if (uc.atmosMin != null && (window.planetAtmosphere||0) < uc.atmosMin) {
      toast('ATMOS LOCK · 大气≥' + Math.round(uc.atmosMin*100) + '%', false); return;
    }
    if (uc.radMax != null && (window.planetRadiation||0) > uc.radMax) {
      toast('RAD LOCK · 辐射≤' + Math.round(uc.radMax*100) + '%', false); return;
    }
  }

  TS.skillPoints -= cost;
  TS.unlockedIds.add(id);

  const fx = n.effect || {};
  for (const k in fx) {
    if (k === 'SPECIAL') {
      TS.specialFlags.add(fx[k]);
      handleImmediate(fx[k]);
    } else if (k.endsWith('Mult')) {
      TS.pendingEffects[k] = (TS.pendingEffects[k] || 1) * fx[k];
    } else {
      TS.pendingEffects[k] = (TS.pendingEffects[k] || 0) + fx[k];
    }
  }
  rebuildEffects();
  toast('UNLOCKED · ' + n.nameEn + ' (' + n.name + ') · EFFECT NEXT YEAR', true, 4000);
  // ── Burst effect on the SVG node ──
  _burstNode(id);
  uiRefresh();
};

function handleImmediate (flag) {
  if (flag === 'timeline_blackout') {
    const tl = document.getElementById('timeline');
    if (tl) tl.style.filter = 'blur(4px) brightness(0.15)';
  }
  if (flag === 'pop_cap_40' && (window.populationReal||0) > 40)
    window.populationReal = 40;
  if (flag.startsWith('be_trigger')) checkBE(true);
}

function getNode (id) { return window.NODE_MAP?.[id]; }

// ================================================================
// BE ENDINGS
// ================================================================
function checkBE (force) {
  if (TS.beTriggered || !TS.branch) return;
  const BE = window.BE_CONDITIONS?.[TS.branch];
  if (!BE) return;
  const s = {
    planetAtmosphere: window.planetAtmosphere || 0,
    planetRadiation:  window.planetRadiation  || 0,
    gameTime:         window.gameTime         || 0,
    magicPotency:     TS.magicPotency,
    theocracyLevel:   TS.theocracyLevel,
    entropyLevel:     TS.entropyLevel,
  };
  if (force || BE.check(s)) {
    TS.beTriggered = true;
    showBE(BE);
  }
}

function showBE (BE) {
  const el = document.createElement('div');
  el.style.cssText = `
    position:fixed;inset:0;z-index:9500;
    background:rgba(0,0,0,.95);
    display:flex;align-items:center;justify-content:center;
  `;
  el.innerHTML = `
    <div style="text-align:center;max-width:480px;padding:44px 40px;">
      <div style="font-size:8px;color:var(--text-muted);letter-spacing:.42em;margin-bottom:22px;">
        — BAD ENDING · 坏结局 —
      </div>
      <div style="width:38px;height:1px;background:var(--border-default);margin:0 auto 20px;"></div>
      <div style="font-family:'Rajdhani',sans-serif;font-size:10px;color:var(--accent-blue);
        letter-spacing:.35em;margin-bottom:14px;">
        ${BE.titleEn.toUpperCase()} · ${BE.title}
      </div>
      <div style="font-family:'Rajdhani',sans-serif;font-size:22px;font-weight:500;
        color:var(--text-primary);letter-spacing:.08em;line-height:2;margin-bottom:28px;">
        ${BE.epitaph}
      </div>
      <div style="width:28px;height:1px;background:var(--border-muted);margin:0 auto 20px;"></div>
      <div style="font-size:9px;color:var(--text-muted);letter-spacing:.18em;margin-bottom:20px;">
        CIVILIZATION CONTINUES · 文明继续运转
      </div>
      <button onclick="this.closest('div[style*=fixed]').remove()"
        style="background:transparent;border:1px solid var(--border-default);
        color:var(--text-muted);padding:9px 26px;font-family:'JetBrains Mono',monospace;
        font-size:9px;letter-spacing:.2em;cursor:pointer;border-radius:4px;transition:all .15s;"
        onmouseover="this.style.borderColor='var(--accent-blue)';this.style.color='var(--accent-blue)'"
        onmouseout="this.style.borderColor='var(--border-default)';this.style.color='var(--text-muted)'">
        CONTINUE · 继续
      </button>
    </div>`;
  document.body.appendChild(el);
  toast('BAD ENDING · ' + BE.title, false, 10000);
}

// ================================================================
// SKILL EXECUTION — confirm modal → execute
// ================================================================
const ACTIVE_SPECIALS = new Set(Object.keys(SKILL_CATALOGUE));

window.openSkillConfirm = function (nodeId) {
  const n = getNode(nodeId);
  if (!n || !TS.unlockedIds.has(nodeId)) return;
  const sp = n.effect?.SPECIAL;
  const def = SKILL_CATALOGUE[sp];
  if (!def) return;

  const cd = TS.cooldowns[nodeId] || 0;
  if (cd > 0) { toast('COOLDOWN · ' + cd + ' years remaining (冷却中)', false); return; }

  // Remove existing modal
  document.getElementById('sk-modal')?.remove();

  const pop = Math.round(window.populationReal || 0);
  const modal = document.createElement('div');
  modal.id = 'sk-modal';
  modal.style.cssText = `
    position:fixed;inset:0;z-index:8500;
    background:rgba(0,0,0,.72);
    backdrop-filter:blur(5px);
    display:flex;align-items:center;justify-content:center;
  `;
  const costStr = typeof def.costLabel === 'function' ? def.costLabel(TS) : def.costLabel;
  modal.innerHTML = `
    <div style="
      background:var(--glass-thick);
      backdrop-filter:blur(28px) saturate(180%);
      border:1px solid var(--border-default);
      border-radius:var(--radius-lg);
      padding:24px;width:290px;
      box-shadow:var(--shadow-panel);
      position:relative;
    ">
      <div style="position:absolute;top:0;left:0;right:0;height:1px;
        background:linear-gradient(90deg,transparent,rgba(88,166,255,.4),transparent);"></div>

      <!-- Icon + title -->
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
        <div style="font-size:22px;line-height:1;width:32px;text-align:center;">${def.icon||'◆'}</div>
        <div>
          <div style="font-size:8px;color:var(--text-muted);letter-spacing:.15em;">
            ACTIVE SKILL · 主动技能
          </div>
          <div style="font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:600;
            color:var(--accent-blue);letter-spacing:.12em;">${def.label}</div>
          <div style="font-size:8px;color:var(--text-muted);">${def.nameZh}</div>
        </div>
      </div>

      <!-- Description -->
      <div style="font-size:8px;color:var(--text-secondary);line-height:1.7;
        margin-bottom:14px;padding:10px;
        background:rgba(255,255,255,.02);border:1px solid var(--border-muted);border-radius:5px;">
        ${def.desc}
        <div style="margin-top:6px;font-size:8px;color:var(--text-muted);">${def.descZh}</div>
      </div>

      <!-- Cost / Cooldown grid -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:14px;">
        <div style="background:rgba(248,81,73,.07);border:1px solid rgba(248,81,73,.2);
          border-radius:4px;padding:7px 9px;">
          <div style="font-size:7px;color:rgba(248,81,73,.6);margin-bottom:2px;">COST (消耗)</div>
          <div style="font-size:9px;color:var(--accent-red);">${costStr}</div>
        </div>
        <div style="background:rgba(227,179,65,.07);border:1px solid rgba(227,179,65,.2);
          border-radius:4px;padding:7px 9px;">
          <div style="font-size:7px;color:rgba(227,179,65,.6);margin-bottom:2px;">COOLDOWN (冷却)</div>
          <div style="font-size:9px;color:var(--accent-orange);">
            ${def.cd >= 999 ? 'ONCE ONLY' : def.cd > 0 ? def.cd + ' years' : 'NONE'}
          </div>
        </div>
      </div>

      <!-- Current state -->
      <div style="font-size:8px;color:var(--text-muted);margin-bottom:14px;">
        POPULATION (当前人口): <span style="color:var(--accent-green);">${pop}%</span>
        &nbsp;·&nbsp;
        SP (技能点): <span style="color:var(--accent-blue);">${Math.floor(TS.skillPoints)}</span>
      </div>

      <!-- Buttons -->
      <div style="display:flex;gap:8px;">
        <button onclick="document.getElementById('sk-modal').remove()"
          style="flex:1;background:transparent;border:1px solid var(--border-muted);
          color:var(--text-muted);padding:8px;font-family:'JetBrains Mono',monospace;
          font-size:9px;letter-spacing:.1em;cursor:pointer;border-radius:4px;transition:all .15s;"
          onmouseover="this.style.color='var(--text-primary)'"
          onmouseout="this.style.color='var(--text-muted)'">
          CANCEL (取消)
        </button>
        <button id="sk-exec-btn"
          onclick="runSkill('${nodeId}');document.getElementById('sk-modal').remove();"
          style="flex:1;background:linear-gradient(180deg,#8b2000,#5a1000);
          border:1px solid rgba(248,81,73,.5);color:#ff8060;padding:8px;
          font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:600;
          letter-spacing:.1em;cursor:pointer;border-radius:4px;transition:all .15s;"
          onmouseover="this.style.background='linear-gradient(180deg,#aa2800,#7a1800)'"
          onmouseout="this.style.background='linear-gradient(180deg,#8b2000,#5a1000)'">
          EXECUTE (执行)
        </button>
      </div>
    </div>`;

  // Click outside to dismiss
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.remove();
  });
  document.body.appendChild(modal);
};

window.runSkill = function (nodeId) {
  const n = getNode(nodeId);
  if (!n || !TS.unlockedIds.has(nodeId)) return;
  const sp = n.effect?.SPECIAL;
  const def = SKILL_CATALOGUE[sp];
  if (!def) return;

  const ok = def.execute(TS);
  if (ok !== false) {
    if (def.cd > 0 && def.cd < 9999)
      TS.cooldowns[nodeId] = def.cd;
  }
  uiRefresh();
  _renderHud();
};

// ================================================================
// PLANET ENGINE PHYSICS
// ================================================================
const engineParticles = [];

window.addEventListener('keydown', e => {
  // Intercept WASD/arrows for engine when active — prevent page scroll
  if (TS.engineActive && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)) {
    e.preventDefault();
  }
  TS.engineKeyDown[e.code] = true;
  updateDir();
});
window.addEventListener('keyup', e => {
  delete TS.engineKeyDown[e.code];
  updateDir();
});

function updateDir () {
  let dx=0, dy=0;
  if (TS.engineKeyDown['ArrowLeft'] ||TS.engineKeyDown['KeyA']) dx-=1;
  if (TS.engineKeyDown['ArrowRight']||TS.engineKeyDown['KeyD']) dx+=1;
  if (TS.engineKeyDown['ArrowUp']   ||TS.engineKeyDown['KeyW']) dy-=1;
  if (TS.engineKeyDown['ArrowDown'] ||TS.engineKeyDown['KeyS']) dy+=1;
  const m = Math.hypot(dx, dy);
  TS.engineDir = m > 0 ? { x:dx/m, y:dy/m } : { x:0, y:0 };
}

window.applyPlanetEngine = function (dtSec) {
  // Physics thrust is handled inside main.js physics loop directly.
  // This function handles: population fuel consumption + exhaust particles.
  if (!TS.engineActive) return;
  if (!TS.specialFlags.has('orbital_nudge_unlock') &&
      !TS.specialFlags.has('abyss_protocol_unlock')) return;
  const rate = TS.engineFuelRate;
  if (rate <= 0 || (TS.engineDir.x===0 && TS.engineDir.y===0)) return;
  if ((window.populationReal||0) <= 0) return;

  // Consume population
  const consumed = rate * dtSec * 0.5;
  window.populationReal = Math.max(0, (window.populationReal||0) - consumed);

  // Exhaust particles
  if (Math.random() < 0.55 && window.planet) {
    engineParticles.push({
      x: window.planet.x - TS.engineDir.x * 9,
      y: window.planet.y - TS.engineDir.y * 9,
      vx: (-TS.engineDir.x + (Math.random()-.5)*.5) * .9,
      vy: (-TS.engineDir.y + (Math.random()-.5)*.5) * .9,
      life: 1,
    });
    if (engineParticles.length > 120) engineParticles.shift();
  }
};

window.drawEngineParticles = function () {
  if (!window.ctx || !engineParticles.length) return;
  const ctx = window.ctx;
  const zoom = window.zoomLevel || 1;
  let camX=0, camY=0;
  if (window.suns && window.planet) {
    const ax = window.suns.map(s=>s.x).concat(window.planet.x);
    const ay = window.suns.map(s=>s.y).concat(window.planet.y);
    camX = (Math.min(...ax) + Math.max(...ax)) / 2;
    camY = (Math.min(...ay) + Math.max(...ay)) / 2;
  }
  ctx.save();
  ctx.translate(
    (window.canvas?.width||0)/2  - camX * zoom,
    (window.canvas?.height||0)/2 - camY * zoom
  );
  ctx.scale(zoom, zoom);
  for (let i = engineParticles.length-1; i >= 0; i--) {
    const p = engineParticles[i];
    p.x += p.vx; p.y += p.vy; p.life -= 0.055;
    if (p.life <= 0) { engineParticles.splice(i,1); continue; }
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2/zoom, 0, Math.PI*2);
    ctx.fillStyle = `rgba(255,${110+Math.round(p.life*90)},40,${p.life*.8})`;
    ctx.fill();
  }
  ctx.restore();
};

// ================================================================
// UI  v4.0  — FP-style expand + vertical branch tree
// ================================================================
let panelOpen = false;
let activeTab = 'tree';
let _closeTimer = null;

// ── 迷你预览卡片（停靠在 FP 面板左侧）─────────────────────────
function buildButton () {
  document.getElementById('ttBtn')?.remove();
  document.getElementById('ttBtnStyle')?.remove();

  const bStyle = document.createElement('style');
  bStyle.id = 'ttBtnStyle';
  bStyle.textContent = `
    /* ── 停靠小卡片 ── */
    #ttBtn {
      width:20px; height:120px;
      flex-shrink:0;
      background:linear-gradient(180deg,
        rgba(10,14,20,0.97) 0%,
        rgba(13,17,23,0.92) 50%,
        rgba(10,14,20,0.97) 100%);
      backdrop-filter:blur(20px) saturate(200%);
      border:1px solid rgba(48,54,61,0.65);
      border-radius:4px;
      display:flex; flex-direction:column; align-items:center;
      justify-content:center; gap:7px;
      cursor:pointer; z-index:798;
      overflow:hidden;
      transition:border-color .2s, box-shadow .2s, width .2s cubic-bezier(.16,1,.3,1);
      box-shadow:0 4px 20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.04);
    }
    #ttBtn::before {
      content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(88,166,255,0.55),transparent);
    }
    #ttBtn::after {
      content:''; position:absolute; bottom:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(88,166,255,0.2),transparent);
    }
    #ttBtn:hover {
      width:26px;
      border-color:rgba(88,166,255,0.5);
      box-shadow:0 4px 20px rgba(0,0,0,0.6),0 0 12px rgba(88,166,255,0.08);
    }
    #ttBtn.tt-open {
      border-color:rgba(88,166,255,0.6);
      box-shadow:0 0 0 1px rgba(88,166,255,0.15),0 4px 20px rgba(0,0,0,0.6);
    }
    /* SP 竖排数字 */
    #ttBtnPts {
      font-family:'Rajdhani',sans-serif;
      font-size:10px; font-weight:700;
      color:var(--accent-green);
      writing-mode:vertical-rl;
      transform:rotate(180deg);
      letter-spacing:.05em;
      line-height:1;
      pointer-events:none;
      text-shadow:0 0 8px rgba(63,185,80,0.5);
    }
    /* ── 全屏浮层（展开态）── */
    #ttOverlay {
      position:fixed; inset:0;
      background:rgba(1,4,9,0.85);
      backdrop-filter:blur(8px);
      z-index:8900;
      opacity:0; pointer-events:none;
      transition:opacity .35s ease;
    }
    #ttOverlay.tt-vis { opacity:1; pointer-events:all; }

    /* ── 展开面板容器 ── */
    #ttPanel {
      position:fixed;
      z-index:9000;
      display:none;
      flex-direction:row;
      bottom:50%; right:50%;
      transform:translate(50%,50%);
      width:min(88vw,1100px);
      height:min(82vh,760px);
      border-radius:10px;
      overflow:visible;
      opacity:0;
      pointer-events:none;
      transition:opacity .3s ease, transform .4s cubic-bezier(.16,1,.3,1);
    }
    #ttPanel.tt-expanded {
      display:flex;
      opacity:1;
      pointer-events:all;
    }

    /* ── Tab sidebar ── */
    .tt-sidetab {
      display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px;
      padding:11px 0; width:100%; cursor:pointer;
      border:none; border-bottom:1px solid rgba(48,54,61,0.3);
      background:transparent;
      color:rgba(72,79,88,0.9);
      font-family:'JetBrains Mono',monospace;
      font-size:6.5px; letter-spacing:.1em;
      transition:color .15s, background .15s;
      position:relative;
    }
    .tt-sidetab:hover { color:rgba(139,148,158,0.9); background:rgba(88,166,255,.04); }
    .tt-sidetab.on { color:var(--accent-green); background:rgba(63,185,80,.07); }
    .tt-sidetab.on::after {
      content:''; position:absolute; right:0; top:22%; bottom:22%;
      width:2px; border-radius:1px 0 0 1px;
      background:var(--accent-green);
      box-shadow:0 0 6px var(--accent-green);
    }
    .tt-sidetab .tt-tab-icon { font-size:13px; line-height:1; filter:drop-shadow(0 0 4px currentColor); }

    /* ── Branch cards ── */
    .br-b {
      flex:1; border:1px solid rgba(48,54,61,0.5); border-radius:5px;
      padding:10px 4px 8px; cursor:pointer; text-align:center;
      transition:all .2s cubic-bezier(.16,1,.3,1);
      background:rgba(255,255,255,.018);
      font-family:'JetBrains Mono',monospace; position:relative; overflow:hidden;
    }
    .br-b::before { content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(255,255,255,.06),transparent); }
    .br-b:hover { border-color:rgba(88,166,255,.45); background:rgba(88,166,255,.06);
      transform:translateY(-1px); box-shadow:0 4px 16px rgba(0,0,0,.4); }
    .br-b.sel { border-color:rgba(88,166,255,.6); background:rgba(88,166,255,.1);
      box-shadow:0 0 0 1px rgba(88,166,255,.15),0 4px 20px rgba(88,166,255,.08); }
    .br-b.sel::after { content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(88,166,255,.7),transparent); }
    .br-b.off { opacity:.12; pointer-events:none; }

    /* ── Node cards (list view) ── */
    .tt-n {
      border:1px solid rgba(48,54,61,0.4); border-radius:5px;
      padding:8px 10px; cursor:pointer;
      transition:border-color .15s, background .15s, box-shadow .15s;
      margin-bottom:4px; background:rgba(255,255,255,.012); position:relative; overflow:hidden;
    }
    .tt-n::before { content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(255,255,255,.04),transparent); }
    .tt-n:hover { border-color:rgba(88,166,255,.4); background:rgba(88,166,255,.04); box-shadow:0 2px 12px rgba(0,0,0,.35); }
    .tt-n.got  { border-color:rgba(63,185,80,.35); background:rgba(63,185,80,.04); }
    .tt-n.got::after { content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(63,185,80,.4),transparent); }
    .tt-n.got:hover { border-color:rgba(63,185,80,.6); box-shadow:0 2px 12px rgba(63,185,80,.06); }
    .tt-n.na   { opacity:.22; cursor:not-allowed; pointer-events:none; }
    .tt-n.act  { border-color:rgba(227,179,65,.28); background:rgba(227,179,65,.025); }
    .tt-n.act:hover { border-color:rgba(227,179,65,.6); }

    /* ── Sub-headers ── */
    .sub-h {
      font-size:7.5px; color:rgba(72,79,88,0.8); letter-spacing:.18em; text-transform:uppercase;
      margin:12px 0 5px; padding-top:10px;
      border-top:1px solid rgba(48,54,61,0.3);
      display:flex; align-items:center; gap:6px;
    }
    .sub-h::after { content:''; flex:1; height:1px;
      background:linear-gradient(90deg,rgba(48,54,61,0.3),transparent); }
    .sub-h:first-child { border-top:none; padding-top:2px; margin-top:2px; }

    /* ── Skill cards ── */
    .sk-c { border:1px solid rgba(48,54,61,0.5); border-radius:6px;
      padding:10px 11px; margin-bottom:7px;
      background:rgba(255,255,255,.012); position:relative; overflow:hidden; }
    .sk-c::before { content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(255,255,255,.05),transparent); }
    .sk-x { width:100%;
      background:linear-gradient(180deg,rgba(139,32,0,0.9),rgba(90,16,0,0.95));
      border:1px solid rgba(248,81,73,.35); color:rgba(255,128,96,0.95);
      padding:7px; font-family:'JetBrains Mono',monospace; font-size:8.5px; font-weight:600;
      letter-spacing:.12em; cursor:pointer; border-radius:4px;
      transition:all .15s; margin-top:7px; position:relative; overflow:hidden; }
    .sk-x::before { content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(248,81,73,.3),transparent); }
    .sk-x:hover { background:linear-gradient(180deg,rgba(170,40,0,0.95),rgba(120,24,0,0.98));
      border-color:rgba(248,81,73,.65); box-shadow:0 0 12px rgba(248,81,73,.12); }
    .sk-x:disabled { opacity:.22; cursor:not-allowed;
      background:linear-gradient(180deg,rgba(33,38,45,0.9),rgba(26,31,38,0.95));
      color:rgba(72,79,88,0.8); border-color:rgba(48,54,61,0.4); }

    /* ── Engine widget ── */
    .eng-w { border:1px solid rgba(248,81,73,.18); border-radius:6px;
      padding:11px; background:rgba(248,81,73,.02); margin-bottom:7px; position:relative; }
    .eng-w::before { content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(248,81,73,.25),transparent); }

    /* ── Passive items ── */
    .pass-i { border:1px solid rgba(63,185,80,.15); border-radius:5px;
      padding:7px 9px; margin-bottom:4px; background:rgba(63,185,80,.02); position:relative; }
    .pass-i::before { content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(63,185,80,.2),transparent); }

    /* ── Scroll body ── */
    #ttBody { overflow-y:auto; flex:1; padding:0 10px 10px; }
    #ttBody::-webkit-scrollbar { width:2px; }
    #ttBody::-webkit-scrollbar-track { background:transparent; }
    #ttBody::-webkit-scrollbar-thumb { background:rgba(48,54,61,0.8); border-radius:1px; }

    /* ── Pin button ── */
    .sk-pin {
      width:22px; height:22px; flex-shrink:0;
      background:transparent;
      border:1px solid rgba(48,54,61,0.5);
      border-radius:4px;
      color:rgba(72,79,88,0.6);
      font-size:11px; cursor:pointer;
      display:flex; align-items:center; justify-content:center;
      transition:all .15s;
    }
    .sk-pin:hover { border-color:rgba(88,166,255,.5); color:var(--accent-blue); }
    .sk-pin.pinned {
      background:rgba(88,166,255,0.12);
      border-color:rgba(88,166,255,0.6);
      color:var(--accent-blue);
      box-shadow:0 0 6px rgba(88,166,255,0.2);
    }

    /* ── HUD pinned skill cards (主界面浮动) ── */
    #ttPinnedHud {
      position:absolute;
      bottom:20px; left:310px;   /* 脱水面板(280px)+间距 */
      display:flex; flex-direction:column; gap:6px;
      z-index:750; pointer-events:all;
      max-width:240px;
    }
    .tt-hud-card {
      background:linear-gradient(180deg,rgba(10,14,20,0.97),rgba(13,17,23,0.94));
      backdrop-filter:blur(20px) saturate(200%);
      border:1px solid rgba(48,54,61,0.6);
      border-radius:7px;
      padding:8px 10px;
      box-shadow:0 4px 20px rgba(0,0,0,0.6);
      position:relative; overflow:hidden;
      transition:border-color .2s;
    }
    .tt-hud-card::before {
      content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(88,166,255,0.35),transparent);
    }
    .tt-hud-card:hover { border-color:rgba(88,166,255,0.4); }
    .tt-hud-card.eng-card::before {
      background:linear-gradient(90deg,transparent,rgba(248,81,73,0.4),transparent);
    }
    .tt-hud-card.eng-card { border-color:rgba(248,81,73,0.25); }
    /* HUD execute button */
    .tt-hud-exec {
      padding:4px 8px; font-size:7.5px; font-weight:600;
      font-family:'JetBrains Mono',monospace; letter-spacing:.08em;
      border-radius:3px; cursor:pointer; transition:all .15s;
      border:1px solid rgba(248,81,73,.35);
      background:linear-gradient(180deg,rgba(139,32,0,0.85),rgba(90,16,0,0.9));
      color:rgba(255,128,96,0.95);
    }
    .tt-hud-exec:hover { background:linear-gradient(180deg,rgba(170,40,0,.9),rgba(120,24,0,.95)); border-color:rgba(248,81,73,.6); }
    .tt-hud-exec:disabled { opacity:.3; cursor:not-allowed; background:rgba(30,35,42,0.9); color:rgba(72,79,88,0.7); border-color:rgba(48,54,61,0.4); }
    /* HUD unpin */
    .tt-hud-unpin {
      width:16px; height:16px; background:transparent;
      border:none; color:rgba(72,79,88,0.4); font-size:10px;
      cursor:pointer; padding:0; line-height:1; transition:color .15s;
    }
    .tt-hud-unpin:hover { color:rgba(248,81,73,0.7); }
    /* Engine HUD slider */
    .tt-hud-slider { width:100%; height:3px; cursor:pointer; accent-color:rgba(248,81,73,0.8); }

    /* ── Scan lines ── */
    #ttScanlineOverlay {
      position:absolute; inset:0; pointer-events:none; z-index:0;
      background:repeating-linear-gradient(0deg,
        transparent, transparent 2px,
        rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px);
    }

    /* ── Vertical tree SVG canvas ── */
    #ttTreeCanvas {
      flex:1; overflow:hidden; position:relative; cursor:grab; user-select:none;
    }
    #ttTreeCanvas.grabbing { cursor:grabbing; }
    #ttTreeCanvas svg { position:absolute; top:0; left:0; overflow:visible; }

    /* ── Zoom controls ── */
    #ttZoomBar {
      position:absolute; bottom:10px; right:10px;
      display:flex; flex-direction:column; gap:3px;
      z-index:10;
    }
    .tt-zoom-btn {
      width:24px; height:24px;
      background:rgba(13,17,23,0.92);
      border:1px solid rgba(48,54,61,0.6);
      border-radius:4px; color:rgba(139,148,158,0.8);
      font-size:14px; font-family:monospace;
      display:flex; align-items:center; justify-content:center;
      cursor:pointer; transition:all .15s;
      line-height:1;
    }
    .tt-zoom-btn:hover { border-color:rgba(88,166,255,.45); color:var(--accent-blue); }

    /* ── Node detail panel ── */
    #ttNodeDetail {
      position:absolute; right:10px; top:10px;
      width:220px;
      background:linear-gradient(180deg,rgba(10,14,20,0.98),rgba(13,17,23,0.95));
      border:1px solid rgba(48,54,61,0.6);
      border-radius:7px;
      padding:12px 13px;
      box-shadow:0 8px 32px rgba(0,0,0,0.7);
      display:none; z-index:20;
      pointer-events:all;
    }
    #ttNodeDetail::before { content:''; position:absolute; top:0; left:0; right:0; height:1px;
      background:linear-gradient(90deg,transparent,rgba(88,166,255,.4),transparent); }

    @keyframes ttGlow    { 0%,100%{opacity:.6}  50%{opacity:1} }
    @keyframes ttPulseB  { 0%,100%{opacity:.25} 50%{opacity:.75} }

    /* ── Panel open/close ── */
    @keyframes ttFadeIn  { from{opacity:0;transform:translate(50%,50%) scale(.92)} to{opacity:1;transform:translate(50%,50%) scale(1)} }
    @keyframes ttFadeOut { from{opacity:1;transform:translate(50%,50%) scale(1)} to{opacity:0;transform:translate(50%,50%) scale(.92)} }
    #ttPanel.tt-expanded        { animation: ttFadeIn  .35s cubic-bezier(.16,1,.3,1) forwards; }
    #ttPanel.tt-collapsing      { animation: ttFadeOut .22s cubic-bezier(.4,0,1,1)   forwards; }

    /* ── SP飞出数字 ── */
    @keyframes ttSpFloat {
      0%   { opacity:1; transform:translateY(0) scale(1); }
      60%  { opacity:1; transform:translateY(-28px) scale(1.1); }
      100% { opacity:0; transform:translateY(-48px) scale(.9); }
    }
    .tt-sp-float {
      position:fixed; z-index:9999; pointer-events:none;
      font-family:'Rajdhani',sans-serif; font-size:13px; font-weight:700;
      color:var(--accent-green); text-shadow:0 0 8px rgba(63,185,80,0.8);
      animation: ttSpFloat .9s ease-out forwards;
    }

    /* ── 节点解锁爆发光 ── */
    @keyframes ttNodeBurst {
      0%   { opacity:.8; transform:scale(.6); }
      50%  { opacity:.5; transform:scale(1.8); }
      100% { opacity:0;  transform:scale(2.4); }
    }
    .tt-node-burst {
      position:absolute; border-radius:8px; pointer-events:none;
      border:2px solid var(--accent-green);
      box-shadow:0 0 20px rgba(63,185,80,0.6), inset 0 0 12px rgba(63,185,80,0.3);
      animation: ttNodeBurst .55s cubic-bezier(.16,1,.3,1) forwards;
      z-index:30;
    }

    /* ── 连线激活流光 ── */
    @keyframes ttLinePulse { 0%{stroke-dashoffset:0} 100%{stroke-dashoffset:-24} }
    .tt-line-active {
      stroke-dasharray: 6 4;
      animation: ttLinePulse 1.2s linear infinite;
    }

    /* ── 节点入场 ── */
    @keyframes ttNodeIn {
      from { opacity:0; transform:translateY(8px) scale(.95); }
      to   { opacity:1; transform:translateY(0)   scale(1); }
    }
    .tt-node-enter { animation: ttNodeIn .3s cubic-bezier(.16,1,.3,1) both; }

    /* ── Sidebar tab 切换 ── */
    #ttContent { transition: opacity .15s ease; }
    #ttContent.tt-tab-out { opacity:0; }
  `;
  document.head.appendChild(bStyle);

  // ── 迷你按钮 DOM ──
  const b = document.createElement('div');
  b.id = 'ttBtn';
  b.title = 'TECH TREE · 科技树';
  b.innerHTML = `
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none"
      style="pointer-events:none;opacity:0.5;flex-shrink:0;">
      <circle cx="5" cy="5" r="1.8" stroke="rgba(88,166,255,0.9)" stroke-width="1"/>
      <line x1="5" y1="0" x2="5" y2="2.8" stroke="rgba(88,166,255,0.5)" stroke-width="1"/>
      <line x1="5" y1="7.2" x2="5" y2="10" stroke="rgba(88,166,255,0.5)" stroke-width="1"/>
      <line x1="0" y1="5" x2="2.8" y2="5" stroke="rgba(88,166,255,0.5)" stroke-width="1"/>
      <line x1="7.2" y1="5" x2="10" y2="5" stroke="rgba(88,166,255,0.5)" stroke-width="1"/>
    </svg>
    <div id="ttBtnPts">0</div>
    <div style="font-size:5.5px;color:rgba(72,79,88,0.55);letter-spacing:.15em;
      writing-mode:vertical-rl;transform:rotate(180deg);pointer-events:none;
      font-family:'JetBrains Mono',monospace;">SP</div>
  `;
  b.onclick = togglePanel;
  // 插入到 fpDock 内、fpPanel 之前
  const dock = document.getElementById('fpDock');
  if (dock) {
    dock.insertBefore(b, dock.querySelector('#fpPanel'));
  } else {
    document.body.appendChild(b);
  }

  // ── 全屏覆盖层（点击背景关闭）── 挂到 body
  const ov = document.createElement('div');
  ov.id = 'ttOverlay';
  ov.onclick = () => window.closeTechPanel();
  document.body.appendChild(ov);
}

// ── Full panel ─────────────────────────────────────────────────
function buildPanel () {
  document.getElementById('ttPanel')?.remove();

  const p = document.createElement('div');
  p.id = 'ttPanel';
  p.innerHTML = buildPanelHTML();
  document.body.appendChild(p);
  bindPanelEvents();
}

function buildPanelHTML () {
  return `
  <!-- ── 左侧 Tab 导航 ── -->
  <div id="ttSidebar" style="
    width:44px; height:100%;
    background:linear-gradient(180deg,rgba(10,14,20,0.98),rgba(13,17,23,0.95));
    backdrop-filter:blur(28px) saturate(200%);
    border-right:1px solid rgba(48,54,61,0.5);
    border-radius:10px 0 0 10px;
    display:flex; flex-direction:column; align-items:center;
    padding-top:10px; gap:0;
    pointer-events:all; flex-shrink:0;
    position:relative; overflow:hidden;
    box-shadow:inset -1px 0 0 rgba(255,255,255,0.02);
  ">
    <div style="position:absolute;top:0;left:0;right:0;height:1px;
      background:linear-gradient(90deg,transparent,rgba(88,166,255,0.5),transparent);"></div>

    <!-- 关闭 -->
    <button onclick="window.closeTechPanel()" style="
      width:28px;height:28px;background:rgba(255,255,255,0.02);
      border:1px solid rgba(48,54,61,0.5);border-radius:4px;
      color:rgba(72,79,88,0.8);font-size:10px;cursor:pointer;
      display:flex;align-items:center;justify-content:center;
      transition:all .15s;margin-bottom:10px;font-family:monospace;flex-shrink:0;"
      onmouseover="this.style.background='rgba(248,81,73,.12)';this.style.color='rgba(248,81,73,0.9)';this.style.borderColor='rgba(248,81,73,.35)'"
      onmouseout="this.style.background='rgba(255,255,255,0.02)';this.style.color='rgba(72,79,88,0.8)';this.style.borderColor='rgba(48,54,61,0.5)'">✕</button>

    <div style="width:20px;height:1px;background:rgba(48,54,61,0.5);margin-bottom:6px;"></div>

    <button class="tt-sidetab on" id="ttab-tree"    onclick="setTechTab('tree')">
      <span class="tt-tab-icon">⊞</span><span>TREE</span></button>
    <button class="tt-sidetab"    id="ttab-active"  onclick="setTechTab('active')">
      <span class="tt-tab-icon">◆</span><span>ACT</span></button>
    <button class="tt-sidetab"    id="ttab-passive" onclick="setTechTab('passive')">
      <span class="tt-tab-icon">◈</span><span>PASS</span></button>

    <div style="flex:1;"></div>

    <div style="text-align:center;padding-bottom:12px;border-top:1px solid rgba(48,54,61,0.3);
      padding-top:8px;width:100%;">
      <div style="font-size:6px;color:rgba(72,79,88,0.7);letter-spacing:.12em;
        margin-bottom:3px;font-family:'JetBrains Mono',monospace;">SP</div>
      <div id="ttBtnPts" style="font-family:'Rajdhani',sans-serif;font-size:13px;
        color:var(--accent-green);font-weight:700;line-height:1;
        text-shadow:0 0 8px rgba(63,185,80,0.4);">0</div>
    </div>
  </div>

  <!-- ── 主内容面板 ── -->
  <div id="ttMainPane" style="
    flex:1; height:100%;
    background:linear-gradient(180deg,rgba(10,14,20,0.96),rgba(13,17,23,0.92));
    backdrop-filter:blur(28px) saturate(180%);
    border-radius:0 10px 10px 0;
    box-shadow:0 24px 80px rgba(0,0,0,0.8),inset 0 0 80px rgba(88,166,255,0.01);
    display:flex; flex-direction:column;
    overflow:hidden; pointer-events:all; position:relative;
  ">
    <div id="ttScanlineOverlay"></div>
    <div style="position:absolute;top:0;left:0;right:0;height:1px;z-index:2;pointer-events:none;
      background:linear-gradient(90deg,transparent,rgba(88,166,255,0.45),transparent);"></div>

    <!-- 顶部标题栏 -->
    <div style="padding:12px 14px 10px;border-bottom:1px solid rgba(48,54,61,0.4);
      flex-shrink:0;position:relative;z-index:1;
      background:linear-gradient(180deg,rgba(88,166,255,0.03),transparent);">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">
        <div style="width:4px;height:4px;border-radius:50%;background:var(--accent-green);
          box-shadow:0 0 5px var(--accent-green);animation:ttGlow 2s ease-in-out infinite;"></div>
        <span style="font-size:7px;color:rgba(72,79,88,0.7);letter-spacing:.2em;
          font-family:'JetBrains Mono',monospace;">TECH_TREE · SYS_v4.0</span>
        <span style="opacity:.35;font-size:7px;color:rgba(139,148,158,0.5);">(科技树)</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:flex-end;">
        <div id="ttTitle" style="font-family:'Rajdhani',sans-serif;font-size:14px;
          font-weight:600;color:var(--accent-blue);letter-spacing:.14em;
          text-shadow:0 0 12px rgba(88,166,255,0.25);">— SELECT BRANCH —</div>
        <div style="text-align:right;flex-shrink:0;margin-left:10px;">
          <div style="font-size:6.5px;color:rgba(72,79,88,0.7);letter-spacing:.12em;
            font-family:'JetBrains Mono',monospace;">SKILL_PTS</div>
          <div id="ttPts" style="font-family:'Rajdhani',sans-serif;font-size:18px;
            font-weight:700;color:var(--accent-green);line-height:1;
            text-shadow:0 0 10px rgba(63,185,80,0.3);">0</div>
        </div>
      </div>
    </div>

    <!-- 专精选择（选前显示）-->
    <div id="ttBrSel" style="padding:11px 12px;border-bottom:1px solid rgba(48,54,61,0.4);
      flex-shrink:0;position:relative;z-index:1;">
      <div style="font-size:7.5px;color:rgba(72,79,88,0.8);letter-spacing:.1em;
        margin-bottom:9px;font-family:'JetBrains Mono',monospace;">
        SPECIALIZATION <span style="opacity:.5">(选择专精)</span>
        <span style="color:rgba(248,81,73,.6);margin-left:4px;">· PERMANENT</span>
      </div>
      <div style="display:flex;gap:6px;">
        <div class="br-b" id="bb-SCIENCE" onclick="selectBranch('SCIENCE')">
          <div style="font-size:15px;margin-bottom:5px;filter:drop-shadow(0 0 4px rgba(88,166,255,0.4));">⚗</div>
          <div style="font-size:8.5px;font-weight:700;color:var(--accent-blue);letter-spacing:.08em;">SCIENCE</div>
          <div style="font-size:7px;color:rgba(72,79,88,0.7);margin-top:2px;">(科学)</div>
        </div>
        <div class="br-b" id="bb-FAITH" onclick="selectBranch('FAITH')">
          <div style="font-size:15px;margin-bottom:5px;filter:drop-shadow(0 0 4px rgba(227,179,65,0.4));">⊕</div>
          <div style="font-size:8.5px;font-weight:700;color:var(--accent-orange);letter-spacing:.08em;">FAITH</div>
          <div style="font-size:7px;color:rgba(72,79,88,0.7);margin-top:2px;">(信仰)</div>
        </div>
        <div class="br-b" id="bb-VOID" onclick="selectBranch('VOID')">
          <div style="font-size:15px;margin-bottom:5px;filter:drop-shadow(0 0 4px rgba(139,148,158,0.3));">◎</div>
          <div style="font-size:8.5px;font-weight:700;color:rgba(139,148,158,0.9);letter-spacing:.08em;">VOID</div>
          <div style="font-size:7px;color:rgba(72,79,88,0.7);margin-top:2px;">(虚空)</div>
        </div>
      </div>
    </div>

    <!-- 内容区（树 / 主动 / 被动）-->
    <div id="ttBody" style="position:relative;z-index:1;display:flex;flex:1;overflow:hidden;">
      <div id="ttContent" style="flex:1;display:flex;flex-direction:column;overflow:hidden;"></div>
    </div>

    <!-- 底部状态栏 -->
    <div style="padding:5px 12px;border-top:1px solid rgba(48,54,61,0.4);
      flex-shrink:0;position:relative;z-index:1;
      display:flex;justify-content:space-between;align-items:center;
      background:linear-gradient(0deg,rgba(88,166,255,0.02),transparent);">
      <span style="font-size:7.5px;color:rgba(72,79,88,0.7);
        font-family:'JetBrains Mono',monospace;letter-spacing:.06em;" id="ttUnlocked">UNLOCKED: 0</span>
      <span style="font-size:7.5px;color:rgba(72,79,88,0.7);
        font-family:'JetBrains Mono',monospace;letter-spacing:.06em;" id="ttBE">BE: —</span>
      <span style="font-size:7.5px;color:rgba(88,166,255,0.55);
        font-family:'JetBrains Mono',monospace;letter-spacing:.06em;" id="ttExtra">—</span>
    </div>
    <div style="position:absolute;bottom:0;left:0;right:0;height:1px;pointer-events:none;
      background:linear-gradient(90deg,transparent,rgba(88,166,255,0.2),transparent);"></div>
  </div>`;
}

function bindPanelEvents () {
  window.closeTechPanel = function () {
    const p  = document.getElementById('ttPanel');
    const ov = document.getElementById('ttOverlay');
    const b  = document.getElementById('ttBtn');
    if (!panelOpen) return;
    panelOpen = false;
    if (b)  b.classList.remove('tt-open');
    if (ov) ov.classList.remove('tt-vis');
    if (p) {
      p.classList.add('tt-collapsing');
      setTimeout(() => {
        p.classList.remove('tt-expanded');
        p.classList.remove('tt-collapsing');
      }, 230);
    }
  };

  window.toggleTechPanel = togglePanel;

  window.setTechTab = function (t) {
    if (activeTab === t) return;
    activeTab = t;
    ['tree','active','passive'].forEach(x => {
      const el = document.getElementById('ttab-'+x);
      if (el) el.className = 'tt-sidetab' + (x===t ? ' on' : '');
    });
    const content = document.getElementById('ttContent');
    if (content) {
      content.classList.add('tt-tab-out');
      setTimeout(() => {
        renderContent();
        content.classList.remove('tt-tab-out');
      }, 120);
    } else {
      renderContent();
    }
  };

  window.selectBranch = function (b) {
    if (TS.branch && TS.branch !== b) {
      toast('BRANCH LOCKED · 已专精 ' + TS.branch, false); return;
    }
    if (!TS.branch) {
      TS.branch = b;
      toast('BRANCH SELECTED · 专精: ' + b + ' · 不可更改', true, 5000);
    }
    uiRefresh();
  };
}

function togglePanel () {
  if (panelOpen) { window.closeTechPanel(); return; }
  panelOpen = true;
  const p  = document.getElementById('ttPanel');
  const ov = document.getElementById('ttOverlay');
  const b  = document.getElementById('ttBtn');
  if (!p) return;
  p.classList.add('tt-expanded');
  if (ov) ov.classList.add('tt-vis');
  if (b)  b.classList.add('tt-open');
  uiRefresh();
}

// ── Pin toggle ─────────────────────────────────────────────────
window.toggleSkillPin = function (nodeId) {
  if (TS.pinnedSkills.has(nodeId)) {
    TS.pinnedSkills.delete(nodeId);
  } else {
    TS.pinnedSkills.add(nodeId);
  }
  _renderHud();
  // Update pin button appearance in panel
  const btn = document.getElementById('skpin-' + nodeId);
  if (btn) {
    btn.classList.toggle('pinned', TS.pinnedSkills.has(nodeId));
    btn.title = TS.pinnedSkills.has(nodeId) ? 'Unpin from HUD' : 'Pin to HUD';
  }
};

// ── HUD renderer ────────────────────────────────────────────────
function _renderHud () {
  let hud = document.getElementById('ttPinnedHud');
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'ttPinnedHud';
    document.body.appendChild(hud);
  }

  if (!TS.pinnedSkills.size) { hud.innerHTML = ''; return; }

  let html = '';

  TS.pinnedSkills.forEach(nodeId => {
    // __engine is a virtual pin id for the planet engine widget
    const n = nodeId === '__engine' ? { id:'__engine', nameEn:'Planet Engine', name:'行星发动机', effect:{SPECIAL:'orbital_nudge_unlock'}, desc:'' } : getNode(nodeId);
    if (!n) return;
    const sp  = n.effect?.SPECIAL;
    const isEng = (nodeId === 'sci_b_engine' || sp === 'abyss_protocol_unlock' || sp === 'orbital_nudge_unlock');
    const def = SKILL_CATALOGUE[sp] || { label:n.nameEn, nameZh:n.name, icon:'◆', cd:0, costLabel:()=>'—', desc:n.desc||'' };
    const got  = TS.unlockedIds.has(nodeId);
    const cd   = TS.cooldowns[nodeId] || 0;
    const ready = got && cd === 0;

    // ── Planet Engine special HUD card ──
    const engOk = TS.specialFlags.has('orbital_nudge_unlock') ||
                  TS.specialFlags.has('abyss_protocol_unlock');
    if (nodeId === '__engine' || sp === 'abyss_protocol_unlock' || sp === 'orbital_nudge_unlock') {
      const rate = TS.engineFuelRate;
      html += `
        <div class="tt-hud-card eng-card" id="hudc-${nodeId}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <div style="display:flex;align-items:center;gap:5px;">
              <span style="font-size:13px;">🚀</span>
              <div>
                <div style="font-size:9px;font-weight:600;color:rgba(248,81,73,0.9);letter-spacing:.06em;">PLANET ENGINE</div>
                <div style="font-size:7px;color:rgba(72,79,88,0.7);">行星发动机</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:4px;">
              <span style="font-size:8px;color:${engOk?(TS.engineActive?'var(--accent-red)':'var(--accent-green)'):'rgba(72,79,88,0.5)'};">
                ${engOk?(TS.engineActive?'● RUN':'● RDY'):'🔒'}
              </span>
              <button class="tt-hud-unpin" onclick="toggleSkillPin('${nodeId}')" title="Unpin">✕</button>
            </div>
          </div>
          ${engOk ? `
          <div style="margin-bottom:5px;">
            <div style="display:flex;justify-content:space-between;font-size:7px;color:rgba(72,79,88,0.7);margin-bottom:2px;">
              <span>FUEL <span style="color:rgba(248,81,73,0.7);">${rate.toFixed(1)} ppl/s</span></span>
              <span id="hudEngDir" style="color:rgba(139,148,158,0.8);">W/A/S/D</span>
            </div>
            <input type="range" class="tt-hud-slider" id="hudEngSlider"
              min="0" max="5" step="0.1" value="${rate}"
              oninput="updateEngSlider(this);document.querySelectorAll('#engSlider').forEach(s=>{s.value=this.value});"
              style="width:100%;margin-bottom:4px;"/>
            <div style="display:flex;gap:5px;align-items:center;">
              <button class="tt-hud-exec" style="flex:1;
                background:${TS.engineActive?'linear-gradient(180deg,rgba(139,32,0,0.9),rgba(90,16,0,0.95))':'linear-gradient(180deg,rgba(20,80,20,0.85),rgba(10,50,10,0.9))'};
                border-color:${TS.engineActive?'rgba(248,81,73,.4)':'rgba(63,185,80,.4)'};
                color:${TS.engineActive?'rgba(255,128,96,.95)':'rgba(80,200,100,.95)'};"
                onclick="toggleEngine();_renderHud();">
                ${TS.engineActive ? '■ SHUTDOWN' : '▶ IGNITE'}
              </button>
            </div>
          </div>` : `<div style="font-size:8px;color:rgba(72,79,88,0.5);padding:2px 0;">Select SCIENCE branch to unlock (选择科学专精后解锁)</div>`}
        </div>`;
      return;
    }

    // ── Generic active skill HUD card ──
    const costStr = typeof def.costLabel === 'function' ? def.costLabel(TS) : (def.costLabel || '—');
    html += `
      <div class="tt-hud-card" id="hudc-${nodeId}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
          <div style="display:flex;align-items:center;gap:5px;">
            <span style="font-size:14px;line-height:1;">${def.icon||'◆'}</span>
            <div>
              <div style="font-size:9px;font-weight:600;color:${got?'var(--text-primary)':'rgba(72,79,88,0.5)'};letter-spacing:.05em;">${def.label}</div>
              <div style="font-size:7px;color:rgba(72,79,88,0.6);">${def.nameZh||n.name}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:4px;">
            <span style="font-size:7.5px;font-weight:600;color:${ready?'var(--accent-green)':cd?'var(--accent-orange)':'rgba(72,79,88,0.5)'};">
              ${ready?'READY':cd?'CD:'+cd+'yr':'🔒'}
            </span>
            <button class="tt-hud-unpin" onclick="toggleSkillPin('${nodeId}')" title="Unpin">✕</button>
          </div>
        </div>
        <div style="display:flex;gap:5px;align-items:center;justify-content:space-between;">
          <span style="font-size:7px;color:rgba(72,79,88,0.6);flex:1;">${costStr}</span>
          <button class="tt-hud-exec" ${ready?'':'disabled'}
            onclick="openSkillConfirm('${nodeId}');setTimeout(_renderHud,100);">
            ${ready?'▶ EXEC':'—'}
          </button>
        </div>
      </div>`;
  });

  hud.innerHTML = html;

  // ── Keep engine HUD direction text live ──
  if (TS.engineActive || TS.engineFuelRate > 0) {
    requestAnimationFrame(() => {
      const dt = document.getElementById('hudEngDir');
      if (dt) {
        const d = TS.engineDir;
        const dirs = [];
        if (d.x < -.3) dirs.push('←');
        if (d.x > .3)  dirs.push('→');
        if (d.y < -.3) dirs.push('↑');
        if (d.y > .3)  dirs.push('↓');
        dt.textContent = dirs.length ? dirs.join('') : 'W/A/S/D';
        dt.style.color = dirs.length ? 'rgba(248,81,73,0.8)' : 'rgba(72,79,88,0.5)';
      }
    });
  }
}
window._renderHud = _renderHud;

// ── SP float animation ─────────────────────────────────────────
function _spFloat (amount) {
  const btn = document.getElementById('ttBtnPts');
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'tt-sp-float';
  el.textContent = '+' + Math.floor(amount);
  el.style.left = (rect.left + rect.width/2 - 14) + 'px';
  el.style.top  = (rect.top - 4) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

// ── Node burst effect ───────────────────────────────────────────
function _burstNode (nodeId) {
  // Find the SVG group for this node and overlay a burst rect
  const g = document.querySelector(`.tt-node-g[data-id="${nodeId}"]`);
  if (!g) return;
  const svg = g.closest('svg');
  if (!svg) return;
  // Get node position from pos data stored on g
  const rect = g.getBoundingClientRect();
  const svgRect = svg.getBoundingClientRect();
  const div = document.createElement('div');
  div.className = 'tt-node-burst';
  div.style.cssText = `
    left:${rect.left - svgRect.left - 4}px;
    top:${rect.top  - svgRect.top  - 4}px;
    width:${rect.width  + 8}px;
    height:${rect.height + 8}px;
  `;
  // The canvas container is position:relative, so we need to
  // place it relative to ttTreeCanvas
  const canvas = document.getElementById('ttTreeCanvas');
  if (canvas) {
    const cr = canvas.getBoundingClientRect();
    const burst = document.createElement('div');
    burst.className = 'tt-node-burst';
    burst.style.cssText = `
      left:${rect.left - cr.left - 4}px;
      top:${rect.top  - cr.top  - 4}px;
      width:${rect.width  + 8}px;
      height:${rect.height + 8}px;
    `;
    canvas.appendChild(burst);
    setTimeout(() => burst.remove(), 600);
  }
}

// ── Refresh ────────────────────────────────────────────────────
function uiRefresh () {
  const bpts = document.getElementById('ttBtnPts');
  if (bpts) bpts.textContent = Math.floor(TS.skillPoints);
  if (!panelOpen) return;

  const pts = document.getElementById('ttPts');
  if (pts) pts.textContent = Math.floor(TS.skillPoints);

  const title = document.getElementById('ttTitle');
  if (title) {
    const L = { SCIENCE:'⚗ SCIENCE (科学)', FAITH:'⊕ FAITH (信仰)', VOID:'◎ VOID (虚空)' };
    title.textContent = TS.branch ? L[TS.branch] : '— SELECT BRANCH —';
    title.style.color = TS.branch==='SCIENCE' ? 'var(--accent-blue)'
      : TS.branch==='FAITH' ? 'var(--accent-orange)'
      : TS.branch==='VOID'  ? 'var(--text-secondary)'
      : 'var(--accent-blue)';
  }

  const brSel = document.getElementById('ttBrSel');
  if (brSel) brSel.style.display = TS.branch ? 'none' : 'block';

  ['SCIENCE','FAITH','VOID'].forEach(b => {
    const el = document.getElementById('bb-'+b);
    if (!el) return;
    el.className = 'br-b' +
      (TS.branch && TS.branch!==b ? ' off' : '') +
      (TS.branch===b ? ' sel' : '');
  });

  // Sync sidebar tabs
  ['tree','active','passive'].forEach(x => {
    const el = document.getElementById('ttab-'+x);
    if (el) el.className = 'tt-sidetab' + (x===activeTab ? ' on' : '');
  });

  const uc = document.getElementById('ttUnlocked');
  if (uc) uc.textContent = 'UNLOCKED: ' + TS.unlockedIds.size;

  const be = document.getElementById('ttBE');
  if (be) be.textContent = TS.beTriggered
    ? '⚠ BE'
    : 'BE: ' + (TS.branch ? Math.round(getBEPct())+'%' : '—');

  const ex = document.getElementById('ttExtra');
  if (ex) {
    if      (TS.branch==='SCIENCE') ex.textContent='PRED:'+Math.round(TS.predictionAccuracy)+'%';
    else if (TS.branch==='FAITH')   ex.textContent='MGC:'+Math.round(TS.magicPotency*100)+'%';
    else if (TS.branch==='VOID')    ex.textContent='ENT:'+Math.round(TS.entropyLevel);
    else                            ex.textContent='—';
  }

  renderContent();
}

function renderContent () {
  const el = document.getElementById('ttContent');
  if (!el || !TS.branch) return;
  if      (activeTab==='tree')    renderTree(el, TS.branch);
  else if (activeTab==='active')  renderActive(el, TS.branch);
  else if (activeTab==='passive') renderPassive(el, TS.branch);
}

// ── TREE tab — 竖向开枝散叶 + 缩放平移 ───────────────────────
function renderTree (el, branch) {
  // tree tab 用 flex 充满，不自身滚动
  el.style.overflowY = 'visible';
  el.style.padding   = '0';
  const allNodes = (window.ALL_NODES||[]).filter(n=>n.branch===branch);
  if (!allNodes.length) {
    el.innerHTML = '<div style="color:rgba(72,79,88,0.7);padding:20px;font-size:9px;text-align:center;">No nodes found.<br/>(数据未加载)</div>';
    return;
  }

  // ── 颜色常量 ───────────────────────────────────────────────────
  const BRANCH_COL = {
    SCIENCE:{ main:'#58a6ff', dim:'rgba(88,166,255,'},
    FAITH:  { main:'#e3b341', dim:'rgba(227,179,65,'},
    VOID:   { main:'#8b949e', dim:'rgba(139,148,158,'},
  };
  const BC = BRANCH_COL[branch] || BRANCH_COL.SCIENCE;

  const SUB_COLS = {
    BACKBONE:'#58a6ff',MATERIAL:'#3fb950',BIOTECH:'#db61a2',
    CONVERGENCE:'#f78166',SOLARIS:'#e3b341',NOCTIS:'#8b949e',
    WATCHER:'#58a6ff',HUNTER:'#f85149',EVENT:'#c9d1d9',LEGACY:'#8b949e',
  };

  // ── 节点尺寸 ───────────────────────────────────────────────────
  const NW = 90, NH = 48, HGAP = 18, VGAP = 56;
  const PAD = 20;

  // ── 按 tier 分层，每层按 sub 分组排列 ─────────────────────────
  const tiers = {};
  allNodes.forEach(n => {
    if (!tiers[n.tier]) tiers[n.tier] = [];
    tiers[n.tier].push(n);
  });
  const tierKeys = Object.keys(tiers).map(Number).sort((a,b)=>a-b);

  // 计算每个节点的 x 坐标（基于同 tier 内的位置索引）
  const pos = {};
  tierKeys.forEach(t => {
    const nodes = tiers[t];
    const totalW = nodes.length * NW + (nodes.length-1) * HGAP;
    nodes.forEach((n,i) => {
      pos[n.id] = {
        x: PAD + i*(NW+HGAP),
        y: PAD + (t-1)*(NH+VGAP),
        w: totalW,
        node: n,
        tier: t,
        i,
      };
    });
  });

  // ── 用最大宽度来定画布大小 ─────────────────────────────────────
  let maxW = 0;
  Object.values(pos).forEach(p => { maxW = Math.max(maxW, p.x + NW + PAD); });
  const maxTier = Math.max(...tierKeys);
  const totalH  = PAD*2 + maxTier*(NH+VGAP) - VGAP;

  // ── 连线 SVG ──────────────────────────────────────────────────
  let lines = '';
  allNodes.forEach(n => {
    const to = pos[n.id];
    if (!to) return;
    (n.requires||[]).forEach(reqId => {
      const from = pos[reqId];
      if (!from) return;
      const x1 = from.x + NW/2,  y1 = from.y + NH;
      const x2 = to.x   + NW/2,  y2 = to.y;
      const cy1 = y1 + VGAP*0.45, cy2 = y2 - VGAP*0.45;
      const gotFrom = TS.unlockedIds.has(reqId);
      const gotTo   = TS.unlockedIds.has(n.id);
      const active  = gotFrom && gotTo;
      const partial = gotFrom && !gotTo;
      const stroke  = active  ? BC.main
                    : partial ? BC.dim+'0.5)'
                    : 'rgba(255,255,255,0.07)';
      const sw = active ? 2 : 1;
      if (active) lines += `<path d="M${x1},${y1} C${x1},${cy1} ${x2},${cy2} ${x2},${y2}"
        fill="none" stroke="${BC.main}" stroke-width="3.5" opacity="0.12"/>`;
      lines += `<path d="M${x1},${y1} C${x1},${cy1} ${x2},${cy2} ${x2},${y2}"
        fill="none" stroke="${stroke}" stroke-width="${sw}"
        ${active ? 'class="tt-line-active"' : 'stroke-dasharray="4,4"'}/>`;
    });
  });

  // ── 节点 SVG ──────────────────────────────────────────────────
  let nodes_svg = '';
  allNodes.forEach(n => {
    const p = pos[n.id];
    if (!p) return;
    const {x,y} = p;
    const got       = TS.unlockedIds.has(n.id);
    const prereq    = (n.requires||[]).every(r=>TS.unlockedIds.has(r));
    const afford    = TS.skillPoints >= (TIER_COST[n.tier]||999);
    const isAct     = ACTIVE_SPECIALS.has(n.effect?.SPECIAL);
    const canUnlock = !got && prereq && afford;
    const cantAff   = !got && prereq && !afford;
    const locked    = !got && !prereq;
    const subCol    = SUB_COLS[n.sub] || '#8b949e';

    let bgFill, borderCol, borderW, textCol, opacity;
    if (got)         { bgFill=BC.dim+'0.14)'; borderCol=subCol; borderW=1.8; textCol='#e6edf3'; opacity=1; }
    else if (canUnlock) { bgFill=BC.dim+'0.07)'; borderCol=BC.main; borderW=1.8; textCol='#e6edf3'; opacity=1; }
    else if (cantAff)   { bgFill='rgba(255,255,255,0.02)'; borderCol='rgba(255,255,255,0.14)'; borderW=1; textCol='#8b949e'; opacity=0.8; }
    else                { bgFill='rgba(255,255,255,0.01)'; borderCol='rgba(255,255,255,0.05)'; borderW=1; textCol='#484f58'; opacity=0.45; }

    const tierC = n.tier<=3?'#3fb950':n.tier<=6?'#e3b341':n.tier<=9?'#58a6ff':'#f85149';
    const nameStr = n.nameEn.length>14 ? n.nameEn.slice(0,13)+'…' : n.nameEn;
    const cost = TIER_COST[n.tier]||'?';
    const clickFn = locked?'':got?`showNodeDetail('${n.id}')`:`unlockNode('${n.id}')`;

    const _enterDelay = Math.min(n.tier * 28 + (pos[n.id]?.i||0) * 14, 500);
    nodes_svg += `
      <g class="tt-node-g tt-node-enter" data-id="${n.id}"
        style="cursor:${locked?'not-allowed':'pointer'};opacity:${opacity};animation-delay:${_enterDelay}ms;"
        onclick="${clickFn}"
        onmouseenter="ttNodeHover('${n.id}',true)"
        onmouseleave="ttNodeHover('${n.id}',false)">
        <!-- glow halo -->
        <rect x="${x-3}" y="${y-3}" width="${NW+6}" height="${NH+6}" rx="9"
          fill="${BC.dim}0.07)" opacity="0" class="tt-node-glow" data-id="${n.id}"/>
        <!-- shadow -->
        ${(got||canUnlock)?`<rect x="${x+1}" y="${y+2}" width="${NW}" height="${NH}" rx="7" fill="rgba(0,0,0,0.45)"/>`:''}
        <!-- body -->
        <rect x="${x}" y="${y}" width="${NW}" height="${NH}" rx="7"
          fill="${bgFill}" stroke="${borderCol}" stroke-width="${borderW}"/>
        <!-- top shimmer -->
        ${got?`<rect x="${x+2}" y="${y+1}" width="${NW-4}" height="1" fill="${BC.dim}0.45)"/>`:''}
        <!-- sub color strip left -->
        <rect x="${x}" y="${y+8}" width="2.5" height="${NH-16}" rx="1.2"
          fill="${subCol}" opacity="${got?'0.7':locked?'0.12':'0.35'}"/>
        <!-- tier badge -->
        <rect x="${x+8}" y="${y+5}" width="18" height="10" rx="2.5" fill="${tierC}28"/>
        <text x="${x+17}" y="${y+13}" text-anchor="middle"
          font-family="'JetBrains Mono',monospace" font-size="6.5"
          fill="${tierC}" font-weight="600">T${n.tier}</text>
        <!-- name -->
        <text x="${x+NW/2+2}" y="${y+28}" text-anchor="middle"
          font-family="'JetBrains Mono',monospace" font-size="8"
          fill="${textCol}" font-weight="${got?'600':'400'}">${nameStr}</text>
        <!-- chinese -->
        <text x="${x+NW/2+2}" y="${y+40}" text-anchor="middle"
          font-family="'JetBrains Mono',monospace" font-size="6"
          fill="${got?'rgba(230,237,243,0.45)':'rgba(255,255,255,0.15)'}">${n.name.length>10?n.name.slice(0,9)+'…':n.name}</text>
        <!-- active dot -->
        ${isAct&&!got?`<circle cx="${x+NW-8}" cy="${y+8}" r="3.5" fill="#e3b341" opacity="0.85"/>`:''}
        <!-- unlock check -->
        ${got?`<circle cx="${x+NW-8}" cy="${y+8}" r="5.5" fill="rgba(63,185,80,0.2)" stroke="#3fb950" stroke-width="1.2"/>
               <text x="${x+NW-8}" y="${y+12}" text-anchor="middle" font-size="7" fill="#3fb950" font-weight="bold">✓</text>`:''}
        <!-- cost -->
        ${!got&&!locked?`<text x="${x+NW-5}" y="${y+NH-4}" text-anchor="end"
          font-family="'JetBrains Mono',monospace" font-size="6"
          fill="${afford?'rgba(255,255,255,0.3)':'rgba(255,80,80,0.4)'}">${cost}pt</text>`:''}
        <!-- pulse border for unlockable -->
        ${canUnlock?`<rect x="${x}" y="${y}" width="${NW}" height="${NH}" rx="7"
          fill="none" stroke="${BC.main}" stroke-width="1.2" opacity="0.35"
          class="tt-pulse-border"/>`:''}
      </g>`;
  });

  // ── 组装 HTML ─────────────────────────────────────────────────
  el.innerHTML = `
    <style>
      .tt-pulse-border { animation:ttPulseB 2s ease-in-out infinite; }
    </style>

    <!-- 节点详情浮层 -->
    <div id="ttNodeDetail"></div>

    <!-- 缩放控件 -->
    <div id="ttZoomBar">
      <div class="tt-zoom-btn" onclick="ttZoomIn()" title="放大">+</div>
      <div class="tt-zoom-btn" onclick="ttZoomOut()" title="缩小">−</div>
      <div class="tt-zoom-btn" onclick="ttZoomReset()" title="重置" style="font-size:9px;">⌂</div>
    </div>

    <!-- 树画布 -->
    <div id="ttTreeCanvas">
      <svg id="ttTreeSvg"
        width="${maxW}" height="${totalH}"
        viewBox="0 0 ${maxW} ${totalH}">

        <!-- 网格点 -->
        ${tierKeys.map(t=>{
          const nodes = tiers[t];
          return nodes.map((_,i)=>`<circle cx="${PAD+i*(NW+HGAP)+NW/2}" cy="${PAD+(t-1)*(NH+VGAP)+NH/2}"
            r="1" fill="rgba(255,255,255,0.03)"/>`).join('');
        }).join('')}

        <!-- tier 分隔横线 -->
        ${tierKeys.map(t=>t>1?`<line x1="${PAD}" y1="${PAD+(t-1)*(NH+VGAP)-VGAP/2}"
          x2="${maxW-PAD}" y2="${PAD+(t-1)*(NH+VGAP)-VGAP/2}"
          stroke="rgba(255,255,255,0.03)" stroke-width="1" stroke-dasharray="3,9"/>`:''
        ).join('')}

        <!-- tier 标签 -->
        ${tierKeys.map(t=>`<text x="6" y="${PAD+(t-1)*(NH+VGAP)+NH/2+3}"
          font-family="'JetBrains Mono',monospace" font-size="7" fill="rgba(72,79,88,0.4)"
          font-weight="500">T${t}</text>`).join('')}

        <!-- 连线 -->
        <g>${lines}</g>
        <!-- 节点 -->
        <g>${nodes_svg}</g>
      </svg>
    </div>
  `;

  // ── 绑定缩放 + 平移 ───────────────────────────────────────────
  const canvas = el.querySelector('#ttTreeCanvas');
  const svg    = el.querySelector('#ttTreeSvg');
  if (!canvas || !svg) return;

  let scale = 1, tx = 0, ty = 0;
  let dragging = false, lastX = 0, lastY = 0;

  function applyTransform () {
    svg.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
    svg.style.transformOrigin = '0 0';
  }

  // 初始居中
  requestAnimationFrame(() => {
    const cw = canvas.offsetWidth, ch = canvas.offsetHeight;
    const sw = maxW, sh = totalH;
    scale = Math.min(cw/sw, ch/sh, 1) * 0.88;
    tx = (cw - sw*scale)/2;
    ty = 16;
    applyTransform();
  });

  // 滚轮缩放
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const rect  = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const delta = e.deltaY < 0 ? 1.12 : 0.89;
    const ns = Math.max(0.18, Math.min(3.5, scale * delta));
    tx = mx - (mx - tx) * (ns/scale);
    ty = my - (my - ty) * (ns/scale);
    scale = ns;
    applyTransform();
  }, { passive:false });

  // 拖拽平移
  canvas.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    canvas.classList.add('grabbing');
  });
  window.addEventListener('mousemove', e => {
    if (!dragging) return;
    tx += e.clientX - lastX; ty += e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    applyTransform();
  });
  window.addEventListener('mouseup', () => {
    dragging = false;
    canvas.classList.remove('grabbing');
  });

  // 触摸支持
  let lastTouchDist = 0;
  canvas.addEventListener('touchstart', e => {
    if (e.touches.length===1) { dragging=true; lastX=e.touches[0].clientX; lastY=e.touches[0].clientY; }
    if (e.touches.length===2) { const dx=e.touches[0].clientX-e.touches[1].clientX, dy=e.touches[0].clientY-e.touches[1].clientY; lastTouchDist=Math.hypot(dx,dy); }
  }, {passive:true});
  canvas.addEventListener('touchmove', e => {
    if (e.touches.length===1 && dragging) {
      tx+=e.touches[0].clientX-lastX; ty+=e.touches[0].clientY-lastY;
      lastX=e.touches[0].clientX; lastY=e.touches[0].clientY; applyTransform();
    }
    if (e.touches.length===2) {
      const dx=e.touches[0].clientX-e.touches[1].clientX, dy=e.touches[0].clientY-e.touches[1].clientY;
      const d=Math.hypot(dx,dy); if (!lastTouchDist) return;
      const ns=Math.max(0.18,Math.min(3.5,scale*d/lastTouchDist));
      scale=ns; lastTouchDist=d; applyTransform();
    }
    e.preventDefault();
  }, {passive:false});
  canvas.addEventListener('touchend', () => { dragging=false; lastTouchDist=0; });

  // 缩放按钮
  window.ttZoomIn    = () => { scale=Math.min(3.5,scale*1.2); applyTransform(); };
  window.ttZoomOut   = () => { scale=Math.max(0.18,scale/1.2); applyTransform(); };
  window.ttZoomReset = () => {
    const cw=canvas.offsetWidth, ch=canvas.offsetHeight;
    scale=Math.min(cw/maxW,ch/totalH,1)*0.88;
    tx=(cw-maxW*scale)/2; ty=16; applyTransform();
  };

  // ── hover + detail ─────────────────────────────────────────
  window.ttNodeHover = function (id, entering) {
    document.querySelectorAll(`.tt-node-glow[data-id="${id}"]`).forEach(r => {
      r.setAttribute('opacity', entering?'1':'0');
    });
  };

  window.showNodeDetail = function (id) {
    const n = (window.NODE_MAP||{})[id];
    const detail = document.getElementById('ttNodeDetail');
    if (!n || !detail) return;
    const got   = TS.unlockedIds.has(id);
    const fx    = fmtFX(n.effect);
    const isAct = ACTIVE_SPECIALS.has(n.effect?.SPECIAL);
    const subCol = SUB_COLS[n.sub]||'#8b949e';
    detail.style.display = 'block';
    detail.innerHTML = `
      <div style="position:absolute;top:0;left:0;right:0;height:1px;
        background:linear-gradient(90deg,transparent,${subCol}66,transparent);"></div>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:7px;">
        <div>
          <span style="font-size:7px;color:${subCol};letter-spacing:.1em;">T${n.tier} · ${n.sub}</span>
          ${isAct?` <span style="font-size:7px;color:var(--accent-orange);">◆ ACTIVE</span>`:''}
          <div style="font-size:12px;font-weight:600;color:var(--accent-green);margin-top:3px;
            text-shadow:0 0 8px rgba(63,185,80,0.3);">${n.nameEn}</div>
          <div style="font-size:9px;color:rgba(139,148,158,0.7);">${n.name}</div>
        </div>
        <button onclick="document.getElementById('ttNodeDetail').style.display='none'"
          style="background:transparent;border:none;color:rgba(72,79,88,0.7);
          cursor:pointer;font-size:13px;padding:0;line-height:1;margin-left:8px;flex-shrink:0;">✕</button>
      </div>
      <div style="font-size:8px;color:rgba(139,148,158,0.8);line-height:1.7;margin-bottom:8px;
        max-height:80px;overflow-y:auto;">${n.desc||''}</div>
      ${fx?`<div style="font-size:7px;color:rgba(88,166,255,.85);margin-bottom:5px;line-height:1.6;">${fx}</div>`:''}
      ${n.unlockCondition?`<div style="font-size:7px;color:rgba(227,179,65,.8);margin-bottom:5px;">⚠ ${fmtCond(n.unlockCondition)}</div>`:''}
      <div style="font-size:8px;${got?'color:var(--accent-green);':'color:rgba(72,79,88,0.7);'}">
        ${got?'✓ UNLOCKED · 已解锁':'COST: '+(TIER_COST[n.tier]||'?')+' pts'}
      </div>
    `;
  };
}

// ── ACTIVE tab ─────────────────────────────────────────────────
function renderActive (el, branch) {
  // 非 tree tab 用滚动容器
  el.style.overflowY = 'auto';
  el.style.padding = '0 10px 10px';
  let h = '';

  // ── Planet Engine (SCIENCE only) ──────────────────────────────
  if (branch === 'SCIENCE') {
    const engOk = TS.specialFlags.has('orbital_nudge_unlock') ||
                  TS.specialFlags.has('abyss_protocol_unlock');
    const rate  = TS.engineFuelRate;
    const COEFF = 0.0006;
    const M     = (window.planet?.mass) || 10;

    h += `<div class="sub-h">PLANET ENGINE (行星发动机)</div>`;
    h += `<div class="eng-w">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <div>
          <span style="font-size:10px;font-weight:600;color:${engOk?'var(--accent-orange)':'var(--text-muted)'};">Planet Engine</span>
          <span style="font-size:8px;color:var(--text-muted);margin-left:6px;">行星发动机</span>
        </div>
        <div style="display:flex;align-items:center;gap:5px;">
          <span style="font-size:9px;color:${engOk?(TS.engineActive?'var(--accent-red)':'var(--accent-green)'):'var(--text-muted)'};">
            ${engOk?(TS.engineActive?'RUNNING (运行)':'READY (就绪)'):'LOCKED (未解锁)'}
          </span>
          <button id="skpin-eng" class="sk-pin${TS.pinnedSkills.has('__engine')?' pinned':''}"
            onclick="toggleSkillPin('__engine')"
            title="${TS.pinnedSkills.has('__engine')?'Unpin from HUD':'Pin to HUD (固定到主界面)'}">📌</button>
        </div>
      </div>`;

    if (engOk) {
      h += `
        <!-- Fuel slider -->
        <div style="margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;font-size:8px;
            color:var(--text-muted);margin-bottom:3px;">
            <span>FUEL RATE (燃料速率)</span>
            <span id="engFuelVal" style="color:var(--accent-orange);">${rate.toFixed(1)} ppl/s</span>
          </div>
          <input type="range" id="engSlider" min="0" max="5" step="0.1"
            value="${rate}" style="width:100%;"
            oninput="updateEngSlider(this)"/>
          <div style="display:flex;justify-content:space-between;font-size:7px;
            color:var(--text-muted);margin-top:2px;">
            <span>0</span>
            <span>ppl/s · F ∝ BURN RATE</span>
            <span>5</span>
          </div>
        </div>

        <!-- Direction + stats -->
        <div style="display:flex;gap:8px;align-items:flex-start;margin-bottom:8px;">
          <canvas id="engVec" width="52" height="52"
            style="flex-shrink:0;border:1px solid var(--border-muted);
            border-radius:4px;background:#0d1117;"></canvas>
          <div style="flex:1;min-width:0;">
            <div style="font-size:7px;color:var(--text-muted);margin-bottom:2px;">
              DIRECTION · W/A/S/D · ↑↓←→
            </div>
            <div id="engDirTxt" style="font-size:8px;color:var(--text-secondary);">
              No input (无输入)
            </div>
            <div id="engThrust" style="font-size:7px;color:var(--text-muted);margin-top:3px;">
              THRUST: ${(rate*COEFF).toFixed(4)} N-eq
            </div>
            <div id="engDv" style="font-size:7px;color:var(--text-muted);margin-top:1px;">
              Δv/s: ${(rate*COEFF/M*60).toFixed(5)}
            </div>
            <div id="engCost" style="font-size:7px;margin-top:1px;
              color:${rate*60>30?'var(--accent-red)':'var(--accent-orange)'};">
              POP COST: ${(rate*60).toFixed(1)} %/yr
            </div>
          </div>
        </div>

        <!-- Toggle -->
        <button onclick="toggleEngine()"
          style="width:100%;padding:6px;border-radius:4px;cursor:pointer;
          font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:600;
          letter-spacing:.1em;transition:all .15s;
          ${TS.engineActive
            ? 'background:linear-gradient(180deg,#8b2000,#5a1000);border:1px solid rgba(248,81,73,.5);color:#ff8060;'
            : 'background:linear-gradient(180deg,#21262d,#1a1f26);border:1px solid var(--border-default);color:var(--text-primary);'}">
          ${TS.engineActive?'■ ENGINE ON · CLICK TO STOP':'▶ ENGINE OFF · CLICK TO START'}
        </button>
        <div style="margin-top:5px;font-size:7px;color:var(--text-muted);">
          Δv = (F/M)·dt · F = rate×0.0006 · M = ${M} (planet mass)
        </div>`;
    } else {
      h += `
        <div style="font-size:8px;color:var(--text-muted);padding:5px 0;line-height:1.7;">
          Requires: <span style="color:var(--accent-blue);">Abyss Initiative HQ</span> (T10 Backbone)
          or <span style="color:var(--accent-blue);">Orbital Propulsion Array</span> (T10 Material).
          <br/><span style="opacity:.6;">(需解锁 深渊计划总部 或 轨道推进器阵列)</span>
        </div>`;
    }
    h += `</div>`; // end eng-w

    // Start canvas loop after render
    requestAnimationFrame(() => {
      initEngVecLoop();
      const sl = document.getElementById('engSlider');
      if (sl) {
        sl.value = TS.engineFuelRate;
        sl.style.setProperty('--val', (TS.engineFuelRate/5*100)+'%');
      }
    });
  }

  // ── Skill cards ───────────────────────────────────────────────
  const actNodes = (window.ALL_NODES||[]).filter(n =>
    n.branch === branch && ACTIVE_SPECIALS.has(n.effect?.SPECIAL));

  h += `<div class="sub-h">ACTIVE SKILLS (主动技能) · ${actNodes.length}</div>`;

  if (!actNodes.length) {
    h += `<div style="font-size:9px;color:var(--text-muted);padding:5px 0;">
      Unlock more nodes to reveal active skills.<br/>(解锁更多节点以显示主动技能)
    </div>`;
  }

  actNodes.forEach(n => {
    const got = TS.unlockedIds.has(n.id);
    const sp  = n.effect?.SPECIAL;
    const def = SKILL_CATALOGUE[sp] || { label:n.nameEn, nameZh:n.name, icon:'◆', cd:0, costLabel:()=>'—', desc:'' };
    const cd  = TS.cooldowns[n.id] || 0;
    const ready = got && cd === 0;

    let statusStr, statusColor;
    if (!got)    { statusStr='🔒 T'+n.tier; statusColor='var(--text-muted)'; }
    else if (cd) { statusStr='CD: '+cd+'yr'; statusColor='var(--accent-orange)'; }
    else         { statusStr='READY'; statusColor='var(--accent-green)'; }

    h += `
      <div class="sk-c">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:4px;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="font-size:16px;line-height:1;">${def.icon||'◆'}</span>
            <div>
              <div style="font-size:10px;font-weight:600;color:${got?'var(--text-primary)':'var(--text-muted)'};">${def.label}</div>
              <div style="font-size:8px;color:var(--text-muted);">${def.nameZh||n.name}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;margin-left:5px;">
            <span style="font-size:8px;font-weight:600;color:${statusColor};">${statusStr}</span>
            <button id="skpin-${n.id}" class="sk-pin${TS.pinnedSkills.has(n.id)?' pinned':''}"
              onclick="toggleSkillPin('${n.id}')"
              title="${TS.pinnedSkills.has(n.id)?'Unpin from HUD':'Pin to HUD'}">📌</button>
          </div>
        </div>
        <div style="font-size:7px;color:var(--text-secondary);line-height:1.6;margin-bottom:6px;">
          ${def.desc||n.desc||''}
        </div>
        <div style="display:flex;gap:8px;font-size:7px;color:var(--text-muted);margin-bottom:5px;">
          <span>COST: <span style="color:var(--accent-red);">${typeof def.costLabel==='function'?def.costLabel(TS):def.costLabel}</span></span>
          <span>·</span>
          <span>CD: <span style="color:var(--accent-orange);">${def.cd>=999?'ONCE':def.cd>0?def.cd+'yr':'NONE'}</span></span>
        </div>
        <button class="sk-x" ${ready?'':'disabled'}
          onclick="openSkillConfirm('${n.id}')">
          ${ready?'▶ EXECUTE · 执行':got?(cd?'COOLDOWN · '+cd+'yr':'—'):'NOT UNLOCKED · 未解锁'}
        </button>
      </div>`;
  });

  el.innerHTML = h;
}

// Engine vec canvas loop
let _engLoopRunning = false;
function initEngVecLoop () {
  if (_engLoopRunning) return;
  _engLoopRunning = true;
  function loop () {
    if (!panelOpen || activeTab !== 'active') { _engLoopRunning = false; return; }
    drawEngVec();
    updateEngStats();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

function drawEngVec () {
  const c = document.getElementById('engVec');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0,0,52,52);
  ctx.fillStyle='#0d1117'; ctx.fillRect(0,0,52,52);
  // crosshairs
  ctx.strokeStyle='rgba(255,255,255,.07)'; ctx.lineWidth=.5;
  ctx.beginPath(); ctx.moveTo(26,2); ctx.lineTo(26,50); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2,26); ctx.lineTo(50,26); ctx.stroke();
  // circle
  ctx.beginPath(); ctx.arc(26,26,18,0,Math.PI*2);
  ctx.strokeStyle='rgba(255,255,255,.05)'; ctx.stroke();

  const {x:dx,y:dy} = TS.engineDir;
  if (TS.engineActive && (dx||dy)) {
    const L=16;
    const baseC = TS.engineFuelRate>0?'#ff6b35':'rgba(88,166,255,.65)';
    ctx.strokeStyle=baseC; ctx.lineWidth=2; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(26,26); ctx.lineTo(26+dx*L,26+dy*L); ctx.stroke();
    const ang = Math.atan2(dy,dx);
    ctx.fillStyle=baseC;
    ctx.beginPath();
    ctx.moveTo(26+dx*L,26+dy*L);
    ctx.lineTo(26+dx*L-7*Math.cos(ang-.5),26+dy*L-7*Math.sin(ang-.5));
    ctx.lineTo(26+dx*L-7*Math.cos(ang+.5),26+dy*L-7*Math.sin(ang+.5));
    ctx.closePath(); ctx.fill();
    // Thrust glow dot at center
    ctx.beginPath(); ctx.arc(26,26,3,0,Math.PI*2);
    ctx.fillStyle='rgba(255,107,53,.8)'; ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(26,26,3,0,Math.PI*2);
    ctx.fillStyle = TS.engineActive?'rgba(248,81,73,.7)':'rgba(255,255,255,.12)';
    ctx.fill();
  }
}

function updateEngStats () {
  const {x:dx,y:dy} = TS.engineDir;
  const dirs=[];
  if (dx<-.3) dirs.push('←A');
  if (dx>.3)  dirs.push('→D');
  if (dy<-.3) dirs.push('↑W');
  if (dy>.3)  dirs.push('↓S');
  const dt = document.getElementById('engDirTxt');
  if (dt) {
    dt.textContent = dirs.length ? dirs.join('+') : (TS.engineActive?'No input':'W/A/S/D ↑↓←→');
    dt.style.color = dirs.length&&TS.engineActive?'var(--accent-orange)':'var(--text-secondary)';
  }
  const rate = TS.engineFuelRate, COEFF=0.0006, M=(window.planet?.mass)||10;
  const th=document.getElementById('engThrust');
  if (th) th.textContent='THRUST: '+(rate*COEFF).toFixed(4)+' N-eq';
  const dv=document.getElementById('engDv');
  if (dv) dv.textContent='Δv/s: '+(rate*COEFF/M*60).toFixed(5);
  const fv=document.getElementById('engFuelVal');
  if (fv) fv.textContent=rate.toFixed(1)+' ppl/s';
  const ec=document.getElementById('engCost');
  const c=rate*60;
  if (ec) { ec.textContent='POP COST: '+c.toFixed(1)+' %/yr'; ec.style.color=c>30?'var(--accent-red)':'var(--accent-orange)'; }
}

window.updateEngSlider = function (s) {
  TS.engineFuelRate = parseFloat(s.value);
  s.style.setProperty('--val', (TS.engineFuelRate/5*100)+'%');
};

window.toggleEngine = function () {
  const engOk = TS.specialFlags.has('orbital_nudge_unlock') ||
                TS.specialFlags.has('abyss_protocol_unlock');
  if (!engOk && !TS.engineActive) {
    toast('ENGINE LOCKED · 需解锁「轨道推进器阵列」(T10)', false, 3000);
    return;
  }
  TS.engineActive = !TS.engineActive;
  if (panelOpen && activeTab==='active') renderContent();
  _renderHud();
  toast(TS.engineActive?'IGNITION · 行星发动机点火':'SHUTDOWN · 发动机关闭', !TS.engineActive, 3000);
};

// ── PASSIVE tab ────────────────────────────────────────────────
function renderPassive (el, branch) {
  el.style.overflowY = 'auto';
  el.style.padding = '0 10px 10px';
  const passives = (window.ALL_NODES||[]).filter(n=>
    n.branch===branch && TS.unlockedIds.has(n.id) &&
    !ACTIVE_SPECIALS.has(n.effect?.SPECIAL));
  let h = `<div class="sub-h">ACTIVE PASSIVES (已生效被动) · ${passives.length}</div>`;

  if (!passives.length) {
    h += `<div style="font-size:9px;color:var(--text-muted);padding:5px 0;">
      No passive effects yet.<br/>(尚未解锁被动效果)
    </div>`;
  }

  passives.forEach(n => {
    const fx = fmtFX(n.effect);
    h += `
      <div class="pass-i">
        <div style="display:flex;justify-content:space-between;margin-bottom:2px;">
          <span style="font-size:9px;font-weight:600;color:var(--accent-green);">${n.nameEn}</span>
          <span style="font-size:7px;color:var(--text-muted);">T${n.tier} · ${n.sub}</span>
        </div>
        <div style="font-size:8px;color:var(--text-muted);margin-bottom:3px;">${n.name}</div>
        ${fx?`<div style="font-size:7px;color:rgba(88,166,255,.75);line-height:1.6;">${fx}</div>`:''}
      </div>`;
  });
  el.innerHTML = h;
}

// ── Helpers ─────────────────────────────────────────────────────
function fmtCond (uc) {
  const p=[];
  if (uc.minYear)            p.push('YR≥'+uc.minYear);
  if (uc.maxEntropy!=null)   p.push('ENT≤'+uc.maxEntropy);
  if (uc.magicPotencyMax!=null) p.push('MAGIC≤'+Math.round(uc.magicPotencyMax*100)+'%');
  if (uc.theocracyMin!=null) p.push('THEO≥'+uc.theocracyMin);
  if (uc.strikeUsedMin!=null)p.push('STRIK≥'+uc.strikeUsedMin);
  if (uc.minChaosDuration!=null) p.push('CHAOS≥'+uc.minChaosDuration+'yr');
  if (uc.atmosMin!=null)     p.push('ATM≥'+Math.round(uc.atmosMin*100)+'%');
  if (uc.radMax!=null)       p.push('RAD≤'+Math.round(uc.radMax*100)+'%');
  return p.join(' · ');
}

function fmtFX (fx) {
  if (!fx) return '';
  const p=[];
  if (fx.tempMaxBonus)       p.push('+'+fx.tempMaxBonus+'K MAX');
  if (fx.tempMinBonus)       p.push(fx.tempMinBonus+'K MIN');
  if (fx.tempRangeBonus)     p.push('±'+fx.tempRangeBonus+'K RANGE');
  if (fx.atmosRecoveryMult)  p.push('ATM_REC ×'+fx.atmosRecoveryMult);
  if (fx.atmosErosionMult)   p.push('ATM_ERO ×'+fx.atmosErosionMult);
  if (fx.radDamageMult)      p.push('RAD ×'+fx.radDamageMult);
  if (fx.tidalDamageMult)    p.push('TIDAL ×'+fx.tidalDamageMult);
  if (fx.popGrowthMult)      p.push('POP_GRW ×'+fx.popGrowthMult);
  if (fx.collapseThreshBonus)p.push('COLLAPSE '+fx.collapseThreshBonus);
  if (fx.undergroundCap)     p.push('UG ≤'+fx.undergroundCap);
  if (fx.skillPointMult)     p.push('SP ×'+fx.skillPointMult);
  if (fx.entropyDecayBonus)  p.push('ENT_DEC +'+fx.entropyDecayBonus);
  if (fx.entropyGainMult)    p.push('ENT_GN ×'+fx.entropyGainMult);
  if (fx.dehydRateMult)      p.push('DEHYD ×'+fx.dehydRateMult);
  if (fx.predAccuracyBonus)  p.push('PRED +'+fx.predAccuracyBonus+'%');
  if (fx.divineWillMult)     p.push('DIV ×'+fx.divineWillMult);
  return p.join('  ');
}

function getBEPct () {
  const nodes=(window.ALL_NODES||[]).filter(n=>n.branch===TS.branch&&n.beContrib);
  if (!nodes.length) return 0;
  return nodes.filter(n=>TS.unlockedIds.has(n.id)).length/nodes.length*100;
}

function toast (msg, ok, dur=2800) {
  window.showToast?.(msg, ok, dur);
}

// ================================================================
// SAVE / LOAD INTERFACE
// ================================================================
window.getTechTreeSave = function () {
  return {
    branch:      TS.branch,
    unlockedIds: [...TS.unlockedIds],
    specialFlags:[...TS.specialFlags],
    pinnedSkills:[...TS.pinnedSkills],
    activeEffects: TS.activeEffects,
    pendingEffects: TS.pendingEffects,
    // intentionally NOT saving skillPoints — fresh start each game
  };
};

window.applyTechTreeSave = function (data) {
  if (!data) return;
  if (data.branch)       TS.branch = data.branch;
  if (data.unlockedIds)  TS.unlockedIds  = new Set(data.unlockedIds);
  if (data.specialFlags) TS.specialFlags = new Set(data.specialFlags);
  if (data.pinnedSkills) TS.pinnedSkills  = new Set(data.pinnedSkills);
  if (data.activeEffects)  TS.activeEffects  = data.activeEffects;
  if (data.pendingEffects) TS.pendingEffects = data.pendingEffects;
  // Rebuild effects from restored state
  rebuildEffects();
  // Refresh UI
  if (typeof uiRefresh === 'function') uiRefresh();
  if (typeof _renderHud === 'function') _renderHud();
  console.log('[TechTree] save restored · branch:', TS.branch,
    '· unlocked:', TS.unlockedIds.size);
};

// ================================================================
// MAIN LOOP HOOKS
// ================================================================
function init () {
  window._bMax = window.TEMP_ABSOLUTE_MAX || 900;
  window._bMin = window.TEMP_ABSOLUTE_MIN || 20;

  buildButton();
  buildPanel();

  // ── Reliable year-tick via rAF polling (works regardless of main.js internals) ──
  // Track in 0.1-year steps so SP updates every ~6 real seconds at speed 1
  let _lyrFrac = Math.floor((window.gameTime||0) * 10) - 1;
  let _lyr     = Math.floor(window.gameTime||0) - 1;  // whole-year tick (cooldowns etc)
  let _lt  = Date.now();
  function _ttLoop () {
    requestAnimationFrame(_ttLoop);
    const gt       = window.gameTime || 0;
    const yrFrac   = Math.floor(gt * 10);   // 0.1-year ticks
    const yr       = Math.floor(gt);        // whole-year ticks

    // ── 0.1-year tick: earn SP ──
    if (yrFrac > _lyrFrac) {
      _lyrFrac = yrFrac;
      window.techTreeSpTick?.();            // SP-only mini tick
      const _bpts = document.getElementById('ttBtnPts');
      if (_bpts) _bpts.textContent = Math.floor(TS.skillPoints);
    }

    // ── whole-year tick: cooldowns, effects, HUD refresh ──
    if (yr > _lyr) {
      _lyr = yr;
      window.techTreeYearTick?.();
      const _bpts = document.getElementById('ttBtnPts');
      if (_bpts) _bpts.textContent = Math.floor(TS.skillPoints);
      if (panelOpen) uiRefresh();
      _renderHud();
    }
    // Engine particles + physics
    const now = Date.now();
    const dt  = Math.min((now - _lt) / 1000, 0.05);
    _lt = now;
    window.applyPlanetEngine?.(dt);
    window.drawEngineParticles?.();
    // Timeline redact
    if (TS.specialFlags.has('timeline_blackout')) {
      const tl = document.getElementById('timeline');
      if (tl && !tl.dataset.blurred) {
        tl.style.filter = 'blur(4px) brightness(0.15)';
        tl.dataset.blurred = '1';
      }
    }
    window._techDormancyActive = TS.specialFlags.has('dormancy_active');
    // Keep engine HUD direction text live
    if (TS.pinnedSkills.has('__engine') && (TS.engineActive || TS.engineFuelRate > 0)) {
      const dt = document.getElementById('hudEngDir');
      if (dt) {
        const d = TS.engineDir;
        const dirs = [];
        if (d.x < -.3) dirs.push('←'); if (d.x > .3) dirs.push('→');
        if (d.y < -.3) dirs.push('↑'); if (d.y > .3) dirs.push('↓');
        dt.textContent = dirs.length ? dirs.join('') : 'W/A/S/D';
        dt.style.color = dirs.length ? 'rgba(248,81,73,0.8)' : 'rgba(72,79,88,0.5)';
      }
    }
  }
  _ttLoop();

  // Also wrap window.updateSystem if available (belt-and-suspenders)
  const _us = window.updateSystem;
  if (_us) {
    window.updateSystem = function () {
      _us.apply(this, arguments);
    };
  }

  console.log('[TechTree v3.0] ready · nodes:', window.ALL_NODES?.length ?? '?');
}

})();
