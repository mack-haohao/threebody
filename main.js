// ================================================================
// TRISOLARIS · MAIN ENGINE  v4.0
// ================================================================

// ── SUPABASE · reuse instance from index.html, or create if needed ──
(function initSupabase() {
  if (window._sb) return;
  const lib = window.supabase || (typeof supabase !== 'undefined' ? supabase : null);
  if (lib && lib.createClient) {
    window._sb = lib.createClient(
      'https://pfxpftfspomcqzfgfsav.supabase.co',
      'sb_publishable_gfzYslRSXdaUt3L3WlJVCA_Sqt60XUN'
    );
  } else {
    // CDN未加载时提供降级空实现，避免后续调用崩溃
    window._sb = {
      from: () => ({ update: () => ({ eq: () => Promise.resolve({data:null,error:null}) }), select: () => ({ eq: () => ({ single: () => Promise.resolve({data:null,error:null}) }) }), insert: () => Promise.resolve({data:null,error:null}) }),
      auth: { signUp: () => Promise.resolve({data:null,error:null}), signInWithPassword: () => Promise.resolve({data:null,error:null}) }
    };
    console.warn('Supabase CDN 未能加载，已降级为本地模式 (offline mode)');
  }
})();
const supabase = window._sb;
// canvas 变量声明为全局，在 DOMContentLoaded 后赋值
let canvas, ctx, fpCanvas, fpCtx;

function initCanvas() {
  canvas = document.getElementById("gameCanvas");
  fpCanvas = document.getElementById("fpCanvas");
  if (!canvas) { console.error("找不到 gameCanvas 元素"); return false; }
  if (!fpCanvas) { console.error("找不到 fpCanvas 元素"); return false; }
  ctx = canvas.getContext("2d");
  fpCtx = fpCanvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  fpCanvas.width = 440;
  fpCanvas.height = 240;
  window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
  return true;
}

// ================== PHYSICS CONSTANTS  GRAVITATIONAL TUNING==================
const G_SUNS = 0.35; // STAR-TO-STAR GRAVITY  +59% vs baseline, prevents lone escape
const G_PLANET = 0.28; // STAR-TO-PLANET GRAVITY  reduced to match large softening radius
const AU_SCALE = 260; // PIXELS PER AU  compact system, wider temperature swings
const COSMIC_BG_TEMP = 3; // COSMIC BACKGROUND TEMPERATURE in Kelvin
const EPS_SUN = 900; // SUN SOFTENING  ~30px radius, prevents star overlap
const EPS_PLANET = 2500; // PLANET SOFTENING  ~50px radius, prevents initial infall

// ================== TEMPERATURE THRESHOLDS  SURVIVAL BOUNDS==================
const TEMP_ABSOLUTE_MAX = 900; // INCINERATION THRESHOLD  instant death above this
const TEMP_ABSOLUTE_MIN = 20; // FREEZE THRESHOLD  instant death below this
const TEMP_DEHY_MAX = 500; // DEHYDRATION HEAT CAP  upper bound when fully dehydrated
const TEMP_DEHY_MIN = 80; // DEHYDRATION COLD CAP  lower bound when fully dehydrated
const TEMP_NORM_MAX = 340; // NORMAL HEAT LIMIT  above this, stress begins
const TEMP_NORM_MIN = 220; // NORMAL COLD LIMIT  below this, stress begins
const TEMP_COMFORT_MAX = 300; // COMFORT ZONE UPPER BOUND  population grows freely here
const TEMP_COMFORT_MIN = 255; // COMFORT ZONE LOWER BOUND  population grows freely here

// ================== CIVILIZATION CONSTANTS  PROGRESSION CAPS==================
const MAX_CIV_LEVEL = 20;
const COLLAPSE_COOLDOWN_YEARS = 10;

// ================== SESSION & HERITAGE  LOAD FROM LOCALSTORAGE==================
let session = JSON.parse(localStorage.getItem("threebody_session")) || {
  username: "Observer",
  civ: 1,
  collapseToastShown: false,
};
let civGeneration = parseInt(session.civ) || 1;
let techInheritance = parseFloat(session.techInheritance) || 0;
let planetFellIntoSun = false;
let civLevel = Math.min(
  MAX_CIV_LEVEL,
  civGeneration + Math.floor(techInheritance * 5),
);

// ================== GAME STATE  RUNTIME VARIABLES==================
let gameTime = 0;
let lastRealTime = Date.now();
let speed = 1.0;
let frameCount = 0;
let trailPoints = [];
let gameOver = false;
let deathTriggered = false;

// ================== PLANET  INITIAL POSITION & VELOCITY==================
// Placed far from all suns near system barycenter — stable starting orbit
// Velocity is tangential to net gravity from barycenter
// rv scale kept small so randomness does not break the orbit
let planet = {
  x: -80 + rv(20),
  y: -220 + rv(20),
  vx: 2.2 + rv(0.15),
  vy: 0.8 + rv(0.15),
  mass: 10,
  size: 5,
};
let populationReal = 100;
let planetTemp = 285;
let planetRadiation = 0.1;
let planetTidal = 0.05;
let planetAtmosphere = 0.85;
let undergroundCityBonus = 0;

// ================== DEHYDRATION / SOCIAL  CIVILIZATION PRESSURE VARS==================
let theoryDehydrate = 0;
let actualDehydrate = 0;
let socialStability = 75;
let socialMomentum = 0;
let lastCollapseYear = -999;
let collapseToastShown = false;

// ================== ERA  STABLE vs CHAOTIC TRACKING==================
let currentEra = "STABLE";
let consecutiveChaosDuration = 0;

// ================== EVENT MODIFIERS  PER-YEAR TEMPORARY EFFECTS==================
let eventModifiers = { popDelta: 0, collapseLineBonus: 0, dehydrateForce: 0 };

// ================== TIMELINE & EVENTS  HISTORY LOG==================
let history = [];
let yearEvents = {};
let lastYear = -1;

// ================== ZOOM  AUTO-FIT CAMERA==================
let zoomLevel = 1.0;

// ================== SUNS  THREE-BODY INITIAL CONDITIONS==================
// Each run gets a random velocity/position nudge — true chaos every time
function rv(s) {
  return (Math.random() - 0.5) * s;
}
let suns = [
  {
    x: 280 + rv(20),
    y: -30 + rv(20),
    vx: 0.2 + rv(0.15),
    vy: 1.3 + rv(0.15),
    mass: 9500,
    lum: 1.2,
    color: "#ff6b35",
    glowColor: "rgba(255,107,53,0.22)",
    size: 22,
    name: "alpha·甲",
  },
  {
    x: -280 + rv(20),
    y: 30 + rv(20),
    vx: -0.2 + rv(0.15),
    vy: -1.3 + rv(0.15),
    mass: 8500,
    lum: 1.0,
    color: "#ffaa00",
    glowColor: "rgba(255,170,0,0.18)",
    size: 17,
    name: "beta·乙",
  },
  {
    x: 20 + rv(20),
    y: 420 + rv(20),
    vx: -0.8 + rv(0.15),
    vy: 0.1 + rv(0.15),
    mass: 7000,
    lum: 0.7,
    color: "#e6edf3",
    glowColor: "rgba(230,237,243,0.15)",
    size: 13,
    name: "gamma·丙",
  },
];

// ZERO OUT INITIAL SYSTEM MOMENTUM  prevents drift
(function balanceMomentum() {
  let totalM = suns.reduce(function (a, s) {
    return a + s.mass;
  }, 0);
  let sumVX = suns.reduce(function (a, s) {
    return a + s.vx * s.mass;
  }, 0);
  let sumVY = suns.reduce(function (a, s) {
    return a + s.vy * s.mass;
  }, 0);
  suns.forEach(function (s) {
    s.vx -= sumVX / totalM;
    s.vy -= sumVY / totalM;
  });
})();

// ================== EVENTS POOL  YEAR EVENT LIBRARY==================
const EVENTS_POOL = [
  { era: "STABLE", text: "大丰收 Great harvest season", fx: { pop: 2 } },
  {
    era: "STABLE",
    text: "农业科学突破 Agricultural breakthrough",
    fx: { pop: 1 },
  },
  { era: "STABLE", text: "人口普查完成 Population census completed", fx: {} },
  { era: "STABLE", text: "新城市建立 New city founded", fx: { pop: 1 } },
  { era: "STABLE", text: "天文台落成 Astronomical observatory built", fx: {} },
  {
    era: "STABLE",
    text: "贸易路线开通 Trade routes established",
    fx: { pop: 1 },
  },
  { era: "STABLE", text: "文化艺术繁荣 Culture and arts flourishing", fx: {} },
  { era: "STABLE", text: "医学进步 Medicine advances", fx: { pop: 2 } },
  { era: "STABLE", text: "哲学学派创立 Philosophy school founded", fx: {} },
  {
    era: "STABLE",
    text: "运河系统竣工 Canal system completed",
    fx: { pop: 1 },
  },
  { era: "STABLE", text: "外交条约签订 Diplomatic treaty signed", fx: {} },
  { era: "STABLE", text: "粮食盈余入库 Food surplus stored", fx: { pop: 1 } },
  {
    era: "STABLE",
    text: "人口达到新高 Population milestone reached",
    fx: { pop: 2 },
  },
  {
    era: "STABLE",
    text: "工程奇迹竣工 Engineering marvel constructed",
    fx: { pop: 1 },
  },
  {
    era: "STABLE",
    text: "净水系统建成 Water purification system built",
    fx: { pop: 1 },
  },
  { era: "STABLE", text: "教育体系扩展 Education system expanded", fx: {} },
  { era: "STABLE", text: "历法改革颁布 Calendar reform enacted", fx: {} },
  {
    era: "STABLE",
    text: "太平盛世宣告 Era of peace proclaimed",
    fx: { pop: 3 },
  },
  { era: "STABLE", text: "种子库建立 Seed bank established", fx: {} },
  { era: "STABLE", text: "脱水协议优化 Dehydration protocols refined", fx: {} },
  {
    era: "STABLE",
    text: "复苏仪式举行 Rehydration ceremony celebrated",
    fx: { pop: 2 },
  },
  { era: "STABLE", text: "星图发布 Stellar cartography published", fx: {} },
  { era: "STABLE", text: "治理委员会选举 Governance council elected", fx: {} },
  {
    era: "STABLE",
    text: "轨道力学理论突破 Orbital mechanics breakthrough",
    fx: {},
  },
  {
    era: "STABLE",
    text: "地下城市扩建 Underground city expansion",
    fx: { underground: 0.05 },
  },
  {
    era: "STABLE",
    text: "太阳能高效采集 Solar energy harvested",
    fx: { pop: 1 },
  },
  { era: "STABLE", text: "冶金技术精进 Metallurgy refined", fx: { pop: 1 } },
  {
    era: "STABLE",
    text: "理性时代宣告 Age of reason proclaimed",
    fx: { pop: 2 },
  },
  {
    era: "STABLE",
    text: "地下海洋发现 Underground ocean discovered",
    fx: { pop: 2 },
  },
  { era: "STABLE", text: "太阳预测精度提升 Solar prediction improved", fx: {} },
  {
    era: "CHAOS",
    text: "太阳耀斑损毁作物 Solar flare damages crops",
    fx: { pop: -3 },
  },
  {
    era: "CHAOS",
    text: "紧急脱水令颁布 Emergency dehydration order",
    fx: { dehydForce: 5 },
  },
  { era: "CHAOS", text: "沿海地区潮汐洪水 Tidal flooding", fx: { pop: -2 } },
  {
    era: "CHAOS",
    text: "温度骤升致牲畜死亡 Temperature spike",
    fx: { pop: -2 },
  },
  {
    era: "CHAOS",
    text: "恐慌与社会动荡 Panic and social unrest",
    fx: { collapseBonus: 10, pop: -1 },
  },
  {
    era: "CHAOS",
    text: "脱水营拥挤不堪 Dehydration camps overcrowded",
    fx: { pop: -1 },
  },
  { era: "CHAOS", text: "通讯中断 Communication blackout", fx: {} },
  {
    era: "CHAOS",
    text: "粮食暴动爆发 Food riots erupt",
    fx: { pop: -3, collapseBonus: 10 },
  },
  { era: "CHAOS", text: "紧急委员会召集 Emergency council convenes", fx: {} },
  {
    era: "CHAOS",
    text: "极端辐射侦测 Extreme radiation detected",
    fx: { pop: -2 },
  },
  { era: "CHAOS", text: "磁极偏移观测 Magnetic pole shift observed", fx: {} },
  {
    era: "CHAOS",
    text: "地下避难所启用 Underground shelters activated",
    fx: { underground: 0.02 },
  },
  {
    era: "CHAOS",
    text: "大规模脱水协议执行 Mass dehydration protocol",
    fx: { dehydForce: 8 },
  },
  {
    era: "CHAOS",
    text: "三日凌空·天色赤红 Three suns above - sky burns",
    fx: { pop: -2 },
  },
  {
    era: "CHAOS",
    text: "基础设施崩溃 Infrastructure collapse",
    fx: { pop: -4 },
  },
  {
    era: "CHAOS",
    text: "人口撤往高地 Population flees to highlands",
    fx: { pop: -2 },
  },
  {
    era: "CHAOS",
    text: "水源蒸发殆尽 Water sources evaporate",
    fx: { pop: -3 },
  },
  { era: "CHAOS", text: "白夜持续 Night fails to come", fx: { pop: -1 } },
  { era: "CHAOS", text: "引力异常侦测 Gravitational anomaly detected", fx: {} },
  {
    era: "CHAOS",
    text: "轨道共振危机 Orbital resonance crisis",
    fx: { pop: -2 },
  },
  {
    era: "CHAOS",
    text: "电磁脉冲侦测 Electromagnetic pulse detected",
    fx: { pop: -1 },
  },
  {
    era: "CHAOS",
    text: "太阳风剥蚀大气层 Solar wind strips atmosphere",
    fx: { pop: -2 },
  },
  {
    era: "CHAOS",
    text: "潮汐应力开裂地表 Tidal stress cracks surface",
    fx: { pop: -2 },
  },
  {
    era: "CHAOS",
    text: "双日凌空·热浪滔天 Two suns align - heat wave",
    fx: { pop: -4 },
  },
  {
    era: "CHAOS",
    text: "极寒夜降临 Extreme cold night descends",
    fx: { pop: -3 },
  },
  { era: "ANY", text: "新天文现象记录 New astronomical phenomenon", fx: {} },
  { era: "ANY", text: "领导层更迭 Leadership generation change", fx: {} },
  { era: "ANY", text: "极地探险出发 Expedition to polar regions", fx: {} },
  { era: "ANY", text: "异常太阳排列 Unusual solar configuration", fx: {} },
  { era: "ANY", text: "古代遗迹发现 Ancient ruins discovered", fx: {} },
  { era: "ANY", text: "流星雨观测 Meteor shower observed", fx: {} },
  {
    era: "ANY",
    text: "太阳预测模型更新 Solar prediction model updated",
    fx: {},
  },
  { era: "ANY", text: "文化变革开始 Cultural revolution begins", fx: {} },
  { era: "ANY", text: "深地质勘测进行 Deep geology survey", fx: {} },
  { era: "ANY", text: "大气成分分析 Atmospheric composition analyzed", fx: {} },
  { era: "ANY", text: "记忆传承仪式 Memory transmission ceremony", fx: {} },
  { era: "ANY", text: "三星食记录 Tri-solar eclipse recorded", fx: {} },
  {
    era: "ANY",
    text: "前代文明遗存技术应用 Prior civilization tech applied",
    fx: { pop: 1 },
  },
  { era: "ANY", text: "文明编号刻入石碑 Civ number carved in stone", fx: {} },
  { era: "ANY", text: "危机管理演习 Crisis management drill", fx: {} },
  {
    era: "ANY",
    text: "沙漠化加剧 Desertification accelerates",
    fx: { pop: -1 },
  },
  {
    era: "ANY",
    text: "地壳活动加剧 Tectonic activity spikes",
    fx: { pop: -2 },
  },
  {
    era: "ANY",
    text: "部落间条约破裂 Inter-clan treaty broken",
    fx: { collapseBonus: 8 },
  },
  {
    era: "ANY",
    text: "秘密脱水技术泄露 Dehydration technique leaked",
    fx: { dehydForce: 3 },
  },
  { era: "ANY", text: "天才科学家诞生 Prodigious scientist born", fx: {} },
  { era: "ANY", text: "观日者公会成立 Sun-watcher guild founded", fx: {} },
  { era: "ANY", text: "冰川退缩记录 Glacial retreat recorded", fx: {} },
  { era: "ANY", text: "引力透镜现象观测 Gravitational lens observed", fx: {} },
  { era: "ANY", text: "天空堡垒开工 Sky fortress construction begins", fx: {} },
  {
    era: "ANY",
    text: "地下城市扩建 Underground city expanded",
    fx: { underground: 0.03 },
  },
  { era: "ANY", text: "磁共振导航测试 Magnetic navigation tested", fx: {} },
  { era: "ANY", text: "太阳预报量子级突破 Quantum solar forecasting", fx: {} },
  { era: "ANY", text: "天文大会召开 Grand astronomical congress", fx: {} },
  {
    era: "ANY",
    text: "气候预测失败 Climate prediction failure",
    fx: { pop: -1 },
  },
  { era: "ANY", text: "星际尘埃遮蔽 Interstellar dust obscures suns", fx: {} },
  { era: "ANY", text: "引力灾难警告 Gravitational disaster warning", fx: {} },
  {
    era: "ANY",
    text: "文明存续委员会成立 Civ preservation council founded",
    fx: {},
  },
  {
    era: "ANY",
    text: "轨道预测模型崩溃 Orbital prediction model fails",
    fx: { pop: -1 },
  },
  {
    era: "ANY",
    text: "极端生物新物种发现 New extremophile species found",
    fx: {},
  },
  { era: "ANY", text: "本地植物突变记录 Local flora mutation noted", fx: {} },
  { era: "ANY", text: "太阳辐射模型修订 Solar emission model revised", fx: {} },
];

// ================== DISPLAY INIT  USERNAME & AVATAR==================
if (session.username) {
  const el = document.getElementById("usernameDisplay");
  if (el) el.textContent = session.username.toUpperCase();
  const av = document.getElementById("avatarChar");
  if (av) av.textContent = session.username[0].toUpperCase();
}

function getCollapseToastShown() {
  return !!session.collapseToastShown;
}
async function setCollapseToastShown() {
  session.collapseToastShown = true;
  localStorage.setItem("threebody_session", JSON.stringify(session));
  const sessionData = JSON.parse(localStorage.getItem("threebody_session") || "{}");
  if (sessionData.userId) {
    await supabase
      .from("user_profiles")
      .update({ collapse_toast_shown: true })
      .eq("id", sessionData.userId);
  }
}
collapseToastShown = getCollapseToastShown();

// ================== TOAST  ANIMATED NOTIFICATION SYSTEM==================
function showToast(msg, isSuccess, duration) {
  if (duration === undefined) duration = 2800;
  if (isSuccess === undefined) isSuccess = true;
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = "toast " + (isSuccess ? "success" : "error");
  const icon = document.createElement("canvas");
  icon.className = "toast-icon";
  icon.width = 40;
  icon.height = 40;
  const label = document.createElement("span");
  label.textContent = msg;
  label.style.letterSpacing = "0.1em";
  toast.appendChild(icon);
  toast.appendChild(label);
  container.appendChild(toast);
  const tctx = icon.getContext("2d");
  let start = Date.now();
  (function draw() {
    let p = Math.min((Date.now() - start) / 600, 1);
    tctx.clearRect(0, 0, 40, 40);
    tctx.strokeStyle = isSuccess ? "#3fb950" : "#f85149";
    tctx.lineWidth = 2.5;
    tctx.lineCap = "round";
    tctx.lineJoin = "round";
    tctx.beginPath();
    if (isSuccess) {
      const ease = p < 0.5 ? 2 * p * p : -1 + (4 - 2 * p) * p;
      if (ease < 0.4) {
        tctx.moveTo(8, 20);
        tctx.lineTo(8 + 9 * (ease / 0.4), 20 + 9 * (ease / 0.4));
      } else {
        tctx.moveTo(8, 20);
        tctx.lineTo(17, 29);
        tctx.lineTo(
          17 + 16 * ((ease - 0.4) / 0.6),
          29 - 18 * ((ease - 0.4) / 0.6),
        );
      }
    } else {
      tctx.moveTo(10, 10);
      tctx.lineTo(10 + 20 * p, 10 + 20 * p);
      if (p > 0.5) {
        tctx.moveTo(30, 10);
        tctx.lineTo(30 - 20 * ((p - 0.5) * 2), 10 + 20 * ((p - 0.5) * 2));
      }
    }
    tctx.stroke();
    if (p < 1) requestAnimationFrame(draw);
  })();
  setTimeout(function () {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(70px) scale(0.9)";
    setTimeout(function () {
      toast.remove();
    }, 400);
  }, duration);
}

// ================== TEMPERATURE PHYSICS  IRRADIANCE MODEL==================
function calcTargetTemp() {
  let irradiance = 0;
  suns.forEach(function (s) {
    let d_AU = Math.hypot(s.x - planet.x, s.y - planet.y) / AU_SCALE;
    if (d_AU < 0.05) d_AU = 0.05;
    irradiance += s.lum / (d_AU * d_AU);
  });
  let T_eq = 285 * Math.pow(Math.max(irradiance, 0.001), 0.25);
  let atmBuffer = planetAtmosphere * 0.25;
  T_eq = T_eq * (1 - atmBuffer) + 285 * atmBuffer;
  T_eq =
    T_eq * (1 - undergroundCityBonus * 0.15) +
    285 * undergroundCityBonus * 0.15;
  T_eq = Math.max(COSMIC_BG_TEMP, T_eq);
  return T_eq;
}

// ================== COLLAPSE THRESHOLD  CIV-LEVEL DEPENDENT==================
function getCollapseThreshold() {
  let base = 30 + 69 * Math.pow(1 - civLevel / MAX_CIV_LEVEL, 2);
  base += eventModifiers.collapseLineBonus;
  return Math.min(99, base);
}

// ================== TEMP LIMITS  SCALED BY CIV LEVEL & DEHYDRATION==================
function getTempLimits() {
  let bonus = (civLevel - 1) * 4;
  let dehy = actualDehydrate / 100;
  let minLimit = TEMP_NORM_MIN - bonus * (1 - dehy * 0.3);
  let maxLimit = TEMP_NORM_MAX + bonus * (1 - dehy * 0.3);
  minLimit -= dehy * (TEMP_NORM_MIN - TEMP_DEHY_MIN);
  maxLimit += dehy * (TEMP_DEHY_MAX - TEMP_NORM_MAX);
  minLimit -= undergroundCityBonus * 30;
  maxLimit += undergroundCityBonus * 50;
  return { min: minLimit, max: maxLimit };
}

// ================== MAIN LOOP  PHYSICS + RENDER EACH FRAME==================
const MAX_TRAIL = 120;

function loop() {
  frameCount++;
  if (gameOver) return;

  const now = Date.now();
  const realDelta = Math.min((now - lastRealTime) / 1000, 0.1);
  lastRealTime = now;
  const YEAR_SECONDS = 60;
  gameTime += (realDelta / YEAR_SECONDS) * speed;

  const dt = speed * 0.4;

  ctx.fillStyle = "#010409";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // === PHYSICS ENGINE  EULER-CROMER INTEGRATION===
  suns.forEach(function (s) {
    s.ax = 0;
    s.ay = 0;
  });
  for (let i = 0; i < suns.length; i++) {
    for (let j = i + 1; j < suns.length; j++) {
      let dx = suns[j].x - suns[i].x,
        dy = suns[j].y - suns[i].y;
      let distSq = dx * dx + dy * dy + EPS_SUN;
      let dist = Math.sqrt(distSq);
      let f = (G_SUNS * suns[i].mass * suns[j].mass) / distSq;
      let ax = (f * dx) / (dist * suns[i].mass);
      let ay = (f * dy) / (dist * suns[i].mass);
      suns[i].ax += ax;
      suns[i].ay += ay;
      suns[j].ax -= (ax * suns[i].mass) / suns[j].mass;
      suns[j].ay -= (ay * suns[i].mass) / suns[j].mass;
    }
  }

  planet.ax = 0;
  planet.ay = 0;
  for (let si = 0; si < suns.length; si++) {
    let s = suns[si];
    let dx = s.x - planet.x,
      dy = s.y - planet.y;
    let rawD = Math.hypot(dx, dy);
    let distSq = dx * dx + dy * dy + EPS_PLANET;
    let f = (G_PLANET * s.mass * planet.mass) / distSq;
    planet.ax += (f * dx) / (Math.sqrt(distSq) * planet.mass);
    planet.ay += (f * dy) / (Math.sqrt(distSq) * planet.mass);

    if (rawD < s.size + 2) {
      if (!deathTriggered) {
        planetFellIntoSun = true;
        triggerDeath(
          "PLANETARY INFALL · " + s.name + " 吞噬行星 (技术遗产归零)",
        );
      }
      return;
    }
  }

  suns.forEach(function (s) {
    s.vx += s.ax * dt;
    s.vy += s.ay * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  });
  planet.vx += planet.ax * dt;
  planet.vy += planet.ay * dt;
  // Planet Engine thrust — requires orbital_nudge or abyss_protocol node unlocked
  if (window.TS && window.TS.engineActive &&
      (window.TS.specialFlags.has('orbital_nudge_unlock') ||
       window.TS.specialFlags.has('abyss_protocol_unlock'))) {
    const _eDir  = window.TS.engineDir;
    const _eRate = window.TS.engineFuelRate;
    if (_eRate > 0 && (_eDir.x !== 0 || _eDir.y !== 0) && populationReal > 0) {
      const _eDv = (_eRate * 0.015 / planet.mass) * dt;
      planet.vx += _eDir.x * _eDv;
      planet.vy += _eDir.y * _eDv;
    }
  }
  // === END PHYSICS==

  planet.x += planet.vx * dt;
  planet.y += planet.vy * dt;

  // ── LEASH  SOFT RESTORE FORCE WHEN PLANET WANDERS TOO FAR──
  // Compute system barycenter
  let totalMass = suns.reduce(function (a, s) {
    return a + s.mass;
  }, 0);
  let bcx =
    suns.reduce(function (a, s) {
      return a + s.x * s.mass;
    }, 0) / totalMass;
  let bcy =
    suns.reduce(function (a, s) {
      return a + s.y * s.mass;
    }, 0) / totalMass;
  let bcDist = Math.hypot(planet.x - bcx, planet.y - bcy);
  const LEASH_START = AU_SCALE * 3.5; // starts pulling gently beyond this
  const LEASH_MAX = AU_SCALE * 7.0; // strong pull here
  if (bcDist > LEASH_START) {
    let t = Math.min((bcDist - LEASH_START) / (LEASH_MAX - LEASH_START), 1.0);
    let leashF = t * t * 0.012; // quadratic ramp, subtle at first
    planet.vx += ((bcx - planet.x) / bcDist) * leashF * dt;
    planet.vy += ((bcy - planet.y) / bcDist) * leashF * dt;
  }

  // ── ZOOM + CAMERA  FOLLOW BOUNDING-BOX CENTER, NO LERP──
  let allX = suns
    .map(function (s) {
      return s.x;
    })
    .concat(planet.x);
  let allY = suns
    .map(function (s) {
      return s.y;
    })
    .concat(planet.y);
  let minX = Math.min.apply(null, allX),
    maxX = Math.max.apply(null, allX);
  let minY = Math.min.apply(null, allY),
    maxY = Math.max.apply(null, allY);
  let camX = (minX + maxX) / 2; // camera tracks bounding-box center
  let camY = (minY + maxY) / 2;
  let spanX = maxX - minX + 300,
    spanY = maxY - minY + 300; // EXTRA PADDING FOR VIEWPORT
  let targetZoom = Math.min(
    (canvas.width * 0.85) / spanX,
    (canvas.height * 0.85) / spanY,
  );
  zoomLevel = Math.max(targetZoom, 0.02);

  // ── MOMENTUM CONSERVATION  ZERO OUT SUN SYSTEM DRIFT EVERY FRAME──
  let sunTotalMass = suns.reduce(function (a, s) {
    return a + s.mass;
  }, 0);
  let meanVx =
    suns.reduce(function (a, s) {
      return a + s.vx * s.mass;
    }, 0) / sunTotalMass;
  let meanVy =
    suns.reduce(function (a, s) {
      return a + s.vy * s.mass;
    }, 0) / sunTotalMass;
  suns.forEach(function (s) {
    s.vx -= meanVx * 0.012;
    s.vy -= meanVy * 0.012;
  });

  if (frameCount % 2 === 0) {
    trailPoints.push({ x: planet.x, y: planet.y });
    if (trailPoints.length > MAX_TRAIL) trailPoints.shift();
  }

  ctx.save();
  ctx.translate(
    canvas.width / 2 - camX * zoomLevel,
    canvas.height / 2 - camY * zoomLevel,
  );
  ctx.scale(zoomLevel, zoomLevel);

  for (let i = 1; i < trailPoints.length; i++) {
    const alpha = (i / trailPoints.length) * 0.28;
    ctx.beginPath();
    ctx.strokeStyle = "rgba(88,166,255," + alpha + ")";
    ctx.lineWidth = 1.2 / zoomLevel;
    ctx.moveTo(trailPoints[i - 1].x, trailPoints[i - 1].y);
    ctx.lineTo(trailPoints[i].x, trailPoints[i].y);
    ctx.stroke();
  }

  suns.forEach(function (s) {
    const glowR = s.size * 4.5;
    const grad = ctx.createRadialGradient(
      s.x,
      s.y,
      s.size * 0.7,
      s.x,
      s.y,
      glowR,
    );
    grad.addColorStop(0, s.glowColor);
    grad.addColorStop(1, "transparent");
    ctx.beginPath();
    ctx.arc(s.x, s.y, glowR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fillStyle = s.color;
    ctx.fill();
  });

  let pColor = "#58a6ff";
  if (planetTemp > 800) pColor = "#ff2200";
  else if (planetTemp > 500) pColor = "#ff6b35";
  else if (planetTemp > 370) pColor = "#ffaa00";
  else if (planetTemp < 50) pColor = "#aad4ff";
  else if (planetTemp < 200) pColor = "#7ec8e3";
  else if (planetTemp > 240 && planetTemp < 320) pColor = "#58ff90";

  const pGlowR = planet.size * 3.5;
  const pGrad = ctx.createRadialGradient(
    planet.x,
    planet.y,
    planet.size * 0.4,
    planet.x,
    planet.y,
    pGlowR,
  );
  pGrad.addColorStop(0, pColor + "33");
  pGrad.addColorStop(1, "transparent");
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, pGlowR, 0, Math.PI * 2);
  ctx.fillStyle = pGrad;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.size, 0, Math.PI * 2);
  ctx.fillStyle = pColor;
  ctx.fill();

  ctx.restore();

  updateSystem();
  drawFP();
  requestAnimationFrame(loop);
}

// ================== SYSTEM UPDATE  PER-FRAME CIVILIZATION SIM==================
function updateSystem() {
  // Sync back any external modifications (e.g. planet engine fuel consumption)
  if (window.populationReal !== undefined) populationReal = window.populationReal;
  const year = Math.floor(gameTime);

  // ── TEMPERATURE  FAST LAG TOWARD TARGET──
  let targetTemp = calcTargetTemp();
  let tempLag = 0.055 * speed * (1 + planetAtmosphere * 0.3);
  planetTemp += (targetTemp - planetTemp) * tempLag;

  let radScore = 0;
  suns.forEach(function (s) {
    let d_AU = Math.max(
      Math.hypot(s.x - planet.x, s.y - planet.y) / AU_SCALE,
      0.05,
    );
    radScore += (s.lum * 0.25) / (d_AU * d_AU);
  });
  let radEffective =
    Math.min(1, radScore * 0.35) *
    (1 - planetAtmosphere * 0.65) *
    (1 - undergroundCityBonus * 0.4);
  planetRadiation += (radEffective - planetRadiation) * 0.007 * speed;

  let tidalScore = 0;
  suns.forEach(function (s) {
    let d = Math.hypot(s.x - planet.x, s.y - planet.y) + 10;
    tidalScore += (s.mass / 8000 / (d * d * d)) * 8e6;
  });
  tidalScore = Math.min(1, tidalScore * 0.25);
  planetTidal += (tidalScore - planetTidal) * 0.005 * speed;

  let erosion = (planetRadiation * 0.25 + planetTidal * 0.15) * 0.00015 * speed;
  let recovery = currentEra === "STABLE" ? 0.00004 * speed : 0;
  planetAtmosphere = Math.max(
    0.05,
    Math.min(1.0, planetAtmosphere - erosion + recovery),
  );

  // ── ERA  CHAOS INDEX = Σ(lum/d_AU²), forced CHAOS if planet escapes──
  let totalMassE = suns.reduce(function (a, s) {
    return a + s.mass;
  }, 0);
  let bcxE =
    suns.reduce(function (a, s) {
      return a + s.x * s.mass;
    }, 0) / totalMassE;
  let bcyE =
    suns.reduce(function (a, s) {
      return a + s.y * s.mass;
    }, 0) / totalMassE;
  let escapeDist = Math.hypot(planet.x - bcxE, planet.y - bcyE);
  let chaosIndex = 0;
  suns.forEach(function (s) {
    let d_AU = Math.max(
      Math.hypot(s.x - planet.x, s.y - planet.y) / AU_SCALE,
      0.05,
    );
    chaosIndex += s.lum / (d_AU * d_AU);
  });
  const CHAOS_HI = 3.5,
    CHAOS_LO = 1.8;
  if (escapeDist > AU_SCALE * 3.5) {
    currentEra = "CHAOS"; // planet escaped — always chaotic
  } else if (chaosIndex > CHAOS_HI) {
    currentEra = "CHAOS"; // too close to multiple suns
  } else if (chaosIndex < CHAOS_LO) {
    currentEra = "STABLE";
  }
  // else keep previous era (hysteresis)
  if (currentEra === "CHAOS") consecutiveChaosDuration += 0.01 * speed;
  else
    consecutiveChaosDuration = Math.max(
      0,
      consecutiveChaosDuration - 0.005 * speed,
    );

  // ── ACTUAL DEHYDRATE  SOCIAL SELF-ADJUSTMENT AROUND THEORY VALUE──
  // BASE DRIFT TOWARD THEORY DEHYDRATE  social inertia
  let diff = theoryDehydrate - actualDehydrate;
  let changeMag = Math.abs(diff);
  let resistance =
    0.005 / (1 + changeMag * 0.055 + consecutiveChaosDuration * 0.08);
  actualDehydrate += diff * resistance * speed;
  // SOCIAL SELF-BIAS  era + temp pressure push actual away from theory
  let tempPressure = 0;
  if (planetTemp > 400) tempPressure = Math.min(0.6, (planetTemp - 400) / 600); // heat → over-dehydrate
  if (planetTemp < 150) tempPressure = -Math.min(0.4, (150 - planetTemp) / 150); // cold → under-dehydrate
  let eraBias = currentEra === "CHAOS" ? 0.25 : -0.1;
  let unrest = Math.max(0, 60 - socialStability) / 60; // 0..1
  let selfBias = (eraBias + tempPressure) * unrest * 12; // max ±12% at full unrest
  actualDehydrate = Math.max(
    0,
    Math.min(100, actualDehydrate + selfBias * resistance * speed),
  );
  if (eventModifiers.dehydrateForce > 0) {
    actualDehydrate = Math.min(
      100,
      actualDehydrate + eventModifiers.dehydrateForce * 0.1 * speed,
    );
  }
  actualDehydrate = Math.max(0, Math.min(100, actualDehydrate));

  let dehy = actualDehydrate / 100;
  let eraBonus = currentEra === "STABLE" ? 10 : -15;
  let dehydStab = (dehy - 0.5) * 8;
  let changeStress = -Math.abs(diff) * 0.07;
  let civMod = 1 + (civLevel - 1) * 0.06 + techInheritance * 0.4;
  let stabilityTarget = Math.max(
    5,
    Math.min(95, 50 + eraBonus * civMod + dehydStab + changeStress),
  );
  socialMomentum += (stabilityTarget - socialStability) * 0.002 * speed;
  socialMomentum *= 0.94;
  socialStability += socialMomentum * speed;
  socialStability = Math.max(0, Math.min(100, socialStability));

  const collapseThreshold = getCollapseThreshold();
  if (
    actualDehydrate > collapseThreshold &&
    year - lastCollapseYear > COLLAPSE_COOLDOWN_YEARS
  ) {
    lastCollapseYear = year;
    populationReal = Math.max(0, populationReal - 20);
    if (!collapseToastShown) {
      showToast("SOCIAL COLLAPSE · 社会崩溃 · 人口-20%", false, 5000);
      setCollapseToastShown();
      collapseToastShown = true;
    }
  }

  const tempLimits = getTempLimits();
  let tempStress = 0;
  if (planetTemp <= TEMP_ABSOLUTE_MIN) {
    tempStress = 1.0;
  } else if (planetTemp < tempLimits.min) {
    let range = Math.max(1, tempLimits.min - TEMP_ABSOLUTE_MIN);
    tempStress = Math.pow((tempLimits.min - planetTemp) / range, 1.5) * 0.8;
  } else if (planetTemp >= TEMP_ABSOLUTE_MAX) {
    tempStress = 1.0;
  } else if (planetTemp > tempLimits.max) {
    let range = Math.max(1, TEMP_ABSOLUTE_MAX - tempLimits.max);
    tempStress = Math.pow((planetTemp - tempLimits.max) / range, 1.5) * 0.8;
  } else if (planetTemp >= TEMP_COMFORT_MIN && planetTemp <= TEMP_COMFORT_MAX) {
    tempStress = -0.005;
  }

  let radStress =
    planetRadiation * (1 + dehy * 0.3) * (1 - undergroundCityBonus * 0.5);
  let tidalStress = planetTidal * 0.35;
  let socialStress = Math.max(0, (40 - socialStability) / 100) * 0.25;
  let totalStress =
    tempStress * 0.55 +
    radStress * 0.2 +
    tidalStress * 0.12 +
    socialStress * 0.13;

  let baseGrowth = currentEra === "STABLE" ? 0.0025 : -0.0008;
  baseGrowth *= civMod;
  let popDelta = (baseGrowth - totalStress * 0.025) * speed;
  populationReal = Math.max(0, Math.min(100, populationReal + popDelta));

  if (!deathTriggered) {
    if (planetTemp >= TEMP_ABSOLUTE_MAX) {
      triggerDeath(
        "INCINERATION · 行星温度达" + Math.round(planetTemp) + "K · 文明焚毁",
      );
      return;
    }
    if (planetTemp <= TEMP_ABSOLUTE_MIN) {
      triggerDeath(
        "ABSOLUTE ZERO · 行星温度降至" +
          Math.round(planetTemp) +
          "K · 文明冰封",
      );
      return;
    }
    if (populationReal <= 0) {
      let cause = "CIVILIZATION EXTINCT · 文明消亡";
      // Check engine blowback first — highest priority
      if (window.TS && window.TS.engineActive && window.TS.engineFuelRate > 0) {
        cause = "ENGINE BLOWBACK · 行星发动机反噬 · 燃料耗尽，文明化为推进剂";
      } else if (tempStress > 0.7) {
        cause =
          planetTemp > 500
            ? "HEAT DEATH · " + Math.round(planetTemp) + "K · 高温灭绝"
            : "FREEZE DEATH · " + Math.round(planetTemp) + "K · 严寒灭绝";
      } else if (radStress > 0.6) {
        cause = "RADIATION COLLAPSE · 致命辐射 · 基因崩溃";
      } else if (tidalStress > 0.6) {
        cause = "TIDAL DISRUPTION · 潮汐力撕裂文明";
      } else if (socialStress > 0.4) {
        cause = "SOCIAL COLLAPSE · 社会全面崩溃";
      }
      triggerDeath(cause);
      return;
    }
  }

  // ── SOCIAL FLUCTUATION  ±10% DEVIATION FROM ACTUAL, DRIVEN BY UNREST──
  let unrestFluct = Math.max(0, 60 - socialStability) / 60; // 0..1
  // Direction: chaos/heat → people over-dehydrate spontaneously; stable → under
  let fluctDir = currentEra === "CHAOS" || planetTemp > 350 ? 1 : -1;
  let socialFluct = fluctDir * unrestFluct * 10; // max ±10%
  let socialView = Math.max(0, Math.min(100, actualDehydrate + socialFluct));

  if (year > lastYear) {
    lastYear = year;
    eventModifiers = { popDelta: 0, collapseLineBonus: 0, dehydrateForce: 0 };
    let ev = generateYearEvent(year);
    if (ev) applyEventEffect(ev);
    history.unshift({ y: year, era: currentEra, event: ev ? ev.text : null });
    if (history.length > 50) history.pop();
    renderTimeline();
    session.civ = civLevel;
    localStorage.setItem("threebody_session", JSON.stringify(session));
  }

  const popPct = Math.round(populationReal);
  setEl("popDisplay", popPct + "%");
  const popBar = document.getElementById("popBar");
  if (popBar) {
    popBar.style.width = popPct + "%";
    popBar.style.background =
      popPct > 60
        ? "linear-gradient(90deg,var(--accent-green),#58d68d)"
        : popPct > 25
          ? "linear-gradient(90deg,var(--accent-orange),#f0b433)"
          : "linear-gradient(90deg,var(--accent-red),#ff6b6b)";
  }

  setEl("barActual", null, { width: actualDehydrate + "%" });
  setEl("barFluct", null, { width: socialView + "%" });
  setEl("barTheory", null, { width: theoryDehydrate + "%" });
  setEl("theoryPct", Math.round(actualDehydrate) + "% / 100%");
  setEl("deActualVal", Math.round(actualDehydrate) + "%");
  setEl("civDisplay", civLevel + " (GEN" + civGeneration + ")");

  const tempEl = document.getElementById("tempDisplay");
  if (tempEl) {
    tempEl.textContent = Math.round(planetTemp) + "K";
    const lim = getTempLimits();
    tempEl.style.color =
      planetTemp < lim.min || planetTemp > lim.max
        ? "var(--accent-red)"
        : planetTemp >= TEMP_COMFORT_MIN && planetTemp <= TEMP_COMFORT_MAX
          ? "var(--accent-green)"
          : "var(--accent-orange)";
  }

  const radEl = document.getElementById("radDisplay");
  if (radEl) {
    const ri = Math.min(3, Math.floor(planetRadiation * 4));
    radEl.textContent = ["LOW(低)", "MOD(中)", "HIGH(高)", "LETHAL(致命)"][ri];
    radEl.style.color =
      ri === 0
        ? "var(--accent-green)"
        : ri === 1
          ? "var(--accent-orange)"
          : "var(--accent-red)";
  }

  const tidEl = document.getElementById("tidalDisplay");
  if (tidEl) {
    tidEl.textContent = ["CALM(平)", "LOW(低)", "HIGH(高)", "EXT(极)"][
      Math.min(3, Math.floor(planetTidal * 4))
    ];
    tidEl.style.color =
      planetTidal < 0.25
        ? "var(--accent-blue)"
        : planetTidal < 0.6
          ? "var(--accent-orange)"
          : "var(--accent-red)";
  }

  const atmEl = document.getElementById("atmDisplay");
  if (atmEl) {
    atmEl.textContent = Math.round(planetAtmosphere * 100) + "%";
    atmEl.style.color =
      planetAtmosphere > 0.6
        ? "var(--accent-green)"
        : planetAtmosphere > 0.3
          ? "var(--accent-orange)"
          : "var(--accent-red)";
  }

  const eraBadge = document.getElementById("eraBadge");
  if (eraBadge) {
    eraBadge.textContent =
      currentEra === "STABLE" ? "STABLE ERA (恒纪元)" : "CHAOTIC ERA (乱纪元)";
    eraBadge.className =
      "era-badge " + (currentEra === "STABLE" ? "era-stable" : "era-chaos");
  }

  const tiers = ["I", "II", "III", "IV", "V"];
  setEl(
    "evoTier",
    "TIER_" + (tiers[Math.min(4, Math.floor(civLevel / 4))] || "I"),
  );
  setEl("resistanceVal", (resistance * 1000).toFixed(2));
  setEl("adaptVal", Math.round((1 - totalStress) * 100) + "%");

  const fluctEl = document.getElementById("fluctVal");
  if (fluctEl) {
    fluctEl.textContent =
      (socialFluct >= 0 ? "+" : "") + socialFluct.toFixed(1) + "%";
    fluctEl.style.color =
      socialFluct >= 0 ? "var(--accent-green)" : "var(--accent-red)";
  }

  setEl("timeDisplay", "A.C. " + Math.floor(gameTime));
  setEl(
    "sysStatus",
    currentEra === "STABLE" ? "NOMINAL (正常)" : "ALERT (警报)",
  );
  // ── Expose state to window for tech tree engine ──
  window.gameTime       = gameTime;
  window.populationReal = populationReal;
  window.civLevel       = civLevel;
  window.currentEra     = currentEra;
  window.planet         = planet;
  window.suns           = suns;
  window.speed          = speed;
  window.consecutiveChaosDuration = consecutiveChaosDuration;
  window.planetAtmosphere = planetAtmosphere;
  window.planetRadiation  = planetRadiation;
}

function setEl(id, text, style) {
  const el = document.getElementById(id);
  if (!el) return;
  if (text !== null && text !== undefined) el.textContent = text;
  if (style) {
    Object.keys(style).forEach(function (k) {
      el.style[k] = style[k];
    });
  }
}

// ================== EVENTS  YEAR EVENT GENERATION & EFFECTS==================
function generateYearEvent(year) {
  if (yearEvents[year] !== undefined) return yearEvents[year];
  if (Math.random() > 0.4) {
    yearEvents[year] = null;
    return null;
  }
  let pool = EVENTS_POOL.filter(function (e) {
    return e.era === currentEra || e.era === "ANY";
  });
  let ev = pool[Math.floor(Math.random() * pool.length)] || null;
  yearEvents[year] = ev;
  return ev;
}

function applyEventEffect(ev) {
  if (!ev || !ev.fx) return;
  const fx = ev.fx;
  if (fx.pop) eventModifiers.popDelta += fx.pop;
  if (fx.collapseBonus) eventModifiers.collapseLineBonus += fx.collapseBonus;
  if (fx.dehydForce) eventModifiers.dehydrateForce += fx.dehydForce;
  if (fx.underground)
    undergroundCityBonus = Math.min(1, undergroundCityBonus + fx.underground);
  // APPLY POP DELTA IMMEDIATELY
  if (fx.pop)
    populationReal = Math.max(0, Math.min(100, populationReal + fx.pop * 0.5));
}

// ================== TIMELINE  RENDER HISTORY NODES==================
function renderTimeline() {
  const box = document.getElementById("timeline");
  if (!box) return;
  box.innerHTML = "";
  const NODE_W = 96;
  const visible = history.slice(0, 16);
  visible.forEach(function (h, i) {
    let node = document.createElement("div");
    // ALTERNATE ABOVE/BELOW CENTER LINE
    const isAbove = i % 2 === 0;
    node.className = "year-node " + (isAbove ? "above" : "below");
    node.style.right = i * NODE_W + "px";
    const eraColor =
      h.era === "STABLE" ? "var(--accent-green)" : "var(--accent-red)";
    const dotGlow =
      h.era === "STABLE" ? "rgba(63,185,80,0.7)" : "rgba(248,81,73,0.7)";
    const labelColor = i === 0 ? "var(--accent-blue)" : "inherit";
    const eventHtml = h.event
      ? '<span style="font-size:7px;color:rgba(230,237,243,0.4);display:block;max-width:86px;white-space:normal;line-height:1.2;margin-top:2px;">' +
        h.event +
        "</span>"
      : "";
    node.innerHTML =
      '<div class="node-dot" style="background:' +
      eraColor +
      ";box-shadow:0 0 5px " +
      dotGlow +
      ';"></div>' +
      '<span style="color:' +
      labelColor +
      ';vertical-align:middle;">A.C. ' +
      h.y +
      "</span>" +
      eventHtml;
    box.appendChild(node);
    if (i === 0) {
      node.style.opacity = "0";
      node.style.transform = "translateX(18px)";
      requestAnimationFrame(function () {
        node.style.transition = "opacity 0.5s ease, transform 0.5s ease";
        node.style.opacity = "1";
        node.style.transform = "translateX(0)";
      });
    }
  });
}

// ================== FP VIEW  FIRST-PERSON PLANET SURFACE CAMERA==================
let fpStars = null;

let fpLastW = 0,
  fpLastH = 0;

function drawFP() {
  const W = fpCanvas.width,
    H = fpCanvas.height;

  // REGENERATE STARS WHENEVER CANVAS SIZE CHANGES
  if (W !== fpLastW || H !== fpLastH || !fpStars) {
    fpLastW = W;
    fpLastH = H;
    fpStars = [];
    for (let i = 0; i < 60; i++) {
      fpStars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.6,
        r: Math.random() * 1.2 + 0.3,
        a: Math.random() * 0.4 + 0.1,
      });
    }
  }

  // SCALE FACTOR  HUD elements look correct at any resolution
  const scale = W / 440;

  fpCtx.fillStyle = "#010409";
  fpCtx.fillRect(0, 0, W, H);

  // GROUND PLANE
  fpCtx.fillStyle = "rgba(16,22,30,0.95)";
  fpCtx.fillRect(0, H * 0.62, W, H * 0.38);

  // HORIZON GLOW  color shifts with temperature and era
  const hGrad = fpCtx.createLinearGradient(0, H * 0.48, 0, H * 0.74);
  hGrad.addColorStop(0, "transparent");
  const hc =
    planetTemp > 800
      ? "rgba(255,60,0,0.18)"
      : planetTemp > 500
        ? "rgba(255,120,0,0.12)"
        : planetTemp < 80
          ? "rgba(100,160,255,0.14)"
          : currentEra === "STABLE"
            ? "rgba(63,185,80,0.05)"
            : "rgba(248,81,73,0.08)";
  hGrad.addColorStop(0.5, hc);
  hGrad.addColorStop(1, "transparent");
  fpCtx.fillStyle = hGrad;
  fpCtx.fillRect(0, H * 0.48, W, H * 0.3);

  // BACKGROUND STARS
  fpStars.forEach(function (s) {
    fpCtx.beginPath();
    fpCtx.arc(s.x, s.y, s.r * scale, 0, Math.PI * 2);
    fpCtx.fillStyle = "rgba(255,255,255," + s.a + ")";
    fpCtx.fill();
  });

  // PROJECT SUNS ONTO SKY  based on planet heading
  let vAngle = Math.atan2(planet.vy, planet.vx);
  const FOV = Math.PI * 0.95;
  suns.forEach(function (s) {
    let dx = s.x - planet.x,
      dy = s.y - planet.y;
    let d = Math.hypot(dx, dy);
    let rel = Math.atan2(dy, dx) - vAngle;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) >= FOV / 2) return;
    let sx = W / 2 + (rel / (FOV / 2)) * ((W / 2) * 0.95);
    let sy = H * 0.32;
    let d_AU = d / AU_SCALE;
    let sz = Math.min((s.size * 1.4) / (d_AU + 0.08), 35) * scale;
    const g = fpCtx.createRadialGradient(sx, sy, sz * 0.35, sx, sy, sz * 3.5);
    g.addColorStop(0, s.color + "44");
    g.addColorStop(1, "transparent");
    fpCtx.beginPath();
    fpCtx.arc(sx, sy, sz * 3.5, 0, Math.PI * 2);
    fpCtx.fillStyle = g;
    fpCtx.fill();
    fpCtx.beginPath();
    fpCtx.arc(sx, sy, sz, 0, Math.PI * 2);
    fpCtx.fillStyle = s.color;
    fpCtx.fill();
  });

  // TEMPERATURE TINT OVERLAY  red=hot blue=cold
  if (planetTemp > 450) {
    fpCtx.fillStyle =
      "rgba(255,80,0," + Math.min(0.45, (planetTemp - 450) / 750) + ")";
    fpCtx.fillRect(0, 0, W, H);
  } else if (planetTemp < 120) {
    fpCtx.fillStyle =
      "rgba(80,150,255," + Math.min(0.4, (120 - planetTemp) / 120) + ")";
    fpCtx.fillRect(0, 0, W, H);
  }

  // CROSSHAIR HUD
  const ch = W / 2,
    cv = H * 0.62;
  fpCtx.strokeStyle = "rgba(88,166,255,0.3)";
  fpCtx.lineWidth = scale;
  fpCtx.beginPath();
  fpCtx.moveTo(ch - 14 * scale, cv);
  fpCtx.lineTo(ch + 14 * scale, cv);
  fpCtx.moveTo(ch, cv - 9 * scale);
  fpCtx.lineTo(ch, cv + 5 * scale);
  fpCtx.stroke();

  // HUD TEXT  scales with canvas resolution
  const fontSize = Math.round(8 * scale);
  fpCtx.font = fontSize + "px 'JetBrains Mono',monospace";
  fpCtx.fillStyle = "rgba(88,166,255,0.55)";
  fpCtx.fillText(
    Math.round(planetTemp) +
      "K  v:" +
      Math.hypot(planet.vx, planet.vy).toFixed(1),
    8 * scale,
    H - 8 * scale,
  );
  fpCtx.fillStyle =
    currentEra === "STABLE" ? "rgba(63,185,80,0.65)" : "rgba(248,81,73,0.75)";
  const eraLabel = currentEra === "STABLE" ? "恒纪元" : "乱纪元";
  fpCtx.fillText(eraLabel, W - 42 * scale, H - 8 * scale);
}

// ================== DEATH  CIVILIZATION COLLAPSE HANDLER==================
function triggerDeath(cause) {
  if (deathTriggered) return;
  deathTriggered = true;
  gameOver = true;

  const uname = session.username;
  let techCarried = planetFellIntoSun
    ? 0
    : Math.min(0.95, techInheritance + 0.2);
  let nextGen = civGeneration + 1;

  // UPDATE SESSION AND SYNC TO SUPABASE
  session.civ = nextGen;
  session.techInheritance = techCarried;
  session.lastDeathCause = cause;
  session.collapseToastShown = false;
  localStorage.setItem("threebody_session", JSON.stringify(session));

  const sessionData = JSON.parse(localStorage.getItem("threebody_session") || "{}");
  if (sessionData.userId) {
    supabase
      .from("user_profiles")
      .update({
        civ_generation: nextGen,
        tech_inheritance: techCarried,
        save_data: null,
        collapse_toast_shown: false,
      })
      .eq("id", sessionData.userId)
      .then(({ error }) => {
        if (error) console.error("Death sync failed (死亡数据同步失败)", error);
      });
  }

  const overlay = document.createElement("div");
  overlay.style.cssText =
    "position:fixed;inset:0;background:#fff;opacity:0;z-index:10000;transition:opacity 2.8s ease;font-family:'JetBrains Mono',monospace;";
  document.body.appendChild(overlay);
  requestAnimationFrame(function () {
    overlay.style.opacity = "1";
  });

  const techText = planetFellIntoSun
    ? '<div style="color:#aaa;font-size:10px;letter-spacing:0.12em;margin-bottom:8px;">TECH INHERITANCE: 0% · 行星坠入恒星，技术遗产归零</div>'
    : '<div style="color:#666;font-size:10px;letter-spacing:0.12em;margin-bottom:8px;">TECH INHERITANCE: ' +
      Math.round(techCarried * 100) +
      "% · 传承至第" +
      nextGen +
      "代文明</div>";

  const survivalYears = Math.floor(gameTime);

  setTimeout(function () {
    overlay.innerHTML =
      '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;">' +
      '<div style="text-align:center;max-width:580px;padding:40px;animation:dfIn 1.8s ease forwards;opacity:0;">' +
      '<div style="font-size:10px;color:#bbb;letter-spacing:0.35em;margin-bottom:28px;">— CIVILIZATION RECORD · 文明档案 —</div>' +
      '<div style="font-size:12px;color:#999;letter-spacing:0.25em;margin-bottom:14px;">CIVILIZATION NO.' +
      civGeneration +
      " · 第" +
      civGeneration +
      "代文明</div>" +
      '<div style="width:50px;height:1px;background:#e0e0e0;margin:0 auto 24px;"></div>' +
      "<div style=\"font-size:28px;font-weight:500;color:#1a1a1a;letter-spacing:0.06em;line-height:1.75;margin-bottom:28px;font-family:'Rajdhani',sans-serif;\">文明的种子仍在，它将重新启动，再次开始在三体世界中命运莫测地进化<br/>--欢迎您再次登录--</div>" +
      '<div style="width:40px;height:1px;background:#e0e0e0;margin:0 auto 22px;"></div>' +
      '<div style="font-size:10px;color:#999;letter-spacing:0.15em;margin-bottom:8px;">SURVIVED · 存续 <span style="color:#444">' +
      survivalYears +
      "</span> YRS</div>" +
      '<div style="font-size:10px;color:#999;letter-spacing:0.12em;margin-bottom:8px;">CAUSE · 消亡原因:</div>' +
      '<div style="font-size:11px;color:#555;letter-spacing:0.1em;margin-bottom:20px;padding:10px 18px;border:1px solid #ddd;display:inline-block;">' +
      cause +
      "</div><br/>" +
      techText +
      '<div style="width:30px;height:1px;background:#e8e8e8;margin:18px auto;"></div>' +
      "<button onclick=\"restartCiv()\" style=\"background:transparent;border:1px solid #bbb;color:#666;padding:11px 30px;font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:0.2em;cursor:pointer;transition:all 0.2s ease;\" onmouseover=\"this.style.background='#111';this.style.color='#fff';this.style.borderColor='#111'\" onmouseout=\"this.style.background='transparent';this.style.color='#666';this.style.borderColor='#bbb'\">RESTART CIVILIZATION › 重启文明</button>" +
      '<div style="margin-top:14px;font-size:8px;color:#ccc;letter-spacing:0.12em;">TRISOLARIS SYSTEM · 三体系统</div>' +
      "</div></div>" +
      "<style>@keyframes dfIn{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}</style>";
  }, 2900);
}

window.restartCiv = function () {
  const overlay = document.querySelector('[style*="z-index:10000"]');
  if (overlay) {
    overlay.style.background = "#000";
    overlay.innerHTML = "";
  }
  setTimeout(function () {
    window.location.reload();
  }, 800);
};

// ================== CONTROLS  PLAYER INPUT HANDLERS==================
window.updateTarget = function () {
  theoryDehydrate = parseInt(document.getElementById("deSlider").value);
  showToast("DEHYDRATE CMD (脱水指令): " + theoryDehydrate + "%", true);
};

window.saveGame = async function () {
  // BUILD SAVE OBJECT  ALL GAME STATE FIELDS
  const save = {
    session: session,
    gameTime: gameTime,
    theoryDehydrate: theoryDehydrate,
    actualDehydrate: actualDehydrate,
    speed: speed,
    suns: suns,
    planet: planet,
    populationReal: populationReal,
    planetTemp: planetTemp,
    planetRadiation: planetRadiation,
    planetTidal: planetTidal,
    planetAtmosphere: planetAtmosphere,
    currentEra: currentEra,
    socialStability: socialStability,
    civGeneration: civGeneration,
    civLevel: civLevel,
    techInheritance: techInheritance,
    yearEvents: yearEvents,
    undergroundCityBonus: undergroundCityBonus,
    consecutiveChaosDuration: consecutiveChaosDuration,
    techTree: window.getTechTreeSave ? window.getTechTreeSave() : null,
  };

  // WRITE TO LOCALSTORAGE AS OFFLINE FALLBACK
  localStorage.setItem("threebody_save", JSON.stringify(save));

  // SYNC TO SUPABASE CLOUD
  const sessionData = JSON.parse(
    localStorage.getItem("threebody_session") || "{}",
  );
  if (sessionData.userId) {
    const { error } = await supabase
      .from("user_profiles")
      .update({
        save_data: save,
        civ: civLevel,
        tech_inheritance: techInheritance,
        civ_generation: civGeneration,
      })
      .eq("id", sessionData.userId);

    if (error) {
      console.error("SAVE_SYNC_FAILED (存档同步失败)", error);
      showToast("存档同步失败", false);
    } else {
      showToast("ONLINE STATE SAVED (存档成功) OK", true);
    }
  } else {
    showToast("OFFLINE STATE SAVED (存档成功) OK", true);
  }
};

window.loadGame = async function () {
  const sessionData = JSON.parse(
    localStorage.getItem("threebody_session") || "{}",
  );

  // PRIORITY: LOAD FROM SUPABASE CLOUD FIRST
  if (sessionData.userId) {
    const { data: profile, error } = await supabase
      .from("user_profiles")
      .select("save_data, civ, tech_inheritance, civ_generation")
      .eq("id", sessionData.userId)
      .single();

    if (!error && profile && profile.save_data) {
      const save = profile.save_data;
      localStorage.setItem("threebody_save", JSON.stringify(save));
      applySave(save);
      showToast("ONLINE STATE LOADED (云端读档成功) OK", true);
      return;
    } else {
      console.log("CLOUD_SAVE_NOT_FOUND · falling back to local (云端无存档·降级到本地)");
    }
  }

  // FALLBACK: LOAD FROM LOCALSTORAGE
  const raw = localStorage.getItem("threebody_save");
  if (!raw) {
    showToast("NO STATE FOUNDED 未存档", false);
    return;
  }
  const save = JSON.parse(raw);
  applySave(save);
  showToast("OFFLINE STATE LOADED (本地读档成功) OK", true);
};

// APPLY SAVE  RESTORE ALL GAME STATE FROM SAVE OBJECT
function applySave(save) {
  if (save.gameTime !== undefined) gameTime = save.gameTime;
  if (save.theoryDehydrate !== undefined)
    theoryDehydrate = save.theoryDehydrate;
  if (save.actualDehydrate !== undefined)
    actualDehydrate = save.actualDehydrate;
  if (save.speed !== undefined) speed = save.speed;
  if (save.suns) suns = save.suns;
  if (save.planet) planet = save.planet;
  if (save.populationReal !== undefined) populationReal = save.populationReal;
  if (save.planetTemp) planetTemp = save.planetTemp;
  if (save.planetRadiation !== undefined)
    planetRadiation = save.planetRadiation;
  if (save.planetTidal !== undefined) planetTidal = save.planetTidal;
  if (save.planetAtmosphere !== undefined)
    planetAtmosphere = save.planetAtmosphere;
  if (save.currentEra) currentEra = save.currentEra;
  if (save.socialStability !== undefined)
    socialStability = save.socialStability;
  if (save.civGeneration) civGeneration = save.civGeneration;
  if (save.civLevel) civLevel = save.civLevel;
  if (save.techInheritance !== undefined)
    techInheritance = save.techInheritance;
  if (save.yearEvents) yearEvents = save.yearEvents;
  if (save.undergroundCityBonus !== undefined)
    undergroundCityBonus = save.undergroundCityBonus;
  if (save.consecutiveChaosDuration !== undefined)
    consecutiveChaosDuration = save.consecutiveChaosDuration;

  // RESTORE TECH TREE (unlocks only, no skill points)
  if (save.techTree && window.applyTechTreeSave) {
    window.applyTechTreeSave(save.techTree);
  }

  // SYNC UI CONTROLS TO LOADED STATE
  trailPoints = [];
  lastYear = Math.floor(gameTime) - 1;
  document.getElementById("speedSlider").value = speed;
  document.getElementById("speedVal").innerText = speed.toFixed(1) + "x";
  document.getElementById("deSlider").value = theoryDehydrate;
  document.getElementById("deVal").innerText = theoryDehydrate + "%";
  document.getElementById("deActualVal").innerText =
    Math.round(actualDehydrate) + "%";
  lastRealTime = Date.now();
}

document.getElementById("speedSlider").oninput = function (e) {
  speed = parseFloat(e.target.value);
  document.getElementById("speedVal").innerText = speed.toFixed(1) + "x";
};

if (techInheritance > 0) {
  setTimeout(function () {
    showToast(
      "技术传承 TECH INHERITED: " +
        Math.round(techInheritance * 100) +
        "% from GEN " +
        (civGeneration - 1),
      true,
      4000,
    );
  }, 1500);
}

// 等待 DOM 就绪后再初始化 canvas 并启动游戏循环
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() {
    if (initCanvas()) {
      lastRealTime = Date.now();
      loop();
    }
  });
} else {
  // DOM 已就绪（script 在 body 底部时）
  if (initCanvas()) {
    lastRealTime = Date.now();
    loop();
  }
}
