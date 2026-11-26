/**
 * 名もなき一生 - 純粋 Canvas ドット絵ライブシーンエンジン
 * - 外部画像・外部通信ゼロ
 * - 18種のシチュエーション別アニメーションで全150イベント・7決断・13結末を表現
 * - ゲームの状態・乱数には一切干渉しない（見た目専用）
 */

const BASE_W = 192;

const PAL = {
  sumi: "#24211e",
  dark: "#3b352f",
  wood: "#6e4e34",
  woodDk: "#4a3321",
  woodLt: "#946d4c",
  thatch: "#8b7752",
  thatchDk: "#675739",
  plaster: "#efe9d8",
  plasterSh: "#d3cab4",
  tatami: "#b6b888",
  tatamiDk: "#8f9466",
  tile: "#4e5864",
  tileLt: "#6e7a88",
  gold: "#d4a63a",
  goldLt: "#f2d26b",
  seal: "#b83a2d",
  sealDk: "#7d231a",
  indigo: "#2e4b66",
  indigoLt: "#4c7294",
  leaf: "#4e7c44",
  leafLt: "#73a45b",
  leafDk: "#33542d",
  autumn: "#c95b2b",
  autumnLt: "#e59a38",
  sakura: "#f3b8c4",
  sakuraLt: "#fde0e6",
  snow: "#f7f8fa",
  snowSh: "#cfd8e3",
  skin: "#f2cba8",
  skinSh: "#d4a37d",
  white: "#fbf9f3",
  water: "#4c7996",
  waterLt: "#7aa6bf",
  earth: "#9d8360",
  earthDk: "#7a6345",
  stone: "#8d8a80",
  stoneDk: "#65625a",
  smoke: "#d7d3c8",
  sweat: "#6ec3e8",
  flame: "#ff9b38",
  flameHi: "#ffe680"
};

const SEASON_THEME = {
  spring: {
    sky: ["#9ec5d6", "#c6dce4", "#e8ede2"],
    sun: "#fff2c2",
    mtnFar: "#7f9993",
    mtnMid: "#5b7d64",
    grass: "#699352",
    grassDk: "#4c713c",
    road: "#b59b76",
    roadDk: "#937b5a",
    water: "#5387a6"
  },
  summer: {
    sky: ["#5d97c4", "#89b9dc", "#c9e2ef"],
    sun: "#fff6bf",
    mtnFar: "#6c8ea1",
    mtnMid: "#3e6c4e",
    grass: "#4e8442",
    grassDk: "#376230",
    road: "#bfa278",
    roadDk: "#997d56",
    water: "#3f7ba3"
  },
  autumn: {
    sky: ["#b87556", "#d9a06c", "#efe0b9"],
    sun: "#ffe096",
    mtnFar: "#8c695a",
    mtnMid: "#7d5539",
    grass: "#a6853c",
    grassDk: "#7d602a",
    road: "#a98c66",
    roadDk: "#846b4b",
    water: "#4b728c"
  },
  winter: {
    sky: ["#7c8ea3", "#a7b6c7", "#d8e0e8"],
    sun: "#f5f4ee",
    mtnFar: "#8a98a8",
    mtnMid: "#697785",
    grass: "#b8c0c8",
    grassDk: "#8c96a1",
    road: "#9b9387",
    roadDk: "#797167",
    water: "#546e82"
  }
};

// 全150イベントのシーン割り当て表
const EVENT_SCENE_MAP = {
  // 歩行・日常
  d7_health_a: { sceneType: "walk", variant: "stroll" },
  g_walk: { sceneType: "walk", variant: "sunset" },
  g_stretch: { sceneType: "walk", variant: "morning" },
  e_vendor: { sceneType: "walk", variant: "vendor" },

  // 学び・文筆
  d1_learn_a: { sceneType: "study", variant: "brush" },
  d1_learn_b: { sceneType: "study", variant: "abacus" },
  d2_learn_a: { sceneType: "study", variant: "reading" },
  d2_learn_b: { sceneType: "study", variant: "night" },
  d6_hobby_a: { sceneType: "study", variant: "haiku" },
  g_letter: { sceneType: "study", variant: "letter" },

  // 商い・銭勘定
  d2_trade_a: { sceneType: "shop", variant: "ledger" },
  d2_trade_b: { sceneType: "shop", variant: "customer" },
  d4_own_a: { sceneType: "shop", variant: "sign" },
  d4_own_b: { sceneType: "shop", variant: "ledger" },
  d4_own_c: { sceneType: "shop", variant: "market" },
  d5_save_a: { sceneType: "shop", variant: "jar" },
  d5_save_b: { sceneType: "shop", variant: "thrift" },
  d5_save_c: { sceneType: "shop", variant: "ledger" },
  d6_toil_a: { sceneType: "shop", variant: "night" },
  d6_toil_b: { sceneType: "shop", variant: "busy" },
  d6_toil_c: { sceneType: "shop", variant: "abacus" },
  g_small_gain: { sceneType: "shop", variant: "coin" },
  g_rice_up: { sceneType: "shop", variant: "rice" },
  g_extra_work: { sceneType: "shop", variant: "coin" },
  g_thrift: { sceneType: "shop", variant: "thrift" },
  g_bargain: { sceneType: "shop", variant: "market" },
  g_debt: { sceneType: "shop", variant: "ledger" },
  g_tip: { sceneType: "shop", variant: "coin" },
  g_household: { sceneType: "shop", variant: "ledger" },
  g_pawn: { sceneType: "shop", variant: "pawn" },
  o_rice: { sceneType: "shop", variant: "rice_market" },

  // 労働・普請・農作業
  d1_help_a: { sceneType: "work", variant: "chore" },
  d1_help_b: { sceneType: "work", variant: "errand" },
  d2_labor_a: { sceneType: "work", variant: "till" },
  d2_labor_b: { sceneType: "work", variant: "rope" },
  d3_work_a: { sceneType: "work", variant: "night" },
  d3_work_b: { sceneType: "work", variant: "craft" },
  d4_skill_a: { sceneType: "work", variant: "whet" },
  d4_skill_b: { sceneType: "work", variant: "craft" },
  d4_skill_c: { sceneType: "work", variant: "craft" },
  d6_teach_a: { sceneType: "work", variant: "teach" },
  d7_work_a: { sceneType: "work", variant: "craft" },
  d7_work_b: { sceneType: "work", variant: "teach" },
  d7_work_c: { sceneType: "work", variant: "whet" },
  d7_charity_b: { sceneType: "work", variant: "bridge" },
  g_roof: { sceneType: "work", variant: "roof" },
  g_soot: { sceneType: "work", variant: "clean" },
  g_well: { sceneType: "work", variant: "well" },
  g_firewood: { sceneType: "work", variant: "wood" },
  k_bank: { sceneType: "work", variant: "bank" },
  k_cotton: { sceneType: "work", variant: "cotton" },
  k_rapeseed: { sceneType: "work", variant: "rapeseed" },
  g_scaffold: { sceneType: "work", variant: "scaffold" },
  o_cargo: { sceneType: "work", variant: "cargo" },

  // 病・養生
  g_cold: { sceneType: "sick", variant: "bed" },
  g_fever_child: { sceneType: "sick", variant: "bed" },
  g_tooth: { sceneType: "sick", variant: "tooth" },
  g_back: { sceneType: "sick", variant: "back" },
  g_big_illness: { sceneType: "sick", variant: "severe" },
  d7_health_b: { sceneType: "sick", variant: "medicine" },
  g_hashika_child: { sceneType: "sick", variant: "epidemic" },
  g_pox: { sceneType: "sick", variant: "epidemic" },
  hist_korori: { sceneType: "sick", variant: "epidemic" },
  hist_hashika: { sceneType: "sick", variant: "epidemic" },

  // 湯屋・湯治
  d5_rest_a: { sceneType: "bath", variant: "hotspring" },
  d5_rest_c: { sceneType: "bath", variant: "herb" },
  g_bath: { sceneType: "bath", variant: "yuya" },

  // 両国の花火
  e_fireworks: { sceneType: "fireworks", variant: "ryogoku" },

  // 祭り・芝居・賑わい
  g_shoulder: { sceneType: "festival", variant: "mikoshi" },
  g_stall: { sceneType: "festival", variant: "ennichi" },
  g_mikoshi: { sceneType: "festival", variant: "mikoshi" },
  o_ebisu: { sceneType: "festival", variant: "ebisu" },
  e_sanno: { sceneType: "festival", variant: "dashi" },
  hist_bunka: { sceneType: "festival", variant: "theatre" },
  k_sumo: { sceneType: "festival", variant: "sumo" },
  o_theatre: { sceneType: "festival", variant: "theatre" },
  hist_shibai: { sceneType: "festival", variant: "theatre" },
  hist_eejanaika: { sceneType: "festival", variant: "ofuda" },
  e_bonito: { sceneType: "festival", variant: "bonito" },

  // 花見
  g_cherry: { sceneType: "hanami", variant: "river" },
  e_hanami: { sceneType: "hanami", variant: "well" },

  // 家・団らん・助け合い
  d3_home_a: { sceneType: "home_warm", variant: "feast" },
  d4_mutual_a: { sceneType: "home_warm", variant: "gathering" },
  d4_mutual_b: { sceneType: "home_warm", variant: "neighbor" },
  d4_mutual_c: { sceneType: "home_warm", variant: "feast" },
  d6_teach_b: { sceneType: "home_warm", variant: "story" },
  d6_teach_c: { sceneType: "home_warm", variant: "tea" },
  d7_charity_c: { sceneType: "home_warm", variant: "neighbor" },
  g_sekku: { sceneType: "home_warm", variant: "sekku" },
  g_wedding: { sceneType: "home_warm", variant: "feast" },
  g_friend: { sceneType: "home_warm", variant: "tea" },
  g_lend: { sceneType: "home_warm", variant: "neighbor" },
  g_standing: { sceneType: "home_warm", variant: "baby" },
  g_lullaby: { sceneType: "home_warm", variant: "baby" },
  d3_home_b: { sceneType: "home_warm", variant: "baby" },
  g_mochi: { sceneType: "home_warm", variant: "mochi" },
  d7_charity_a: { sceneType: "home_warm", variant: "soup" },

  // 川・堀・舟
  d1_play_a: { sceneType: "river", variant: "net" },
  g_swim: { sceneType: "river", variant: "swim" },
  o_bridge: { sceneType: "river", variant: "bridge" },
  g_firefly: { sceneType: "river", variant: "firefly" },
  o_tenjin: { sceneType: "river", variant: "tenjin" },

  // 正月・遊び
  d1_play_b: { sceneType: "play", variant: "kite" },
  g_nyd: { sceneType: "play", variant: "newyear" },

  // 社寺・仏事
  d5_pray_a: { sceneType: "shrine", variant: "torii" },
  d5_pray_b: { sceneType: "shrine", variant: "butsudan" },
  d5_pray_c: { sceneType: "shrine", variant: "temple" },
  g_shrine: { sceneType: "shrine", variant: "torii" },
  g_bon: { sceneType: "shrine", variant: "bon" },
  g_funeral: { sceneType: "shrine", variant: "funeral" },

  // 旅・街道
  d3_roam_a: { sceneType: "travel", variant: "highway" },
  d3_roam_b: { sceneType: "travel", variant: "inn" },
  g_peddler: { sceneType: "travel", variant: "peddler" },
  g_pass: { sceneType: "travel", variant: "rain" },
  d6_hobby_c: { sceneType: "travel", variant: "maple" },

  // 夜の静けさ・軒先の季節
  g_dusk: { sceneType: "night_quiet", variant: "dusk" },
  g_ghost: { sceneType: "night_quiet", variant: "ghost" },
  g_worry: { sceneType: "night_quiet", variant: "worry" },
  g_dream: { sceneType: "night_quiet", variant: "dream" },
  d5_rest_b: { sceneType: "night_quiet", variant: "dawn" },
  d7_health_c: { sceneType: "night_quiet", variant: "sunny" },
  g_moon: { sceneType: "night_quiet", variant: "moon" },
  g_firewatch: { sceneType: "night_quiet", variant: "watch" },
  d6_hobby_b: { sceneType: "night_quiet", variant: "morningglory" },
  g_swallow: { sceneType: "night_quiet", variant: "swallow" },
  g_windbell: { sceneType: "night_quiet", variant: "windbell" },

  // 火事・騒乱
  hist_heiin_fire: { sceneType: "fire", variant: "great" },
  hist_edo_fire: { sceneType: "fire", variant: "great" },
  g_fire_near: { sceneType: "fire", variant: "near" },
  e_bucket: { sceneType: "fire", variant: "bucket" },
  e_fire_night: { sceneType: "fire", variant: "escape" },
  hist_oshio: { sceneType: "fire", variant: "oshio" },

  // 天災・雨・雪
  g_rain: { sceneType: "storm_quake", variant: "rain" },
  g_typhoon: { sceneType: "storm_quake", variant: "typhoon" },
  hist_kyoto_quake: { sceneType: "storm_quake", variant: "quake" },
  hist_edo_quake: { sceneType: "storm_quake", variant: "quake" },
  hist_nankai: { sceneType: "storm_quake", variant: "tsunami" },
  k_flood: { sceneType: "storm_quake", variant: "flood" },
  g_snow: { sceneType: "storm_quake", variant: "snow" },

  // 時代のうねり・世相
  hist_kurofune: { sceneType: "history_wave", variant: "ship" },
  hist_tenpo_1833: { sceneType: "history_wave", variant: "famine" },
  hist_tenpo_1836: { sceneType: "history_wave", variant: "famine" },
  g_bad_harvest: { sceneType: "history_wave", variant: "famine" },
  hist_teidai: { sceneType: "history_wave", variant: "reform" },
  hist_tenpo_reform: { sceneType: "history_wave", variant: "reform" },
  hist_sakuradamon: { sceneType: "history_wave", variant: "sakurada" },
  hist_uchikowashi: { sceneType: "history_wave", variant: "riot" },
  g_quarrel: { sceneType: "history_wave", variant: "quarrel" },
  k_water: { sceneType: "history_wave", variant: "quarrel" },
  hist_meiji: { sceneType: "history_wave", variant: "meiji" }
};

export function resolveSceneConfig(eventInfo = {}) {
  const id = eventInfo.id || "";
  const title = eventInfo.title || "";
  const text = eventInfo.text || "";
  if (id && EVENT_SCENE_MAP[id]) {
    return { ...EVENT_SCENE_MAP[id], caption: title || "" };
  }
  const combined = `${title} ${text}`;
  if (/花火/.test(combined)) return { sceneType: "fireworks", variant: "ryogoku", caption: title };
  if (/花見|桜/.test(combined)) return { sceneType: "hanami", variant: "river", caption: title };
  if (/火事|大火|炎/.test(combined)) return { sceneType: "fire", variant: "near", caption: title };
  if (/地震|津波|氾濫|野分|雪|雨/.test(combined)) return { sceneType: "storm_quake", variant: "rain", caption: title };
  if (/黒船|飢饉|凶作|明治|打ちこわし/.test(combined)) return { sceneType: "history_wave", variant: "ship", caption: title };
  if (/風邪|熱|はしか|疱瘡|ころり|病|歯|腰|薬/.test(combined)) return { sceneType: "sick", variant: "bed", caption: title };
  if (/湯|風呂/.test(combined)) return { sceneType: "bath", variant: "yuya", caption: title };
  if (/祭|神輿|芝居|相撲|縁日|山車|戎/.test(combined)) return { sceneType: "festival", variant: "mikoshi", caption: title };
  if (/手習|算盤|素読|書き|句会|便り/.test(combined)) return { sceneType: "study", variant: "brush", caption: title };
  if (/社|参り|念仏|籠もり|盆|弔/.test(combined)) return { sceneType: "shrine", variant: "torii", caption: title };
  if (/旅|街道|峠|紅葉/.test(combined)) return { sceneType: "travel", variant: "highway", caption: title };
  if (/川|泳|蛍|船|橋/.test(combined)) return { sceneType: "river", variant: "bridge", caption: title };
  if (/凧|独楽|年玉/.test(combined)) return { sceneType: "play", variant: "kite", caption: title };
  if (/帳面|客|商|銭|質屋|米|仕入れ/.test(combined)) return { sceneType: "shop", variant: "ledger", caption: title };
  if (/月|夕涼|夜回り|朝顔|風鈴|燕|眠/.test(combined)) return { sceneType: "night_quiet", variant: "moon", caption: title };
  if (/祝|産声|子|餅|炊き出し|寄り合/.test(combined)) return { sceneType: "home_warm", variant: "feast", caption: title };
  if (/手伝|仕事|普請|薪|井戸|綿|菜種|道具/.test(combined)) return { sceneType: "work", variant: "craft", caption: title };
  return { sceneType: "walk", variant: "stroll", caption: title };
}

const DECISION_SCENE_MAP = {
  d1_seven: { sceneType: "study", variant: "branch" },
  d2_fifteen: { sceneType: "walk", variant: "branch" },
  d3_twentytwo: { sceneType: "travel", variant: "branch" },
  d4_thirty: { sceneType: "shop", variant: "branch" },
  d5_forty: { sceneType: "shrine", variant: "branch" },
  d6_fifty: { sceneType: "travel", variant: "maple" },
  d7_fiftyeight: { sceneType: "night_quiet", variant: "sunny" }
};

export function resolveDecisionScene(decisionId = "") {
  return DECISION_SCENE_MAP[decisionId] || { sceneType: "walk", variant: "branch" };
}

export function resolveEndingScene(endingId = "", deathCause = "natural") {
  if (endingId === "end_child") return { style: "child" };
  if (endingId === "end_early_sick" || deathCause === "illness") return { style: "early_sick" };
  if (endingId === "end_early_hard" || deathCause === "famine" || deathCause === "epidemic") return { style: "early_hard" };
  if (endingId === "end_early_accident" || deathCause === "accident") return { style: "early_accident" };
  if (endingId && endingId.startsWith("end_wealth")) return { style: "wealth" };
  if (endingId && endingId.startsWith("end_bond")) return { style: "bond" };
  if (endingId && endingId.startsWith("end_mind")) return { style: "mind" };
  if (endingId === "end_body") return { style: "body" };
  return { style: "humble" };
}

// ------------------------------------------------------------
// ピクセル描画プリミティブ
// ------------------------------------------------------------
function drawSprite(ctx, rows, palette, x, y, flipX = false) {
  const ox = Math.floor(x);
  const oy = Math.floor(y);
  const h = rows.length;
  const w = rows[0].length;
  for (let ry = 0; ry < h; ry++) {
    const row = rows[ry];
    for (let rx = 0; rx < w; rx++) {
      const ch = row[rx];
      if (ch === "." || ch === " ") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const px = flipX ? ox + (w - 1 - rx) : ox + rx;
      ctx.fillRect(px, oy + ry, 1, 1);
    }
  }
}

function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function detRand(seed) {
  let x = (seed * 374761393 + 668265263) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function nowMs() {
  return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
}

// ------------------------------------------------------------
// 主人公スプライト（5段階年齢 × 歩行2ポーズ + 土地装束）
// ------------------------------------------------------------
function getHeroPalette(landId, age) {
  let coat = "#4a6b52";
  let coatSh = "#324b38";
  let belt = "#8f6e28";
  if (age < 7) {
    coat = "#c45646";
    coatSh = "#8f392c";
    belt = "#e6b85c";
  } else if (age < 15) {
    coat = "#4b718f";
    coatSh = "#334f66";
    belt = "#d4a63a";
  } else if (age >= 60) {
    coat = "#6f685f";
    coatSh = "#4e4942";
    belt = "#403a34";
  } else if (landId === "osaka") {
    coat = "#2f4e6d";
    coatSh = "#1f354b";
    belt = "#d9d2c0";
  } else if (landId === "edo") {
    coat = "#384654";
    coatSh = "#242e38";
    belt = "#b83a2d";
  } else {
    coat = "#5d6e46";
    coatSh = "#3f4c2f";
    belt = "#7d5b3a";
  }
  return {
    H: age >= 60 ? "#dbd6cc" : PAL.sumi,
    S: PAL.skin,
    K: PAL.skinSh,
    C: coat,
    D: coatSh,
    B: belt,
    W: PAL.white,
    T: PAL.wood,
    L: PAL.woodLt,
    Z: PAL.thatch,
    P: "#302b27"
  };
}

const SPR_CHILD_0 = [
  "..HHHH..",
  ".HHHHHH.",
  ".HSSSSH.",
  "..SSSS..",
  ".CCCCCC.",
  ".CCBBCC.",
  ".DDDDDD.",
  "..D..D..",
  "..P..P.."
];
const SPR_CHILD_1 = [
  "..HHHH..",
  ".HHHHHH.",
  ".HSSSSH.",
  "..SSSS..",
  ".CCCCCC.",
  ".CCBBCC.",
  ".DDDDDD.",
  ".D....D.",
  ".P....P."
];
const SPR_YOUTH_0 = [
  "...HHH...",
  "..HHHHH..",
  "..HSSSH..",
  "...SSS...",
  "..CCCCC..",
  ".CCBBBCC.",
  ".DCCCCCD.",
  "..DDDDD..",
  "..DD.DD..",
  "..S...S..",
  "..P...P.."
];
const SPR_YOUTH_1 = [
  "...HHH...",
  "..HHHHH..",
  "..HSSSH..",
  "...SSS...",
  "..CCCCC..",
  ".CCBBBCC.",
  ".DCCCCCD.",
  "..DDDDD..",
  ".DD...DD.",
  ".S.....S.",
  ".P.....P."
];
const SPR_ADULT_0 = [
  "...HHHH...",
  "..HHHHHH..",
  "..HHSSSH..",
  "...SSSS...",
  "..CCCCCC..",
  ".CCBBBBCC.",
  ".SDCCCCDS.",
  "..DDDDDD..",
  "..DD..DD..",
  "..DD..DD..",
  "..S....S..",
  "..P....P.."
];
const SPR_ADULT_1 = [
  "...HHHH...",
  "..HHHHHH..",
  "..HHSSSH..",
  "...SSSS...",
  "..CCCCCC..",
  ".CCBBBBCC.",
  ".SDCCCCDS.",
  "..DDDDDD..",
  ".DD....DD.",
  ".D......D.",
  ".S......S.",
  ".P......P."
];
const SPR_ELDER_0 = [
  "....HHH...",
  "...HHHHH..",
  "...HHSSH..",
  "....SSS...",
  "..CCCCCC..",
  ".CCBBBBCC.",
  ".SDCCCCDT.",
  "..DDDDDDT.",
  "..DD..DDT.",
  "..S...S.T.",
  "..P...P.T."
];
const SPR_ELDER_1 = [
  "....HHH...",
  "...HHHHH..",
  "...HHSSH..",
  "....SSS...",
  "..CCCCCC..",
  ".CCBBBBCC.",
  ".SDCCCCDT.",
  "..DDDDDDT.",
  ".DD...DDT.",
  ".S.....ST.",
  ".P.....PT."
];
const SPR_NPC_0 = [
  "..HHHH..",
  ".HHHHHH.",
  ".HSSSSH.",
  "..SSSS..",
  ".CCCCCC.",
  ".CCBBCC.",
  ".DDDDDD.",
  "..D..D..",
  "..P..P.."
];
const SPR_NPC_1 = [
  "..HHHH..",
  ".HHHHHH.",
  ".HSSSSH.",
  "..SSSS..",
  ".CCCCCC.",
  ".CCBBCC.",
  ".DDDDDD.",
  ".D....D.",
  ".P....P."
];
const SPR_SIGNPOST = [
  "..........",
  ".LLLLLLLL.",
  "LWWWWWWWWL",
  "LWKKKKKKWL",
  "LWWWWWWWWL",
  ".LLLLLLLL.",
  "....TT....",
  "....TT....",
  "....TT....",
  "....TT....",
  "....TT....",
  "...TTTT..."
];
const SPR_LANTERN = [
  "..K..",
  ".RRR.",
  "RLRLR",
  "RRRRR",
  "RLRLR",
  ".RRR.",
  "..K.."
];
const ICON_COIN = [
  "..GGGGG..",
  ".GLLLLLG.",
  "GLLGGLLLG",
  "GLLKKLLLG",
  "GLLKKLLLG",
  "GLLGGLLLG",
  ".GLLLLLG.",
  "..GGGGG.."
];
const ICON_HEART = [
  ".RR...RR.",
  "RRRR.RRRR",
  "RWRRRRRRR",
  "RRRRRRRRR",
  ".RRRRRRR.",
  "..RRRRR..",
  "...RRR...",
  "....R...."
];
const ICON_BOND = [
  "..BB.BB..",
  ".BWWBWWB.",
  "BWBWWWBWB",
  "BWWBBBWWB",
  ".BWWBBB..",
  "..BWWB...",
  "...BB...."
];
const ICON_MIND = [
  "....Y....",
  "...YYY...",
  ".YYYYYYY.",
  "..YYYYY..",
  "...YYY...",
  "..YY.YY..",
  ".Y.....Y."
];
const ICON_SWEAT = [
  "...BBB...",
  "..BWWBB..",
  ".BWWWWBB.",
  ".BWWBBBB.",
  "..BBBBB..",
  ".........",
  "..B...B.."
];

function getHeroSpriteInfo(age, frame, groundY) {
  if (age < 7) return { spr: frame === 0 ? SPR_CHILD_0 : SPR_CHILD_1, y: groundY - 4 };
  if (age < 15) return { spr: frame === 0 ? SPR_YOUTH_0 : SPR_YOUTH_1, y: groundY - 6 };
  if (age >= 60) return { spr: frame === 0 ? SPR_ELDER_0 : SPR_ELDER_1, y: groundY - 6 };
  return { spr: frame === 0 ? SPR_ADULT_0 : SPR_ADULT_1, y: groundY - 7 };
}

// 土地ミニアイコン (18x18)
export function drawLandIcon(canvas, landId) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  if (landId === "kawachi") {
    pxRect(ctx, 0, 0, 18, 12, "#8ec1d6");
    pxRect(ctx, 0, 12, 18, 6, "#5e8f48");
    for (let i = 0; i < 9; i++) {
      pxRect(ctx, 1 + i, 11 - Math.floor(i / 2), 18 - i * 2, 1, "#5d7d63");
    }
    pxRect(ctx, 4, 8, 10, 2, "#8b7752");
    pxRect(ctx, 3, 10, 12, 2, "#675739");
    pxRect(ctx, 5, 12, 8, 4, "#efe9d8");
    pxRect(ctx, 8, 13, 3, 3, "#6e4e34");
    pxRect(ctx, 1, 14, 2, 1, "#f2d26b");
    pxRect(ctx, 14, 15, 2, 1, "#f2d26b");
  } else if (landId === "osaka") {
    pxRect(ctx, 0, 0, 18, 11, "#7cb0d4");
    pxRect(ctx, 0, 11, 18, 7, "#3f7ba3");
    pxRect(ctx, 11, 6, 5, 5, "#efe9d8");
    pxRect(ctx, 10, 5, 7, 1, "#4e5864");
    pxRect(ctx, 12, 3, 3, 2, "#efe9d8");
    pxRect(ctx, 11, 3, 5, 1, "#4e5864");
    pxRect(ctx, 13, 2, 1, 1, "#f2d26b");
    pxRect(ctx, 2, 10, 9, 2, "#8b6343");
    pxRect(ctx, 4, 9, 5, 1, "#9e7350");
    pxRect(ctx, 2, 11, 1, 3, "#5a3d27");
    pxRect(ctx, 10, 11, 1, 3, "#5a3d27");
    pxRect(ctx, 5, 14, 3, 1, "#7aa6bf");
    pxRect(ctx, 12, 15, 4, 1, "#7aa6bf");
  } else {
    pxRect(ctx, 0, 0, 18, 13, "#6d98c2");
    pxRect(ctx, 0, 13, 18, 5, "#877a69");
    for (let i = 0; i < 6; i++) {
      pxRect(ctx, 3 + i, 10 - i, 12 - i * 2, 1, i >= 4 ? "#f7f8fa" : "#5a708a");
    }
    pxRect(ctx, 1, 9, 7, 2, "#4e5864");
    pxRect(ctx, 2, 11, 5, 4, "#efe9d8");
    pxRect(ctx, 3, 12, 3, 3, "#4a3321");
    pxRect(ctx, 13, 9, 2, 4, "#b83a2d");
    pxRect(ctx, 13, 10, 2, 2, "#f2d26b");
    pxRect(ctx, 12, 13, 4, 2, "#3b352f");
  }
}

export function drawCardWatermark(ctx, landId, x, y, w, h) {
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = "#5e5850";
  const base = y + h;
  if (landId === "kawachi") {
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + w * 0.25, y + h * 0.35, x + w * 0.55, base - 24);
    ctx.quadraticCurveTo(x + w * 0.8, y + h * 0.25, x + w, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + w * 0.14, base - 46, 84, 46);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.12, base - 44);
    ctx.lineTo(x + w * 0.14 + 42, base - 78);
    ctx.lineTo(x + w * 0.14 + 98, base - 44);
    ctx.closePath();
    ctx.fill();
  } else if (landId === "osaka") {
    ctx.fillRect(x + w * 0.72, base - 95, 72, 95);
    ctx.fillRect(x + w * 0.74, base - 130, 48, 36);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.72, base - 128);
    ctx.lineTo(x + w * 0.74 + 24, base - 156);
    ctx.lineTo(x + w * 0.74 + 62, base - 128);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + w * 0.25, base + 20, 95, Math.PI, 0);
    ctx.lineWidth = 14;
    ctx.strokeStyle = "#5e5850";
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.08, base);
    ctx.lineTo(x + w * 0.26, base - 115);
    ctx.lineTo(x + w * 0.34, base - 115);
    ctx.lineTo(x + w * 0.52, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + w * 0.80, base - 138, 8, 138);
    ctx.fillRect(x + w * 0.84, base - 138, 8, 138);
    ctx.fillRect(x + w * 0.78, base - 144, 46, 12);
  }
  ctx.restore();
}

export class PixelSceneController {
  constructor(canvas, mode = "life") {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext("2d") : null;
    this.mode = mode;

    this.state = {
      landId: "edo",
      age: 0,
      year: 1800,
      season: "spring",
      body: 50,
      paused: false,
      deciding: false,
      speedMultiplier: 1,
      isEarly: false,
      endingStyle: "humble",
      sceneType: "walk",
      variant: "stroll"
    };

    this.scroll = 0;
    this.time = 0;
    this.rafId = null;
    this.lastTs = 0;
    this.reaction = null;
    this.transition = 0; // 幕引きフェード 1 -> 0

    this.reducedMotion = typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  setState(partial) {
    Object.assign(this.state, partial);
    this.render();
  }

  setEventScene(eventInfo = {}) {
    const cfg = resolveSceneConfig(eventInfo);
    this.state.sceneType = cfg.sceneType;
    this.state.variant = cfg.variant;
    if (!this.reducedMotion) {
      this.transition = 0.65;
    }
    this.render();
  }

  setDecisionScene(decisionInfo = {}, extra = {}) {
    const cfg = resolveDecisionScene(decisionInfo.id);
    Object.assign(this.state, extra, {
      deciding: true,
      sceneType: cfg.sceneType,
      variant: cfg.variant
    });
    this.render();
  }

  setEndingScene({ endingId = "", deathCause = "natural", landId, age, year, season } = {}) {
    const cfg = resolveEndingScene(endingId, deathCause);
    Object.assign(this.state, {
      landId: landId ?? this.state.landId,
      age: age ?? this.state.age,
      year: year ?? this.state.year,
      season: season ?? this.state.season,
      isEarly: deathCause !== "natural",
      endingStyle: cfg.style
    });
    this.render();
  }

  triggerReaction(deltas = {}) {
    let kind = null;
    const w = deltas.wealth || 0;
    const b = deltas.body || 0;
    const o = deltas.bond || 0;
    const m = deltas.mind || 0;
    const bestPos = Math.max(w, b, o, m);
    const worstNeg = Math.min(w, b, o, m);

    if (bestPos > 0 && bestPos >= Math.abs(worstNeg)) {
      if (w === bestPos) kind = "wealth";
      else if (b === bestPos) kind = "body";
      else if (o === bestPos) kind = "bond";
      else kind = "mind";
    } else if (worstNeg < 0) {
      kind = "bad";
    }

    if (kind) {
      this.reaction = { kind, until: nowMs() + 1700 };
    }
    this.render();
  }

  start() {
    this.render();
    if (this.reducedMotion || this.rafId) return;
    this.lastTs = nowMs();
    const loop = (ts) => {
      const dt = Math.min(0.1, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.update(dt, ts);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  update(dt, now) {
    if (this.reaction && now > this.reaction.until) {
      this.reaction = null;
    }
    if (this.transition > 0) {
      this.transition = Math.max(0, this.transition - dt * 2.6);
    }

    if (this.mode === "life" && this.state.paused) {
      return;
    }

    const mult = this.state.speedMultiplier === 4 ? 2.4 : this.state.speedMultiplier === 2 ? 1.6 : 1.0;
    this.time += dt * (this.mode === "life" ? mult : 1.0);

    const moving = this.mode === "start" ||
      (this.mode === "life" && !this.state.deciding && (this.state.sceneType === "walk" || this.state.sceneType === "travel"));
    if (moving) {
      const speedPx = this.mode === "start" ? 12 : 18 * mult * (this.state.body < 35 ? 0.7 : 1.0);
      this.scroll = (this.scroll + speedPx * dt) % 19200;
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    const W = this.canvas.width || BASE_W;
    const H = this.canvas.height || 76;
    ctx.imageSmoothingEnabled = false;

    const season = SEASON_THEME[this.state.season] || SEASON_THEME.spring;
    const groundY = H - 15;

    // 地震時の小さな揺れ（reducedMotion時はなし）
    let shakeX = 0;
    let shakeY = 0;
    if (
      !this.reducedMotion &&
      !this.state.paused &&
      this.mode === "life" &&
      this.state.sceneType === "storm_quake" &&
      (this.state.variant === "quake" || this.state.variant === "tsunami")
    ) {
      shakeX = Math.floor(Math.sin(this.time * 42) * 1.5);
      shakeY = Math.floor(Math.cos(this.time * 36) * 1.2);
    }

    ctx.save();
    if (shakeX || shakeY) ctx.translate(shakeX, shakeY);

    if (this.mode === "ending") {
      this.drawEndingMode(ctx, W, H, groundY, season);
    } else if (this.mode === "origin") {
      this.drawOriginMode(ctx, W, H, groundY, season);
    } else if (this.mode === "start") {
      this.drawStartMode(ctx, W, H, groundY, season);
    } else {
      // life / decision 共通のシチュエーション描画
      this.drawSituationScene(ctx, W, H, groundY, season);
    }

    ctx.restore();

    // 幕引きの短いフェード
    if (this.transition > 0) {
      pxRect(ctx, 0, 0, W, H, `rgba(36,33,30,${(this.transition * 0.42).toFixed(3)})`);
    }

    // 一時停止バッジ
    if (this.mode === "life" && this.state.paused) {
      pxRect(ctx, W - 24, 4, 20, 10, "rgba(36,33,30,0.78)");
      pxRect(ctx, W - 18, 6, 2, 6, PAL.white);
      pxRect(ctx, W - 12, 6, 2, 6, PAL.white);
    }
  }

  // ------------------------------------------------------------
  // 共通空・遠景・町並み
  // ------------------------------------------------------------
  drawSkyBands(ctx, W, skyH, colors, withSun = true, night = false) {
    const band = Math.ceil(skyH / 3);
    pxRect(ctx, 0, 0, W, band, colors[0]);
    pxRect(ctx, 0, band, W, band, colors[1]);
    pxRect(ctx, 0, band * 2, W, skyH - band * 2, colors[2]);
    for (let x = 0; x < W; x += 2) {
      pxRect(ctx, x, band - 1, 1, 1, colors[1]);
      pxRect(ctx, x + 1, band, 1, 1, colors[0]);
      pxRect(ctx, x, band * 2 - 1, 1, 1, colors[2]);
    }
    if (night) {
      pxRect(ctx, W - 34, 7, 8, 8, "#fff2bf");
      pxRect(ctx, W - 33, 6, 6, 10, "#fff2bf");
      for (let i = 0; i < 16; i++) {
        const sx = Math.floor(detRand(i + 101) * (W - 8)) + 4;
        const sy = Math.floor(detRand(i + 202) * (skyH * 0.55)) + 3;
        if (((Math.floor(this.time * 2) + i) % 3) === 0) {
          pxRect(ctx, sx, sy, 1, 1, "#fff8dc");
        }
      }
    } else if (withSun) {
      const sunX = this.state.season === "autumn" ? W - 38 : 26;
      const sunY = this.state.season === "autumn" ? 11 : 8;
      pxRect(ctx, sunX, sunY, 7, 7, "#fff3be");
      pxRect(ctx, sunX + 1, sunY - 1, 5, 9, "#fff3be");
      for (let i = 0; i < 3; i++) {
        const cx = ((i * 64 + Math.floor(this.scroll * 0.15 + this.time * 3)) % (W + 30)) - 20;
        const cy = 6 + (i % 2) * 7;
        pxRect(ctx, cx, cy, 13, 3, "#f7f5ee");
        pxRect(ctx, cx + 3, cy - 2, 7, 2, "#f7f5ee");
      }
    }
  }

  drawLandmarks(ctx, W, groundY, landId, season) {
    const farShift = Math.floor(this.scroll * 0.2);
    if (landId === "kawachi") {
      for (let x = 0; x < W; x++) {
        const wx = x + farShift;
        const h1 = Math.floor(10 + Math.sin(wx * 0.045) * 5 + Math.cos(wx * 0.09) * 3);
        pxRect(ctx, x, groundY - 10 - h1, 1, h1 + 10, season.mtnFar);
        const h2 = Math.floor(5 + Math.sin(wx * 0.07 + 1.2) * 3);
        pxRect(ctx, x, groundY - 6 - h2, 1, h2 + 6, season.mtnMid);
      }
    } else if (landId === "osaka") {
      for (let x = 0; x < W; x++) {
        const wx = x + farShift;
        const h1 = Math.floor(4 + Math.sin(wx * 0.035) * 2);
        pxRect(ctx, x, groundY - 9 - h1, 1, h1 + 9, season.mtnFar);
      }
      const castleX = ((120 - (farShift % 240)) + 240) % 240 - 20;
      const cy = groundY - 11;
      pxRect(ctx, castleX, cy - 7, 20, 7, "#7e8690");
      pxRect(ctx, castleX + 3, cy - 14, 14, 7, PAL.plasterSh);
      pxRect(ctx, castleX + 2, cy - 15, 16, 2, PAL.tile);
      pxRect(ctx, castleX + 5, cy - 20, 10, 5, PAL.plasterSh);
      pxRect(ctx, castleX + 4, cy - 21, 12, 2, PAL.tile);
      pxRect(ctx, castleX + 8, cy - 23, 1, 2, PAL.gold);
      pxRect(ctx, castleX + 11, cy - 23, 1, 2, PAL.gold);
    } else {
      const fujiX = ((88 - (farShift % 260)) + 260) % 260 - 30;
      const base = groundY - 7;
      for (let dy = 0; dy < 20; dy++) {
        const half = Math.floor(5 + dy * 1.1);
        const col = dy < 6 ? PAL.snow : dy < 8 && (dy % 2 === 0) ? PAL.snowSh : "#5f758e";
        pxRect(ctx, fujiX + 26 - half, base - 20 + dy, half * 2, 1, col);
      }
    }
  }

  drawBuildingRow(ctx, W, groundY, landId, season, isWinter) {
    const midY = groundY - 5;
    pxRect(ctx, 0, midY, W, 5, season.grass);
    const STEP = 44;
    const midShift = Math.floor(this.scroll * 0.6);
    const startIdx = Math.floor(midShift / STEP) - 1;
    const endIdx = startIdx + Math.ceil(W / STEP) + 3;
    for (let i = startIdx; i <= endIdx; i++) {
      const bx = i * STEP - midShift;
      const idx = ((i % 3) + 3) % 3;
      if (landId === "kawachi") {
        if (idx === 0) {
          pxRect(ctx, bx + 4, groundY - 17, 26, 12, PAL.plaster);
          pxRect(ctx, bx + 6, groundY - 14, 6, 9, PAL.woodDk);
          pxRect(ctx, bx + 16, groundY - 13, 7, 4, PAL.wood);
          for (let r = 0; r < 8; r++) {
            pxRect(ctx, bx + 1 + r, groundY - 17 - r, 32 - r * 2, 1, isWinter && r < 3 ? PAL.snow : PAL.thatch);
          }
          const sy = (Math.floor(this.time * 4) + i * 3) % 7;
          pxRect(ctx, bx + 17 + (sy % 2), groundY - 26 - sy, 2, 2, PAL.smoke);
        } else if (idx === 1) {
          for (let b = 0; b < 4; b++) {
            pxRect(ctx, bx + 4 + b * 6, groundY - 24 - (b % 2) * 3, 2, 19 + (b % 2) * 3, PAL.leaf);
            pxRect(ctx, bx + 2 + b * 6, groundY - 23 - (b % 2) * 3, 6, 2, PAL.leafLt);
          }
          pxRect(ctx, bx + 28, groundY - 12, 4, 7, PAL.stone);
          pxRect(ctx, bx + 29, groundY - 11, 2, 2, PAL.seal);
        } else {
          pxRect(ctx, bx + 5, groundY - 19, 17, 14, PAL.plaster);
          pxRect(ctx, bx + 4, groundY - 21, 19, 2, PAL.tile);
          pxRect(ctx, bx + 10, groundY - 14, 5, 9, PAL.dark);
          pxRect(ctx, bx + 26, groundY - 14, 2, 9, PAL.woodDk);
          pxRect(ctx, bx + 22, groundY - 20, 10, 6, this.state.season === "spring" ? PAL.sakura : this.state.season === "autumn" ? PAL.autumn : PAL.leafLt);
        }
      } else if (landId === "osaka") {
        if (idx === 0) {
          pxRect(ctx, bx + 2, groundY - 20, 32, 15, PAL.plaster);
          pxRect(ctx, bx, groundY - 23, 36, 3, isWinter ? PAL.snow : PAL.tile);
          pxRect(ctx, bx + 5, groundY - 13, 24, 8, PAL.woodDk);
          const sw = Math.sin(this.time * 3 + i) > 0 ? 1 : 0;
          for (let n = 0; n < 4; n++) pxRect(ctx, bx + 7 + n * 6 + sw, groundY - 15, 4, 4, PAL.indigo);
        } else if (idx === 1) {
          pxRect(ctx, bx, groundY - 5, 38, 5, PAL.water);
          pxRect(ctx, bx + 9, groundY - 9, 22, 3, PAL.wood);
          pxRect(ctx, bx + 13, groundY - 11, 14, 2, PAL.woodLt);
          const boatX = bx + 8 + (Math.floor(this.time * 5 + i * 7) % 16);
          pxRect(ctx, boatX, groundY - 3, 9, 2, PAL.woodDk);
        } else {
          pxRect(ctx, bx + 6, groundY - 22, 22, 17, PAL.plaster);
          pxRect(ctx, bx + 4, groundY - 25, 26, 3, isWinter ? PAL.snow : PAL.tile);
          pxRect(ctx, bx + 13, groundY - 15, 6, 10, PAL.dark);
        }
      } else {
        if (idx === 0) {
          pxRect(ctx, bx + 2, groundY - 19, 32, 14, "#d8cfb8");
          pxRect(ctx, bx, groundY - 22, 36, 3, isWinter ? PAL.snow : PAL.tile);
          pxRect(ctx, bx + 4, groundY - 13, 12, 8, PAL.woodDk);
          const sw = Math.sin(this.time * 3 + i) > 0.3 ? 1 : 0;
          drawSprite(ctx, SPR_LANTERN, { K: PAL.sumi, R: PAL.seal, L: PAL.goldLt }, bx + 15 + sw, groundY - 19);
        } else if (idx === 1) {
          pxRect(ctx, bx + 10, groundY - 31, 2, 26, PAL.woodDk);
          pxRect(ctx, bx + 18, groundY - 31, 2, 26, PAL.woodDk);
          pxRect(ctx, bx + 8, groundY - 33, 14, 2, PAL.tile);
          pxRect(ctx, bx + 14, groundY - 31, 2, 3, PAL.gold);
          pxRect(ctx, bx + 25, groundY - 11, 7, 6, PAL.wood);
        } else {
          pxRect(ctx, bx + 3, groundY - 21, 28, 16, PAL.dark);
          pxRect(ctx, bx + 1, groundY - 24, 32, 3, isWinter ? PAL.snow : PAL.tileLt);
          pxRect(ctx, bx + 7, groundY - 13, 16, 8, PAL.woodLt);
          pxRect(ctx, bx + 25, groundY - 18, 4, 8, PAL.plaster);
        }
      }
    }
  }

  drawGround(ctx, W, H, groundY, season, landId) {
    pxRect(ctx, 0, groundY, W, H - groundY, season.road);
    pxRect(ctx, 0, groundY, W, 1, season.roadDk);
    const fgShift = Math.floor(this.scroll);
    for (let x = 0; x < W; x += 12) {
      const px = ((x - (fgShift % 12)) + 12) % W;
      pxRect(ctx, px, groundY + 4, landId === "kawachi" ? 2 : 5, 1, season.roadDk);
    }
  }

  drawHeroAndBubble(ctx, x, groundY, poseOverride = null, flip = false) {
    const { landId, age, body, deciding } = this.state;
    const moving = !deciding && !poseOverride && (this.state.sceneType === "walk" || this.state.sceneType === "travel");
    const frame = moving ? Math.floor(this.time * (body < 35 ? 3.5 : 6)) % 2 : 0;
    const pal = getHeroPalette(landId, age);
    const info = getHeroSpriteInfo(age, frame, groundY);
    const sy = poseOverride === "sit" ? info.y + 2 : info.y;
    drawSprite(ctx, info.spr, pal, x, sy, flip);

    if (landId === "kawachi" && age >= 15 && age < 60 && this.state.sceneType !== "bath" && this.state.sceneType !== "sick") {
      pxRect(ctx, x + 1, sy - 1, 8, 1, PAL.thatch);
      pxRect(ctx, x + 3, sy - 2, 4, 1, PAL.thatchDk);
    }
    if (body < 35 && Math.floor(this.time * 3) % 2 === 0) {
      pxRect(ctx, x - 3, sy + 1, 1, 2, PAL.sweat);
    }

    if (deciding) {
      const bob = Math.floor(Math.sin(this.time * 6) * 1.4);
      const bx = x + 1;
      const by = sy - 12 + bob;
      pxRect(ctx, bx, by, 7, 8, PAL.white);
      pxRect(ctx, bx + 1, by - 1, 5, 1, PAL.sumi);
      pxRect(ctx, bx + 1, by + 8, 5, 1, PAL.sumi);
      pxRect(ctx, bx - 1, by, 1, 8, PAL.sumi);
      pxRect(ctx, bx + 7, by, 1, 8, PAL.sumi);
      pxRect(ctx, bx + 3, by + 1, 1, 4, PAL.seal);
      pxRect(ctx, bx + 3, by + 6, 1, 1, PAL.seal);
    } else if (this.reaction && this.mode === "life") {
      const bx = x + 1;
      const by = sy - 12;
      pxRect(ctx, bx - 1, by - 1, 11, 10, PAL.sumi);
      pxRect(ctx, bx, by, 9, 8, PAL.white);
      const iconMap = {
        wealth: [ICON_COIN, { G: PAL.gold, L: PAL.goldLt, K: PAL.wood }],
        body: [ICON_HEART, { R: PAL.seal, W: PAL.white }],
        bond: [ICON_BOND, { B: PAL.leaf, W: PAL.leafLt }],
        mind: [ICON_MIND, { Y: PAL.indigoLt }],
        bad: [ICON_SWEAT, { B: PAL.indigoLt, W: PAL.sweat }]
      };
      const entry = iconMap[this.reaction.kind];
      if (entry) drawSprite(ctx, entry[0], entry[1], bx, by);
    }
  }

  // 屋内（畳・障子・柱）のベース背景
  drawTatamiRoom(ctx, W, H, groundY, { dim = false, windowNight = false, shop = false } = {}) {
    const wall = dim ? "#5b5349" : "#d9ceb4";
    const shoji = windowNight ? "#2f3d56" : dim ? "#8c8476" : "#f4efe2";
    pxRect(ctx, 0, 0, W, groundY, wall);
    // 天井梁
    pxRect(ctx, 0, 0, W, 6, PAL.woodDk);
    // 障子窓または店の入口
    const wx = shop ? 18 : 22;
    const ww = shop ? 66 : 54;
    pxRect(ctx, wx, 10, ww, groundY - 14, shoji);
    pxRect(ctx, wx - 1, 9, ww + 2, 1, PAL.woodDk);
    if (windowNight) {
      pxRect(ctx, wx + 10, 15, 6, 6, "#fff2bf");
    }
    if (!shop) {
      for (let gx = wx + 13; gx < wx + ww; gx += 13) pxRect(ctx, gx, 10, 1, groundY - 14, PAL.woodLt);
      for (let gy = 18; gy < groundY - 6; gy += 9) pxRect(ctx, wx, gy, ww, 1, PAL.woodLt);
    } else {
      // 揺れる暖簾
      const sw = Math.sin(this.time * 2.5) > 0 ? 1 : 0;
      for (let n = 0; n < 5; n++) {
        pxRect(ctx, wx + 4 + n * 12 + sw, 10, 9, 13, PAL.indigo);
        pxRect(ctx, wx + 7 + n * 12 + sw, 14, 3, 3, PAL.white);
      }
    }
    // 柱
    pxRect(ctx, 8, 6, 4, groundY - 6, PAL.wood);
    pxRect(ctx, W - 12, 6, 4, groundY - 6, PAL.wood);
    // 畳
    pxRect(ctx, 0, groundY, W, H - groundY, dim ? "#737558" : PAL.tatami);
    pxRect(ctx, 0, groundY, W, 1, PAL.tatamiDk);
    for (let tx = 0; tx < W; tx += 36) {
      pxRect(ctx, tx, groundY + 1, 1, H - groundY - 1, PAL.tatamiDk);
    }
  }

  // ------------------------------------------------------------
  // 18種のシチュエーション別シーン描画
  // ------------------------------------------------------------
  drawSituationScene(ctx, W, H, groundY, season) {
    const t = this.state.sceneType || "walk";
    const v = this.state.variant || "";
    const landId = this.state.landId || "edo";
    const isWinter = this.state.season === "winter";
    const skyH = H - 15;

    switch (t) {
      case "study": {
        const night = v === "night";
        this.drawTatamiRoom(ctx, W, H, groundY, { dim: night, windowNight: night });
        // 文机と本・行灯
        pxRect(ctx, 74, groundY - 7, 28, 3, PAL.wood);
        pxRect(ctx, 76, groundY - 4, 2, 4, PAL.woodDk);
        pxRect(ctx, 98, groundY - 4, 2, 4, PAL.woodDk);
        pxRect(ctx, 80, groundY - 9, 12, 2, PAL.white);
        // 動く筆または算盤の珠
        const bob = Math.floor(this.time * 6) % 3;
        if (v === "abacus") {
          pxRect(ctx, 81, groundY - 10, 10, 2, PAL.woodDk);
          pxRect(ctx, 82 + bob * 2, groundY - 10, 2, 1, PAL.goldLt);
        } else {
          pxRect(ctx, 83 + bob, groundY - 13, 1, 4, PAL.sumi);
        }
        // 揺れる行灯
        pxRect(ctx, 114, groundY - 14, 8, 14, PAL.woodDk);
        pxRect(ctx, 115, groundY - 13, 6, 8, night ? PAL.goldLt : "#f5e3a4");
        if (Math.floor(this.time * 5) % 2 === 0) pxRect(ctx, 117, groundY - 10, 2, 3, PAL.flame);
        // 師匠または仲間（素読/句会）
        if (v === "reading" || v === "haiku" || v === "brush") {
          drawSprite(ctx, SPR_NPC_0, { H: "#cfc9be", S: PAL.skin, P: PAL.dark, C: PAL.indigo, D: PAL.dark, B: PAL.gold }, 132, groundY - 5, true);
        }
        this.drawHeroAndBubble(ctx, 56, groundY, "sit");
        break;
      }

      case "shop": {
        this.drawTatamiRoom(ctx, W, H, groundY, { dim: v === "night" || v === "pawn", shop: true });
        // 帳場格子・銭箱・米俵
        pxRect(ctx, 98, groundY - 12, 24, 12, PAL.wood);
        pxRect(ctx, 96, groundY - 13, 28, 2, PAL.woodLt);
        pxRect(ctx, 104, groundY - 16, 10, 3, PAL.white); // 帳面
        // 算盤の動き
        const ab = Math.floor(this.time * 5) % 4;
        pxRect(ctx, 100 + ab, groundY - 14, 3, 1, PAL.goldLt);
        // 積み上げた商品・米俵
        pxRect(ctx, 146, groundY - 8, 14, 8, PAL.thatch);
        pxRect(ctx, 148, groundY - 14, 10, 6, PAL.thatchDk);
        if (v === "coin" || v === "rice_market" || v === "busy") {
          // キラキラ舞う小判
          const cy = groundY - 22 - (Math.floor(this.time * 8) % 8);
          pxRect(ctx, 108, cy, 4, 3, PAL.goldLt);
          pxRect(ctx, 118, cy + 3, 4, 3, PAL.gold);
        }
        // 出入りする客
        if (v === "customer" || v === "market" || v === "rice_market" || v === "busy") {
          const cx = 24 + (Math.floor(this.time * 12) % 24);
          drawSprite(ctx, Math.floor(this.time * 4) % 2 === 0 ? SPR_NPC_0 : SPR_NPC_1, {
            H: PAL.sumi, S: PAL.skin, P: PAL.dark, C: PAL.seal, D: PAL.sealDk, B: PAL.gold
          }, cx, groundY - 5, false);
        }
        this.drawHeroAndBubble(ctx, 84, groundY, "sit", true);
        break;
      }

      case "work": {
        this.drawSkyBands(ctx, W, skyH, season.sky);
        this.drawLandmarks(ctx, W, groundY, landId, season);
        this.drawBuildingRow(ctx, W, groundY, landId, season, isWinter);
        this.drawGround(ctx, W, H, groundY, season, landId);

        if (v === "cotton" || v === "rapeseed") {
          const dotCol = v === "cotton" ? PAL.white : PAL.goldLt;
          for (let x = 14; x < W - 14; x += 9) {
            pxRect(ctx, x, groundY - 4, 3, 3, PAL.leaf);
            pxRect(ctx, x, groundY - 6, 3, 2, dotCol);
          }
        } else if (v === "scaffold" || v === "roof") {
          // 普請の足場・屋根木組み
          pxRect(ctx, 96, groundY - 34, 2, 34, PAL.wood);
          pxRect(ctx, 132, groundY - 34, 2, 34, PAL.wood);
          pxRect(ctx, 92, groundY - 22, 44, 2, PAL.woodLt);
          pxRect(ctx, 92, groundY - 12, 44, 2, PAL.woodLt);
        } else if (v === "cargo" || v === "bridge" || v === "bank") {
          // 橋・荷・堤防の石籠
          pxRect(ctx, 96, groundY - 10, 32, 10, PAL.wood);
          pxRect(ctx, 100, groundY - 16, 12, 6, PAL.thatch);
          pxRect(ctx, 114, groundY - 15, 10, 5, PAL.stone);
        } else {
          // 仕事場・作業台・薪の山
          pxRect(ctx, 92, groundY - 8, 22, 8, PAL.wood);
          pxRect(ctx, 122, groundY - 10, 12, 10, PAL.woodLt);
        }
        // 上下する道具（鍬・槌・斧）のアニメ
        const swing = Math.floor(this.time * 5) % 2;
        pxRect(ctx, 64, groundY - 10 + swing * 4, 2, 10, PAL.woodDk);
        pxRect(ctx, 62, groundY - 11 + swing * 4, 6, 2, PAL.tileLt);
        this.drawHeroAndBubble(ctx, 50, groundY);
        break;
      }

      case "sick": {
        this.drawTatamiRoom(ctx, W, H, groundY, { dim: true, windowNight: true });
        // 布団（掛け布団と枕）
        pxRect(ctx, 64, groundY - 6, 36, 7, "#657d8c");
        pxRect(ctx, 64, groundY - 7, 10, 4, PAL.white);
        pxRect(ctx, 62, groundY - 6, 5, 4, PAL.skin); // 寝ている顔
        pxRect(ctx, 61, groundY - 7, 4, 2, this.state.age >= 60 ? "#dbd6cc" : PAL.sumi);
        // 煎じ薬の土瓶と湯気
        pxRect(ctx, 112, groundY - 7, 9, 7, PAL.dark);
        const st = Math.floor(this.time * 5) % 6;
        pxRect(ctx, 115 + (st % 2), groundY - 10 - st, 2, 2, PAL.smoke);
        pxRect(ctx, 117 - (st % 2), groundY - 14 - st, 2, 2, PAL.smoke);
        // 流行り病時は赤い魔除け札
        if (v === "epidemic") {
          pxRect(ctx, 10, 16, 5, 10, PAL.seal);
          pxRect(ctx, 12, 18, 1, 6, PAL.white);
        }
        // 看病する家族
        drawSprite(ctx, SPR_NPC_0, { H: PAL.sumi, S: PAL.skin, P: PAL.dark, C: PAL.thatch, D: PAL.woodDk, B: PAL.seal }, 46, groundY - 4, false);
        break;
      }

      case "bath": {
        pxRect(ctx, 0, 0, W, groundY, "#4c433b");
        // 木板壁と丸窓
        for (let x = 0; x < W; x += 14) pxRect(ctx, x, 0, 1, groundY, "#38312b");
        pxRect(ctx, 134, 12, 20, 16, "#7aa6bf");
        // 湯船
        pxRect(ctx, 0, groundY, W, H - groundY, "#8d7c6b");
        pxRect(ctx, 42, groundY - 12, 76, 16, PAL.wood);
        pxRect(ctx, 45, groundY - 10, 70, 4, PAL.waterLt);
        // 浸かる主人公の頭と肩
        pxRect(ctx, 72, groundY - 16, 8, 6, PAL.skin);
        pxRect(ctx, 72, groundY - 18, 8, 3, this.state.age >= 60 ? "#dbd6cc" : PAL.sumi);
        pxRect(ctx, 73, groundY - 19, 6, 2, PAL.white); // 頭の手拭い
        // 立ち昇る湯気
        for (let i = 0; i < 6; i++) {
          const sx = 52 + i * 11 + Math.floor(Math.sin(this.time * 2 + i) * 2);
          const sy = groundY - 14 - ((Math.floor(this.time * 7) + i * 5) % 24);
          pxRect(ctx, sx, sy, 3, 2, "rgba(251,249,243,0.65)");
        }
        break;
      }

      case "fireworks": {
        this.drawSkyBands(ctx, W, skyH, ["#13182b", "#1c2642", "#2c3d5e"], false, true);
        // 大川（川面）
        pxRect(ctx, 0, groundY - 8, W, 8, "#22344d");
        pxRect(ctx, 0, groundY, W, H - groundY, "#3d3732");
        // 打ち上がる複数色の花火
        const bursts = [
          { x: 54, y: 20, col: "#ff7256", phase: 0 },
          { x: 112, y: 15, col: "#ffd24d", phase: 1.8 },
          { x: 152, y: 24, col: "#7de2ff", phase: 3.3 }
        ];
        for (const b of bursts) {
          const ageP = (this.time * 0.9 + b.phase) % 2.4;
          if (ageP < 1.5) {
            const rad = 2 + Math.floor(ageP * 11);
            for (let a = 0; a < 12; a++) {
              const ang = (a / 12) * Math.PI * 2;
              const px = b.x + Math.cos(ang) * rad;
              const py = b.y + Math.sin(ang) * rad;
              pxRect(ctx, px, py, 2, 2, a % 2 === 0 ? b.col : PAL.white);
              // 川面反射
              if (py < groundY - 10) {
                pxRect(ctx, px, groundY - 4 + (a % 3), 2, 1, b.col);
              }
            }
          }
        }
        // 橋の上で見上げる主人公と町人
        this.drawHeroAndBubble(ctx, 74, groundY, "sit");
        drawSprite(ctx, SPR_NPC_0, { H: PAL.sumi, S: PAL.skin, P: PAL.dark, C: PAL.indigo, D: PAL.dark, B: PAL.gold }, 96, groundY - 4, true);
        break;
      }

      case "festival": {
        this.drawSkyBands(ctx, W, skyH, season.sky);
        this.drawLandmarks(ctx, W, groundY, landId, season);
        this.drawGround(ctx, W, H, groundY, season, landId);
        // 紅白幕と提灯
        for (let x = 0; x < W; x += 8) {
          pxRect(ctx, x, 10, 4, 8, PAL.white);
          pxRect(ctx, x + 4, 10, 4, 8, PAL.seal);
        }
        for (let lx = 18; lx < W - 14; lx += 32) {
          const sw = Math.sin(this.time * 4 + lx) > 0 ? 1 : 0;
          drawSprite(ctx, SPR_LANTERN, { K: PAL.sumi, R: PAL.seal, L: PAL.goldLt }, lx + sw, 18);
        }
        if (v === "sumo") {
          // 土俵と力士
          pxRect(ctx, 84, groundY - 4, 48, 5, PAL.thatch);
          drawSprite(ctx, SPR_ADULT_0, { H: PAL.sumi, S: PAL.skin, P: PAL.dark, C: PAL.skin, D: PAL.indigo, B: PAL.indigo }, 96, groundY - 10, false);
          drawSprite(ctx, SPR_ADULT_1, { H: PAL.sumi, S: PAL.skin, P: PAL.dark, C: PAL.skin, D: PAL.seal, B: PAL.seal }, 112, groundY - 10, true);
        } else if (v === "theatre") {
          // 定式幕の芝居舞台
          pxRect(ctx, 86, groundY - 26, 56, 26, PAL.dark);
          for (let x = 88; x < 140; x += 6) {
            pxRect(ctx, x, groundY - 24, 2, 20, PAL.leaf);
            pxRect(ctx, x + 2, groundY - 24, 2, 20, PAL.autumn);
            pxRect(ctx, x + 4, groundY - 24, 2, 20, PAL.sumi);
          }
        } else {
          // 揺れる神輿・山車
          const bob = Math.floor(Math.sin(this.time * 8) * 1.5);
          const mx = 104 + Math.floor(Math.sin(this.time * 2) * 8);
          pxRect(ctx, mx, groundY - 16 + bob, 24, 10, PAL.woodDk);
          pxRect(ctx, mx + 2, groundY - 20 + bob, 20, 4, PAL.gold);
          pxRect(ctx, mx + 10, groundY - 24 + bob, 4, 4, PAL.goldLt); // 鳳凰
          pxRect(ctx, mx - 6, groundY - 9 + bob, 36, 2, PAL.woodLt);
        }
        if (v === "ofuda") {
          for (let i = 0; i < 8; i++) {
            const ox = (Math.floor(detRand(i + 71) * W + this.time * 12) % W);
            const oy = (Math.floor(detRand(i + 72) * H + this.time * 16) % H);
            pxRect(ctx, ox, oy, 2, 3, PAL.white);
          }
        }
        this.drawHeroAndBubble(ctx, 48, groundY);
        break;
      }

      case "hanami": {
        this.drawSkyBands(ctx, W, skyH, SEASON_THEME.spring.sky);
        this.drawLandmarks(ctx, W, groundY, landId, SEASON_THEME.spring);
        this.drawGround(ctx, W, H, groundY, SEASON_THEME.spring, landId);
        // 満開の桜の大木
        for (const tx of [36, 132]) {
          pxRect(ctx, tx, groundY - 24, 5, 24, PAL.woodDk);
          pxRect(ctx, tx - 16, groundY - 38, 38, 16, PAL.sakura);
          pxRect(ctx, tx - 10, groundY - 44, 26, 8, PAL.sakuraLt);
        }
        // 赤い毛氈と重箱
        pxRect(ctx, 72, groundY - 2, 42, 4, PAL.seal);
        pxRect(ctx, 88, groundY - 6, 8, 5, PAL.dark);
        pxRect(ctx, 89, groundY - 4, 6, 1, PAL.goldLt);
        this.drawHeroAndBubble(ctx, 76, groundY, "sit");
        drawSprite(ctx, SPR_NPC_0, { H: PAL.sumi, S: PAL.skin, P: PAL.dark, C: PAL.indigo, D: PAL.dark, B: PAL.gold }, 100, groundY - 5, true);
        // 舞う花びら
        for (let i = 0; i < 14; i++) {
          const px = (Math.floor(detRand(i + 11) * W + this.time * 11) % W);
          const py = (Math.floor(detRand(i + 21) * H + this.time * 12) % H);
          pxRect(ctx, px, py, 2, 1, i % 2 === 0 ? PAL.sakura : PAL.sakuraLt);
        }
        break;
      }

      case "home_warm": {
        this.drawTatamiRoom(ctx, W, H, groundY, { dim: false, windowNight: false });
        if (v === "baby") {
          // おくるみの赤子とあやす家族
          pxRect(ctx, 86, groundY - 3, 12, 5, PAL.plaster);
          pxRect(ctx, 88, groundY - 2, 8, 3, PAL.sakura);
          pxRect(ctx, 88, groundY - 5, 4, 3, PAL.skin);
          const bounce = Math.floor(this.time * 4) % 2;
          pxRect(ctx, 86, groundY - 10 - bounce, 2, 2, PAL.goldLt);
        } else if (v === "mochi") {
          // 臼と杵
          pxRect(ctx, 84, groundY - 10, 14, 10, PAL.wood);
          pxRect(ctx, 86, groundY - 11, 10, 2, PAL.white);
          const hit = Math.floor(this.time * 5) % 2;
          pxRect(ctx, 89, groundY - 19 + hit * 6, 3, 8, PAL.woodLt);
        } else if (v === "soup") {
          // 炊き出しの大鍋と湯気
          pxRect(ctx, 84, groundY - 10, 18, 10, PAL.sumi);
          pxRect(ctx, 86, groundY - 11, 14, 2, PAL.plaster);
          const st = Math.floor(this.time * 6) % 8;
          pxRect(ctx, 90, groundY - 14 - st, 3, 2, PAL.smoke);
          pxRect(ctx, 96, groundY - 17 - st, 3, 2, PAL.smoke);
        } else {
          // お膳と急須・湯呑み
          pxRect(ctx, 82, groundY - 6, 22, 3, PAL.woodDk);
          pxRect(ctx, 85, groundY - 9, 5, 3, PAL.seal);
          pxRect(ctx, 94, groundY - 9, 4, 3, PAL.white);
        }
        this.drawHeroAndBubble(ctx, 64, groundY, "sit");
        drawSprite(ctx, SPR_NPC_0, { H: PAL.sumi, S: PAL.skin, P: PAL.dark, C: PAL.leaf, D: PAL.leafDk, B: PAL.gold }, 112, groundY - 5, true);
        break;
      }

      case "river": {
        const isNight = v === "firefly" || v === "tenjin";
        this.drawSkyBands(ctx, W, skyH - 6, isNight ? ["#162038", "#233252", "#344a6e"] : season.sky, !isNight, isNight);
        // 川面と波光
        pxRect(ctx, 0, groundY - 10, W, 25, isNight ? "#223c54" : season.water);
        for (let x = 0; x < W; x += 14) {
          const wx = (x + Math.floor(this.time * 10)) % W;
          pxRect(ctx, wx, groundY - 4 + (x % 3), 5, 1, isNight ? PAL.goldLt : PAL.waterLt);
        }
        // 岸または橋
        pxRect(ctx, 0, groundY - 4, 58, 19, season.grass);
        pxRect(ctx, 0, groundY, 64, H - groundY, season.road);
        if (v === "bridge" || v === "tenjin") {
          pxRect(ctx, 56, groundY - 8, 92, 3, PAL.wood);
          pxRect(ctx, 62, groundY - 12, 80, 2, PAL.woodLt);
        }
        if (v === "tenjin") {
          const bx = 78 + Math.floor(Math.sin(this.time) * 16);
          pxRect(ctx, bx, groundY - 2, 26, 4, PAL.woodDk);
          pxRect(ctx, bx + 4, groundY - 6, 3, 4, PAL.flame);
          pxRect(ctx, bx + 18, groundY - 6, 3, 4, PAL.flameHi);
        }
        if (v === "firefly") {
          for (let i = 0; i < 12; i++) {
            const fx = 55 + Math.floor(detRand(i + 81) * 120 + Math.sin(this.time * 2 + i) * 6);
            const fy = groundY - 18 + Math.floor(Math.cos(this.time * 2.5 + i) * 7);
            if ((Math.floor(this.time * 4) + i) % 3 !== 0) pxRect(ctx, fx, fy, 2, 2, "#dfff70");
          }
        }
        this.drawHeroAndBubble(ctx, 36, groundY);
        break;
      }

      case "play": {
        this.drawSkyBands(ctx, W, skyH, season.sky);
        this.drawLandmarks(ctx, W, groundY, landId, season);
        this.drawBuildingRow(ctx, W, groundY, landId, season, isWinter);
        this.drawGround(ctx, W, H, groundY, season, landId);
        // 揚がる奴凧
        const kx = 112 + Math.floor(Math.sin(this.time * 2.5) * 8);
        const ky = 14 + Math.floor(Math.cos(this.time * 3) * 4);
        pxRect(ctx, kx, ky, 10, 8, PAL.white);
        pxRect(ctx, kx + 2, ky + 2, 6, 4, PAL.seal);
        pxRect(ctx, kx - 2, ky + 2, 2, 4, PAL.indigo);
        pxRect(ctx, kx + 10, ky + 2, 2, 4, PAL.indigo);
        // 糸と回る独楽
        for (let s = 0; s < 16; s++) {
          pxRect(ctx, 64 + Math.floor((kx - 64) * s / 16), groundY - 8 - Math.floor((groundY - 8 - ky - 8) * s / 16), 1, 1, PAL.smoke);
        }
        const spin = Math.floor(this.time * 12) % 2;
        pxRect(ctx, 82 + spin, groundY - 3, 5, 2, PAL.gold);
        pxRect(ctx, 84, groundY - 1, 1, 1, PAL.sumi);
        this.drawHeroAndBubble(ctx, 52, groundY);
        break;
      }

      case "shrine": {
        const isNight = v === "bon" || v === "butsudan" || v === "funeral";
        this.drawSkyBands(ctx, W, skyH, isNight ? ["#1f263b", "#313b54", "#49536e"] : season.sky, !isNight, isNight);
        this.drawGround(ctx, W, H, groundY, season, landId);
        if (v === "torii" || v === "temple" || v === "branch") {
          // 朱色の鳥居と石灯籠
          pxRect(ctx, 92, groundY - 34, 4, 34, PAL.seal);
          pxRect(ctx, 122, groundY - 34, 4, 34, PAL.seal);
          pxRect(ctx, 84, groundY - 36, 50, 4, PAL.sealDk);
          pxRect(ctx, 86, groundY - 38, 46, 2, PAL.sumi);
          pxRect(ctx, 88, groundY - 28, 42, 3, PAL.seal);
          // 揺れる鈴緒
          const sw = Math.floor(Math.sin(this.time * 4) * 1.5);
          pxRect(ctx, 108 + sw, groundY - 33, 2, 12, PAL.white);
          pxRect(ctx, 107 + sw, groundY - 21, 4, 3, PAL.gold);
        } else {
          // 盆の迎え火・ろうそく・細い煙
          pxRect(ctx, 96, groundY - 5, 14, 5, PAL.stoneDk);
          const f = Math.floor(this.time * 7) % 2;
          pxRect(ctx, 100, groundY - 9 - f, 6, 4 + f, PAL.flame);
          pxRect(ctx, 102, groundY - 8, 2, 3, PAL.flameHi);
          const sy = Math.floor(this.time * 5) % 10;
          pxRect(ctx, 102 + (sy % 2), groundY - 14 - sy, 2, 2, PAL.smoke);
        }
        this.drawHeroAndBubble(ctx, 64, groundY);
        break;
      }

      case "travel": {
        const rain = v === "rain";
        const maple = v === "maple";
        const sky = rain ? ["#5c6773", "#7a8591", "#9ea7b0"] : maple ? SEASON_THEME.autumn.sky : season.sky;
        this.drawSkyBands(ctx, W, skyH, sky, !rain, v === "inn");
        // 遠くの山と街道の松並木
        for (let x = 0; x < W; x++) {
          const h = Math.floor(9 + Math.sin((x + this.scroll * 0.25) * 0.04) * 5);
          pxRect(ctx, x, groundY - 8 - h, 1, h + 8, maple ? "#8c4a2e" : season.mtnMid);
        }
        const shift = Math.floor(this.scroll * 0.65);
        for (let i = -1; i < 6; i++) {
          const tx = i * 44 - (shift % 44);
          pxRect(ctx, tx + 10, groundY - 26, 3, 26, PAL.woodDk);
          pxRect(ctx, tx + 3, groundY - 32, 16, 8, maple ? PAL.autumn : PAL.leafDk);
          pxRect(ctx, tx + 6, groundY - 36, 10, 5, maple ? PAL.autumnLt : PAL.leaf);
        }
        if (v === "inn") {
          pxRect(ctx, 118, groundY - 22, 36, 22, PAL.plaster);
          pxRect(ctx, 115, groundY - 25, 42, 3, PAL.tile);
          drawSprite(ctx, SPR_LANTERN, { K: PAL.sumi, R: PAL.seal, L: PAL.goldLt }, 122, groundY - 18);
        }
        this.drawGround(ctx, W, H, groundY, season, "kawachi");
        this.drawHeroAndBubble(ctx, 48, groundY);
        if (rain) {
          for (let i = 0; i < 22; i++) {
            const rx = Math.floor(detRand(i + 1) * W);
            const ry = Math.floor(detRand(i + 2) * H + this.time * 85) % H;
            pxRect(ctx, rx, ry, 1, 3, "#a8c4d8");
          }
        }
        break;
      }

      case "night_quiet": {
        const day = v === "sunny" || v === "morningglory" || v === "swallow" || v === "windbell" || v === "dawn";
        this.drawSkyBands(ctx, W, skyH, day ? season.sky : ["#182036", "#273352", "#3e4d70"], day, !day);
        // 縁側と軒先
        pxRect(ctx, 0, groundY, W, H - groundY, day ? season.grass : "#383e36");
        pxRect(ctx, 20, groundY - 6, 92, 6, PAL.wood);
        pxRect(ctx, 20, 6, 92, 4, PAL.woodDk);
        pxRect(ctx, 26, 10, 4, groundY - 16, PAL.wood);
        pxRect(ctx, 104, 10, 4, groundY - 16, PAL.wood);
        if (v === "moon") {
          // 十五夜の団子とススキ
          pxRect(ctx, 90, groundY - 10, 8, 4, PAL.white);
          pxRect(ctx, 92, groundY - 12, 4, 2, PAL.white);
          pxRect(ctx, 116, groundY - 18, 1, 18, PAL.thatch);
          pxRect(ctx, 114, groundY - 22, 4, 4, PAL.goldLt);
        } else if (v === "windbell") {
          const sw = Math.sin(this.time * 4) > 0 ? 1 : 0;
          pxRect(ctx, 64, 10, 4, 5, "#8ec8e8");
          pxRect(ctx, 65 + sw, 15, 2, 7, PAL.seal);
        } else if (v === "morningglory") {
          pxRect(ctx, 114, groundY - 7, 8, 7, PAL.woodDk);
          pxRect(ctx, 116, groundY - 16, 4, 9, PAL.leaf);
          pxRect(ctx, 114, groundY - 16, 3, 3, "#6d89d6");
          pxRect(ctx, 119, groundY - 14, 3, 3, "#c46894");
        } else if (v === "swallow") {
          pxRect(ctx, 42, 10, 8, 4, PAL.thatch);
          const bx = 54 + Math.floor(Math.sin(this.time * 4) * 14);
          pxRect(ctx, bx, 18, 4, 2, PAL.sumi);
        } else if (v === "watch") {
          // 夜回り提灯
          drawSprite(ctx, SPR_LANTERN, { K: PAL.sumi, R: PAL.white, L: PAL.goldLt }, 72, groundY - 16);
        }
        this.drawHeroAndBubble(ctx, 56, groundY, "sit");
        break;
      }

      case "fire": {
        this.drawSkyBands(ctx, W, skyH, ["#361513", "#6b291d", "#ad4b27"], false, false);
        this.drawBuildingRow(ctx, W, groundY, landId, season, false);
        this.drawGround(ctx, W, H, groundY, season, landId);
        // 燃え上がる炎の柱
        for (let fx = 104; fx < 152; fx += 6) {
          const fh = 12 + ((Math.floor(this.time * 12) + fx) % 14);
          pxRect(ctx, fx, groundY - fh, 5, fh, PAL.seal);
          pxRect(ctx, fx + 1, groundY - fh + 4, 3, fh - 4, PAL.flame);
          pxRect(ctx, fx + 2, groundY - Math.floor(fh * 0.5), 2, Math.floor(fh * 0.4), PAL.flameHi);
        }
        // 舞い上がる火の粉
        for (let i = 0; i < 16; i++) {
          const ex = (Math.floor(detRand(i + 30) * W + this.time * 16) % W);
          const ey = H - ((Math.floor(detRand(i + 40) * H + this.time * 32) % H));
          pxRect(ctx, ex, ey, 1, 1, i % 2 === 0 ? PAL.flameHi : PAL.flame);
        }
        this.drawHeroAndBubble(ctx, 46, groundY);
        break;
      }

      case "storm_quake": {
        const snow = v === "snow";
        const flood = v === "flood" || v === "tsunami";
        this.drawSkyBands(ctx, W, skyH, snow ? SEASON_THEME.winter.sky : ["#47525e", "#636f7d", "#88939e"], false, false);
        this.drawLandmarks(ctx, W, groundY, landId, season);
        this.drawBuildingRow(ctx, W, groundY, landId, season, snow);
        this.drawGround(ctx, W, H, groundY, season, landId);
        if (flood) {
          const wave = Math.floor(Math.sin(this.time * 6) * 2);
          pxRect(ctx, 0, groundY - 5 + wave, W, 12, PAL.water);
          pxRect(ctx, 0, groundY - 5 + wave, W, 1, PAL.waterLt);
        }
        this.drawHeroAndBubble(ctx, 48, groundY);
        if (snow) {
          for (let i = 0; i < 20; i++) {
            const sx = (Math.floor(detRand(i + 51) * W + Math.sin(this.time + i) * 4 + W) % W);
            const sy = Math.floor(detRand(i + 61) * H + this.time * 16) % H;
            pxRect(ctx, sx, sy, 1, 1, PAL.snow);
          }
        } else {
          for (let i = 0; i < 26; i++) {
            const rx = Math.floor(detRand(i + 1) * W);
            const ry = Math.floor(detRand(i + 2) * H + this.time * 95) % H;
            pxRect(ctx, rx, ry, 1, 3, "#a8c4d8");
          }
        }
        break;
      }

      case "history_wave": {
        const meiji = v === "meiji";
        const famine = v === "famine";
        const sky = meiji ? ["#6785ab", "#b88c6c", "#f7cc86"] :
          famine ? ["#5a6066", "#787e85", "#99a0a6"] : season.sky;
        this.drawSkyBands(ctx, W, skyH, sky, !famine, false);
        this.drawLandmarks(ctx, W, groundY, landId, season);
        if (v === "ship") {
          pxRect(ctx, 98, groundY - 7, 94, 7, PAL.water);
          const sx = 122;
          const sy = groundY - 12;
          pxRect(ctx, sx, sy, 34, 6, "#232328");
          pxRect(ctx, sx + 4, sy - 3, 24, 3, "#36363d");
          pxRect(ctx, sx + 11, sy - 12, 2, 12, "#232328");
          pxRect(ctx, sx + 21, sy - 14, 2, 14, "#232328");
          const sm = Math.floor(this.time * 4) % 5;
          pxRect(ctx, sx + 13 - sm, sy - 13, 5, 2, "#8c8f94");
        } else if (meiji) {
          // 昇る朝日と汽車/洋風ランプシルエット
          pxRect(ctx, W - 44, groundY - 14, 16, 14, "#ffcf70");
          this.drawBuildingRow(ctx, W, groundY, landId, season, false);
        } else {
          this.drawBuildingRow(ctx, W, groundY, landId, season, v === "sakurada");
        }
        this.drawGround(ctx, W, H, groundY, season, landId);
        this.drawHeroAndBubble(ctx, 48, groundY);
        break;
      }

      case "walk":
      default: {
        this.drawSkyBands(ctx, W, skyH, season.sky);
        this.drawLandmarks(ctx, W, groundY, landId, season);
        this.drawBuildingRow(ctx, W, groundY, landId, season, isWinter);
        this.drawGround(ctx, W, H, groundY, season, landId);

        // すれ違う町人
        for (let i = 0; i < 2; i++) {
          const npcX = W - (((Math.floor(this.scroll * 1.15) + i * 95) % (W + 30)) - 15);
          const nFrame = Math.floor(this.time * 5 + i) % 2;
          drawSprite(ctx, nFrame === 0 ? SPR_NPC_0 : SPR_NPC_1, {
            H: PAL.sumi, S: PAL.skin, P: PAL.dark,
            C: i === 0 ? PAL.indigoLt : PAL.thatch,
            D: PAL.dark, B: PAL.wood
          }, npcX, groundY - 5, true);
        }
        if (this.state.deciding) {
          drawSprite(ctx, SPR_SIGNPOST, { L: PAL.woodLt, T: PAL.wood, W: PAL.plaster, K: PAL.sumi }, 74, groundY - 6);
        }
        this.drawHeroAndBubble(ctx, 48, groundY);
        this.drawSeasonParticles(ctx, W, H, this.state.season);
        break;
      }
    }

    // 決断モードまたは決断待ちで道標が未描画の場合は立て札を添える
    if ((this.mode === "decision" || this.state.deciding) && t !== "walk") {
      drawSprite(ctx, SPR_SIGNPOST, { L: PAL.woodLt, T: PAL.wood, W: PAL.plaster, K: PAL.sumi }, W - 30, groundY - 6);
    }
  }

  drawSeasonParticles(ctx, W, H, seasonName) {
    if (seasonName === "spring") {
      for (let i = 0; i < 8; i++) {
        const px = (Math.floor(detRand(i + 11) * W + this.time * 8) % W);
        const py = (Math.floor(detRand(i + 21) * H + this.time * 10) % H);
        pxRect(ctx, px, py, 2, 1, PAL.sakura);
      }
    } else if (seasonName === "autumn") {
      for (let i = 0; i < 7; i++) {
        const px = (Math.floor(detRand(i + 31) * W + this.time * 9) % W);
        const py = (Math.floor(detRand(i + 41) * H + this.time * 11) % H);
        pxRect(ctx, px, py, 2, 1, PAL.autumn);
      }
    } else if (seasonName === "winter") {
      for (let i = 0; i < 14; i++) {
        const px = (Math.floor(detRand(i + 51) * W + Math.sin(this.time + i) * 3 + W) % W);
        const py = (Math.floor(detRand(i + 61) * H + this.time * 13) % H);
        pxRect(ctx, px, syOr(py), 1, 1, PAL.snow);
      }
    }
  }

  // ------------------------------------------------------------
  // はじめ・境遇・結末の専用モード
  // ------------------------------------------------------------
  drawStartMode(ctx, W, H, groundY, season) {
    this.drawSkyBands(ctx, W, H - 15, season.sky);
    this.drawLandmarks(ctx, W, groundY, "edo", season);
    this.drawBuildingRow(ctx, W, groundY, "edo", season, false);
    this.drawGround(ctx, W, H, groundY, season, "edo");
    for (let i = 0; i < 3; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const nx = dir > 0
        ? ((i * 64 + Math.floor(this.time * 16)) % (W + 20)) - 10
        : W - (((i * 58 + Math.floor(this.time * 14)) % (W + 20)) - 10);
      const spr = Math.floor(this.time * 5 + i) % 2 === 0 ? SPR_NPC_0 : SPR_NPC_1;
      drawSprite(ctx, spr, {
        H: PAL.sumi, S: PAL.skin, P: PAL.dark,
        C: i === 0 ? PAL.indigo : i === 1 ? PAL.seal : PAL.leaf,
        D: PAL.dark, B: PAL.gold
      }, nx, groundY - 4, dir < 0);
    }
    this.drawSeasonParticles(ctx, W, H, "spring");
  }

  drawOriginMode(ctx, W, H, groundY, season) {
    const landId = this.state.landId || "edo";
    this.drawSkyBands(ctx, W, H - 15, season.sky);
    this.drawLandmarks(ctx, W, groundY, landId, season);
    this.drawBuildingRow(ctx, W, groundY, landId, season, false);
    this.drawGround(ctx, W, H, groundY, season, landId);
    const cx = Math.floor(W / 2) - 5;
    const cy = groundY - 2;
    pxRect(ctx, cx, cy, 10, 5, PAL.plaster);
    pxRect(ctx, cx + 1, cy + 1, 8, 3, PAL.sakura);
    pxRect(ctx, cx + 2, cy - 1, 4, 3, PAL.skin);
    pxRect(ctx, cx + 2, cy - 2, 4, 1, PAL.sumi);
    for (let i = 0; i < 8; i++) {
      const px = cx - 16 + ((i * 7 + Math.floor(this.time * 8)) % 42);
      const py = cy - 4 - ((Math.floor(this.time * 6) + i * 5) % 20);
      pxRect(ctx, px, py, 1, 1, PAL.goldLt);
    }
  }

  drawEndingMode(ctx, W, H, groundY, season) {
    const style = this.state.endingStyle || "humble";
    const landId = this.state.landId || "edo";
    const skyH = H - 15;
    const sky = this.state.isEarly
      ? ["#242b3d", "#3d465c", "#6c6470"]
      : style === "body"
        ? ["#3d4a66", "#9c6d54", "#e0a96d"]
        : ["#1a2238", "#2d3b5c", "#4b5a78"];

    this.drawSkyBands(ctx, W, skyH, sky, false, !this.state.isEarly && style !== "body");
    this.drawLandmarks(ctx, W, groundY, landId, season);
    pxRect(ctx, 0, groundY, W, H - groundY, "#4c4740");
    pxRect(ctx, 0, groundY, W, 1, "#35312c");

    const cx = Math.floor(W / 2);
    if (style === "child") {
      // 夕暮れの路地・光と風車
      pxRect(ctx, cx - 2, groundY - 12, 1, 12, PAL.wood);
      pxRect(ctx, cx - 4, groundY - 15, 5, 5, PAL.seal);
      for (let i = 0; i < 10; i++) {
        const lx = cx - 28 + Math.floor(detRand(i + 55) * 56);
        const ly = groundY - 4 - ((Math.floor(this.time * 7) + i * 6) % 34);
        pxRect(ctx, lx, ly, 1, 1, PAL.sakuraLt);
      }
    } else if (style === "early_sick" || style === "early_hard" || style === "early_accident") {
      // 追悼の灯明と昇る光
      pxRect(ctx, cx - 3, groundY - 6, 6, 6, PAL.stone);
      pxRect(ctx, cx - 1, groundY - 9, 2, 3, PAL.goldLt);
      for (let i = 0; i < 10; i++) {
        const lx = cx - 24 + Math.floor(detRand(i + 55) * 48);
        const ly = groundY - 6 - ((Math.floor(this.time * 6) + i * 7) % 36);
        pxRect(ctx, lx, ly, 1, 1, i % 2 === 0 ? PAL.goldLt : PAL.sakuraLt);
      }
    } else if (style === "wealth") {
      // 土蔵と輝く小判・暖簾
      pxRect(ctx, cx + 18, groundY - 22, 24, 22, PAL.plaster);
      pxRect(ctx, cx + 16, groundY - 25, 28, 3, PAL.tile);
      pxRect(ctx, cx + 26, groundY - 14, 8, 14, PAL.dark);
      drawSprite(ctx, SPR_ELDER_0, getHeroPalette(landId, this.state.age), cx - 12, groundY - 9);
    } else if (style === "bond") {
      // 提灯の下で囲む人々
      drawSprite(ctx, SPR_LANTERN, { K: PAL.sumi, R: PAL.seal, L: PAL.goldLt }, cx - 2, groundY - 22);
      drawSprite(ctx, SPR_ELDER_0, getHeroPalette(landId, this.state.age), cx - 6, groundY - 9);
      drawSprite(ctx, SPR_NPC_0, { H: PAL.sumi, S: PAL.skin, P: PAL.dark, C: PAL.indigo, D: PAL.dark, B: PAL.gold }, cx - 24, groundY - 6, false);
      drawSprite(ctx, SPR_NPC_1, { H: PAL.sumi, S: PAL.skin, P: PAL.dark, C: PAL.leaf, D: PAL.leafDk, B: PAL.gold }, cx + 14, groundY - 6, true);
    } else if (style === "mind") {
      // 文机と本・満月
      pxRect(ctx, cx - 18, groundY - 6, 18, 2, PAL.wood);
      pxRect(ctx, cx - 14, groundY - 8, 10, 2, PAL.white);
      drawSprite(ctx, SPR_ELDER_0, getHeroPalette(landId, this.state.age), cx + 6, groundY - 9, true);
    } else if (style === "body") {
      // 夕暮れの街道を歩く姿
      drawSprite(ctx, SPR_ADULT_0, getHeroPalette(landId, 55), cx - 5, groundY - 10);
    } else {
      // 平穏: 石灯籠と静かな宵
      pxRect(ctx, cx - 28, groundY - 11, 4, 11, PAL.stone);
      pxRect(ctx, cx - 27, groundY - 10, 2, 2, PAL.goldLt);
      pxRect(ctx, cx + 24, groundY - 11, 4, 11, PAL.stone);
      pxRect(ctx, cx + 25, groundY - 10, 2, 2, PAL.goldLt);
      drawSprite(ctx, SPR_ELDER_0, getHeroPalette(landId, this.state.age), cx - 4, groundY - 9);
    }
    this.drawSeasonParticles(ctx, W, H, "spring");
  }
}

function syOr(y) {
  return y;
}
