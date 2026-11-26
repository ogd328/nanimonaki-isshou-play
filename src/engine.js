/**
 * Game engine - Pure ES module (No DOM).
 * v2: 決断の年齢・寿命・平穏の幅・若死の割合・ゲージの並びなどの数値と、
 *     日本語の文はすべてシナリオから読む。題材固有の値はこのファイルに書かない。
 */

// 亡くなるかどうかを引く乱数に使う「固定の別の番号」。
// 出来事選びの乱数は hashPRNG(seed, age, (decHash % 70000) + 1) で、第3引数は 1〜70000。
// この 70001 はその範囲に決して入らないので、出来事選びの乱数と同じ値を使い回すことはない。
const MORTALITY_SALT = 70001;
const EVENT_SALT_MOD = 70000;

export function hashPRNG(seed, a = 0, b = 0) {
  let h = (Number(seed) ^ Math.imul(a, 0x45d9f3b) ^ Math.imul(b, 0x119de1f3)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

function clampGauges(gauges) {
  return {
    body: Math.max(0, Math.min(100, Math.round(gauges.body))),
    mind: Math.max(0, Math.min(100, Math.round(gauges.mind))),
    bond: Math.max(0, Math.min(100, Math.round(gauges.bond))),
    wealth: Math.max(0, Math.min(100, Math.round(gauges.wealth)))
  };
}

function format(tpl, vars) {
  if (!tpl) return "";
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ""));
}

export function pickRandomLand(scenario, seed) {
  const idx = Math.floor(hashPRNG(seed, 0, 1) * scenario.lands.length);
  return scenario.lands[idx].id;
}

/**
 * ゲージを値の高い順に並べる（同点は scenario.gaugeOrder の並び順が先の方を上位にする）。
 */
function rankGauges(gauges, gaugeOrder) {
  return gaugeOrder
    .map((g, i) => ({ g, i }))
    .sort((x, y) => (gauges[y.g] - gauges[x.g]) || (x.i - y.i))
    .map(o => o.g);
}

/**
 * 若くして亡くなった時の結末。early 結末のうち、causes に理由を含み、
 * 享年が minAge〜maxAge（を持つもの）に入るものを並び順で最初に使う。
 * 範囲指定は片方だけでもよい。合致が無ければ、理由だけ合うもの、最初の early、
 * 最後の受皿として結末の先頭、の順に降りる。
 */
function earlyEndingAgeInRange(e, age) {
  return (e.minAge === undefined || age >= e.minAge) && (e.maxAge === undefined || age <= e.maxAge);
}

function selectEndingForCause(scenario, deathCause, deathAge) {
  return (
    scenario.endings.find(e =>
      e.kind === "early" &&
      Array.isArray(e.causes) &&
      e.causes.includes(deathCause) &&
      earlyEndingAgeInRange(e, deathAge)
    ) ||
    scenario.endings.find(e => e.kind === "early" && Array.isArray(e.causes) && e.causes.includes(deathCause)) ||
    scenario.endings.find(e => e.kind === "early") ||
    scenario.endings[0]
  );
}

/**
 * 寿命まで生きた時の結末。
 * 1. 一番高いゲージと一番低いゲージの差が humbleMaxGap 以下 → kind:"humble"
 * 2. それ以外 → natural 結末を並び順に見て、when.top（と when.second があれば second も）
 *    が一致した最初のもの。どれにも合わなければ when を持たない natural（受け皿）、
 *    それも無ければ最初の natural、最後の受皿は結末の先頭。
 */
function selectEndingAtLifespan(scenario, gauges) {
  const order = scenario.gaugeOrder;
  const vals = order.map(g => gauges[g]);
  const maxVal = Math.max(...vals);
  const minVal = Math.min(...vals);

  if (maxVal - minVal <= scenario.humbleMaxGap) {
    return scenario.endings.find(e => e.kind === "humble") || scenario.endings[0];
  }

  const ranked = rankGauges(gauges, order);
  const top = ranked[0];
  const second = ranked[1];
  return (
    scenario.endings.find(e =>
      e.kind === "natural" &&
      e.when &&
      e.when.top === top &&
      (e.when.second === undefined || e.when.second === second)
    ) ||
    scenario.endings.find(e => e.kind === "natural" && !e.when) ||
    scenario.endings.find(e => e.kind === "natural") ||
    scenario.endings[0]
  );
}

/**
 * 死亡状態への遷移をまとめて作る（寿命・若死の両方から使う）。
 * 年代記は ①誕生 ②最初の決断 ③最後に済ませた決断（②と同じなら省く）
 * ④chronicle を持つ道中の出来事のうち最後に起きたもの（無ければ省く）⑤結末。
 */
function finishLife(scenario, state, work, selectedEnding, deathCause, newAge) {
  const currentYear = state.birthYear + newAge;
  const land = scenario.lands.find(l => l.id === state.landId);
  const chronicle = [];

  const originHist = work.history.find(h => h.type === "origin");
  if (originHist) {
    chronicle.push({
      text: format(scenario.templates.originChronicle, {
        birthYear: state.birthYear,
        land: land ? land.name : state.landId,
        house: state.origin[scenario.originKeys[0]]
      }),
      sourceIds: [originHist.id]
    });
  }

  const decHists = work.history.filter(h => h.type === "decision");
  if (decHists.length > 0) {
    const picks = decHists.length === 1
      ? [decHists[0]]
      : [decHists[0], decHists[decHists.length - 1]];
    for (const decH of picks) {
      chronicle.push({
        text: decH.chronicleText || scenario.templates.decisionChronicleDefault,
        sourceIds: [decH.id]
      });
    }
  }

  let lastChronicleEvent = null;
  let lastChronicleDef = null;
  for (const h of work.history) {
    if (h.type !== "event") continue;
    const def = scenario.events.find(e => e.id === h.id);
    if (def && typeof def.chronicle === "string" && def.chronicle.length > 0) {
      lastChronicleEvent = h;
      lastChronicleDef = def;
    }
  }
  if (lastChronicleEvent) {
    chronicle.push({
      text: lastChronicleDef.chronicle,
      sourceIds: [lastChronicleEvent.id]
    });
  }

  const deathEvtId = `death_${selectedEnding.id}`;
  chronicle.push({
    text: selectedEnding.chronicle || selectedEnding.text,
    sourceIds: [deathEvtId]
  });

  work.history.push({
    year: currentYear,
    age: newAge,
    type: "death",
    id: deathEvtId,
    endingId: selectedEnding.id,
    deathCause
  });

  work.log.push(format(scenario.templates.deathLogs[deathCause], {
    year: currentYear,
    age: newAge
  }));

  return {
    ...state,
    age: newAge,
    gauges: clampGauges(work.gauges),
    history: work.history,
    log: work.log,
    pendingDecision: null,
    ended: true,
    endingId: selectedEnding.id,
    deathCause,
    title: (scenario.titles && scenario.titles[selectedEnding.id] && scenario.titles[selectedEnding.id][state.landId]) ||
      scenario.templates.defaultTitle,
    chronicle
  };
}

export function newLife(scenario, { seed, landMode = "random", landId } = {}) {
  if (landMode === "pick") {
    if (!landId || !scenario.lands.some(l => l.id === landId)) {
      throw new Error("Invalid land for pick mode");
    }
  }

  const finalSeed = seed !== undefined && seed !== null && !Number.isNaN(Number(seed))
    ? Math.abs(Math.floor(Number(seed)))
    : Math.floor(Math.random() * 900000) + 100000;

  let finalLandId = landId;
  if (landMode === "random" || !finalLandId) {
    finalLandId = pickRandomLand(scenario, finalSeed);
  }

  const land = scenario.lands.find(l => l.id === finalLandId) || scenario.lands[0];

  const [minY, maxY] = scenario.birthYearRange;
  const birthYear = minY + Math.floor(hashPRNG(finalSeed, 0, 2) * (maxY - minY + 1));

  const house = land.origins.houses[Math.floor(hashPRNG(finalSeed, 0, 3) * land.origins.houses.length)];
  const talent = land.origins.talents[Math.floor(hashPRNG(finalSeed, 0, 4) * land.origins.talents.length)];
  const fortune = land.origins.fortunes[Math.floor(hashPRNG(finalSeed, 0, 5) * land.origins.fortunes.length)];

  // 寿命は scenario.lifespan から読む（min〜max の一様）
  const maxAge = scenario.lifespan.min + Math.floor(
    hashPRNG(finalSeed, 0, 6) * (scenario.lifespan.max - scenario.lifespan.min + 1)
  );
  const initialGauges = clampGauges(land.initialGauges);

  const [kHouse, kTalent, kFortune] = scenario.originKeys;
  const origin = {
    [kHouse]: house,
    [kTalent]: talent,
    [kFortune]: fortune
  };

  const originEventId = `origin_${land.id}`;
  const history = [
    {
      year: birthYear,
      age: 0,
      type: "origin",
      id: originEventId,
      text: format(scenario.templates.originHistory, { land: land.name, house })
    }
  ];

  const log = [
    format(scenario.templates.originLog, {
      year: birthYear,
      age: 0,
      land: land.name,
      house,
      talent,
      fortune
    })
  ];

  return {
    scenarioId: scenario.id,
    scenarioVersion: scenario.version,
    seed: finalSeed,
    landMode,
    landId: land.id,
    birthYear,
    age: 0,
    maxAge,
    gauges: initialGauges,
    origin,
    history,
    log,
    pendingDecision: null,
    lastEventId: null,
    ended: false,
    endingId: null,
    deathCause: null,
    chronicle: [],
    title: ""
  };
}

export function tick(scenario, state) {
  if (state.pendingDecision !== null || state.ended) {
    return state;
  }

  const newAge = state.age + 1;
  const currentYear = state.birthYear + newAge;
  const work = {
    gauges: { ...state.gauges },
    history: [...state.history],
    log: [...state.log]
  };

  // 決断の年: 出来事も死の抽選もなく、決断待ちになる
  const decisionDef = scenario.decisions.find(d => d.age === newAge);
  if (decisionDef) {
    let decContent = decisionDef;
    if (decisionDef.byLand && decisionDef.byLand[state.landId]) {
      const byLand = decisionDef.byLand[state.landId];
      decContent = {
        id: decisionDef.id,
        age: newAge,
        title: byLand.title,
        text: byLand.text,
        options: byLand.options
      };
    } else {
      decContent = {
        id: decisionDef.id,
        age: newAge,
        title: decisionDef.title,
        text: decisionDef.text,
        options: decisionDef.options
      };
    }

    work.log.push(format(scenario.templates.decisionLog, {
      year: currentYear,
      age: newAge,
      title: decContent.title,
      text: decContent.text
    }));

    return {
      ...state,
      age: newAge,
      pendingDecision: decContent,
      log: work.log
    };
  }

  // 寿命: humbleMaxGap → natural の when の順で結末を決める
  if (newAge >= state.maxAge) {
    const selectedEnding = selectEndingAtLifespan(scenario, work.gauges);
    return finishLife(scenario, state, work, selectedEnding, "natural", newAge);
  }

  // 出来事選び（史実は年で確定、それ以外は道の重み付き抽選）
  let eventToApply = null;
  let eventText = "";

  const histEvt = scenario.events.find(e => e.historical && e.year === currentYear);
  if (histEvt) {
    const isDirect = histEvt.place === "all" ||
      (Array.isArray(histEvt.place) && histEvt.place.includes(state.landId));
    eventToApply = histEvt;
    eventText = isDirect ? histEvt.text : histEvt.rumorText;
  } else {
    // 過去の決断の選択を乱数に混ぜて、選んだ道で起きやすい出来事を変える
    let decHash = 0;
    const decs = state.history.filter(h => h.type === "decision");
    for (let i = 0; i < decs.length; i++) {
      decHash = (decHash ^ Math.imul((decs[i].optionIndex ?? 0) + 1, 0x45d9f3b * (i + 1))) >>> 0;
    }

    const lastDec = decs.length > 0 ? decs[decs.length - 1] : null;

    let pool = scenario.events.filter(e => {
      if (e.historical) return false;
      if (e.landId && e.landId !== state.landId) return false;
      if (Number.isInteger(e.minAge) && newAge < e.minAge) return false;
      if (Number.isInteger(e.maxAge) && newAge > e.maxAge) return false;
      if (e.afterDecision && (!lastDec || lastDec.id !== e.afterDecision)) return false;
      return true;
    });
    if (state.lastEventId) {
      const filtered = pool.filter(e => e.id !== state.lastEventId);
      if (filtered.length > 0) pool = filtered;
    }

    if (pool.length > 0) {
      const weights = pool.map(e => {
        let w = 1;
        if (lastDec && e.afterDecision === lastDec.id && e.path === lastDec.path) {
          w = 6;
        }
        return w;
      });

      const totalWeight = weights.reduce((acc, v) => acc + v, 0);
      let rand = hashPRNG(state.seed, newAge, (decHash % EVENT_SALT_MOD) + 1) * totalWeight;
      let selectedIdx = 0;
      for (let i = 0; i < pool.length; i++) {
        rand -= weights[i];
        if (rand <= 0) {
          selectedIdx = i;
          break;
        }
      }

      eventToApply = pool[selectedIdx];
      eventText = eventToApply.text;
    }
  }

  if (eventToApply) {
    if (eventToApply.effects) {
      const ef = eventToApply.effects;
      if (ef.body) work.gauges.body += ef.body;
      if (ef.mind) work.gauges.mind += ef.mind;
      if (ef.bond) work.gauges.bond += ef.bond;
      if (ef.wealth) work.gauges.wealth += ef.wealth;
    }

    work.history.push({
      year: currentYear,
      age: newAge,
      type: "event",
      id: eventToApply.id,
      title: eventToApply.title,
      historical: !!eventToApply.historical
    });

    work.log.push(format(scenario.templates.eventLog, {
      year: currentYear,
      age: newAge,
      title: eventToApply.title,
      text: eventText
    }));
  }

  const gauges = clampGauges(work.gauges);
  work.gauges = gauges;

  // 若死の抽選: 出来事を決めた後、mortality.minAge 以上で寿命前なら引く。
  // 乱数は出来事選びとは別の値（シード・年齢・固定の別の番号）から作る。
  if (newAge >= scenario.mortality.minAge && newAge < state.maxAge) {
    let rate = 0;
    for (const band of scenario.mortality.bands) {
      if (newAge >= band.fromAge && newAge <= band.toAge) {
        rate = band.rate;
        break;
      }
    }
    const lowBody = scenario.mortality.lowBody;
    if (lowBody && gauges.body < lowBody.below) {
      rate *= lowBody.factor;
    }
    const hasRisk = typeof (eventToApply && eventToApply.deathRisk) === "number";
    if (hasRisk) {
      rate += eventToApply.deathRisk;
    }

    const roll = hashPRNG(state.seed, newAge, MORTALITY_SALT);
    if (roll < rate) {
      const deathCause = hasRisk && eventToApply.deathCause ? eventToApply.deathCause : "illness";
      const selectedEnding = selectEndingForCause(scenario, deathCause, newAge);
      return finishLife(scenario, state, work, selectedEnding, deathCause, newAge);
    }
  }

  return {
    ...state,
    age: newAge,
    gauges,
    history: work.history,
    log: work.log,
    lastEventId: eventToApply && !eventToApply.historical ? eventToApply.id : state.lastEventId
  };
}

export function decide(scenario, state, optionId) {
  if (!state.pendingDecision) {
    return state;
  }

  const optionIndex = state.pendingDecision.options.findIndex(o => o.id === optionId);
  if (optionIndex === -1) {
    return state;
  }

  const option = state.pendingDecision.options[optionIndex];
  const currentYear = state.birthYear + state.age;
  const newGauges = { ...state.gauges };

  if (option.effects) {
    if (option.effects.body) newGauges.body += option.effects.body;
    if (option.effects.mind) newGauges.mind += option.effects.mind;
    if (option.effects.bond) newGauges.bond += option.effects.bond;
    if (option.effects.wealth) newGauges.wealth += option.effects.wealth;
  }

  const clamped = clampGauges(newGauges);

  const newHistory = [
    ...state.history,
    {
      year: currentYear,
      age: state.age,
      type: "decision",
      id: state.pendingDecision.id,
      optionId: option.id,
      optionIndex,
      path: option.path,
      text: option.text,
      chronicleText: option.chronicle
    }
  ];

  const newLog = [
    ...state.log,
    format(scenario.templates.choiceLog, {
      year: currentYear,
      age: state.age,
      choice: option.text
    })
  ];

  return {
    ...state,
    gauges: clamped,
    history: newHistory,
    log: newLog,
    pendingDecision: null
  };
}

export function toShareParams(state) {
  const params = new URLSearchParams();
  params.set("s", state.scenarioId);
  params.set("v", state.scenarioVersion);
  params.set("seed", String(state.seed));
  params.set("mode", state.landMode);
  params.set("land", state.landId);
  return params;
}

export function fromShareParams(scenario, params) {
  let search;
  if (typeof params === "string") {
    search = new URLSearchParams(params.startsWith("?") ? params.slice(1) : params);
  } else if (params instanceof URLSearchParams) {
    search = params;
  } else if (params && typeof params === "object") {
    search = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) {
        search.set(k, String(v));
      }
    }
  } else {
    return { ok: false, reason: "invalid params" };
  }

  const s = search.get("s");
  if (!s || s !== scenario.id) {
    return { ok: false, reason: "scenario mismatch" };
  }

  const v = search.get("v");
  if (!v || v !== scenario.version) {
    return { ok: false, reason: "version mismatch" };
  }

  const seedStr = search.get("seed");
  if (!seedStr || !/^(0|[1-9]\d*)$/.test(seedStr)) {
    return { ok: false, reason: "invalid seed format" };
  }

  const seedNum = Number(seedStr);
  if (!Number.isSafeInteger(seedNum) || seedNum < 0 || seedNum > 4294967295) {
    return { ok: false, reason: "seed out of range" };
  }

  const mode = search.get("mode");
  if (mode !== "pick" && mode !== "random") {
    return { ok: false, reason: "invalid mode" };
  }

  const land = search.get("land");
  if (!land || !scenario.lands.some(l => l.id === land)) {
    return { ok: false, reason: "invalid land" };
  }

  if (mode === "random") {
    const expectedLand = pickRandomLand(scenario, seedNum);
    if (land !== expectedLand) {
      return { ok: false, reason: "land does not match random seed" };
    }
  }

  return {
    ok: true,
    scenarioId: s,
    scenarioVersion: v,
    seed: seedNum,
    landMode: mode,
    landId: land
  };
}