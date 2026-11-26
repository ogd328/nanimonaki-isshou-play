import { newLife, tick, decide, toShareParams, fromShareParams } from "./engine.js";
import { PixelSceneController, drawLandIcon, drawCardWatermark } from "./pixel-scene.js";

const SEASONS = ["spring", "summer", "autumn", "winter"];
const SEASON_LABELS = { spring: "春", summer: "夏", autumn: "秋", winter: "冬" };

function toEdoEra(year) {
  const ERAS = [
    [1912, "大正"], [1868, "明治"], [1865, "慶応"], [1864, "元治"],
    [1861, "文久"], [1860, "万延"], [1854, "安政"], [1848, "嘉永"],
    [1844, "弘化"], [1830, "天保"], [1818, "文政"], [1804, "文化"],
    [1801, "享和"], [1789, "寛政"]
  ];
  for (const [start, name] of ERAS) {
    if (year >= start) {
      const n = year - start + 1;
      return n === 1 ? `${name}元年` : `${name}${n}年`;
    }
  }
  return `${year}年`;
}

/**
 * UI コントローラー
 * - シナリオは v2（scenarios/edo-late/v2.json）だけを読む
 * - 速さ・一時停止・倍速は結果（乱数）に一切関与しない
 */
class GameApp {
  constructor() {
    this.scenario = null;
    this.state = null;
    this.timerId = null;
    this.speed = 4500; // 1年あたりのミリ秒（標準速度）。寿命60〜80歳で4.5〜6分
    this.baseSpeed = 4500;
    this.speedMultiplier = 1;
    this.paused = false;
    this.isDeciding = false;
    this.urlSpeed = null; // 試験用にURLで指定された速さ
    this.deltaTimers = {};

    // DOM要素の参照
    this.screens = {
      start: document.getElementById("screen-start"),
      origin: document.getElementById("screen-origin"),
      life: document.getElementById("screen-life"),
      ending: document.getElementById("screen-ending"),
      error: document.getElementById("screen-error")
    };

    this.scenes = {
      start: new PixelSceneController(document.getElementById("canvas-start-scene"), "start"),
      origin: new PixelSceneController(document.getElementById("canvas-origin-scene"), "origin"),
      life: new PixelSceneController(document.getElementById("canvas-life-scene"), "life"),
      decision: new PixelSceneController(document.getElementById("canvas-decision-scene"), "decision"),
      ending: new PixelSceneController(document.getElementById("canvas-ending-scene"), "ending")
    };

    this.landPanel = document.getElementById("land-selection-panel");
    this.modalDecision = document.getElementById("modal-decision");

    this.init();
  }

  async init() {
    this.bindEvents();
    this.setupSupportLink();
    this.renderLandIcons();

    try {
      const res = await fetch("./scenarios/edo-late/v2.json");
      if (!res.ok) throw new Error("シナリオの読み込みに失敗しました");
      this.scenario = await res.json();
    } catch (e) {
      this.showError("シナリオを読み込めませんでした。");
      return;
    }

    // URL パラメータの解析
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has("speed")) {
      const sp = Number(urlParams.get("speed"));
      if (!Number.isNaN(sp) && sp > 0) {
        this.urlSpeed = sp;
        this.baseSpeed = sp;
        this.speed = sp;
      }
    }

    // シェア用パラメータの有無を判定
    const SHARE_KEYS = ["s", "v", "seed", "mode", "land"];
    const hasShareParam = SHARE_KEYS.some(k => urlParams.has(k));
    if (hasShareParam) {
      const parsed = fromShareParams(this.scenario, urlParams);
      if (!parsed.ok) {
        this.showError("このURLは開けません。");
        return;
      }

      // 正常なパラメータから初期化
      this.state = newLife(this.scenario, {
        seed: parsed.seed,
        landMode: parsed.landMode,
        landId: parsed.landId
      });
      this.showOrigin();
    } else {
      this.showScreen("start");
    }
  }

  renderLandIcons() {
    document.querySelectorAll("canvas[data-land-icon]").forEach(canvas => {
      drawLandIcon(canvas, canvas.getAttribute("data-land-icon"));
    });
  }

  /** 応援ボタンの行き先は index.html の meta から読む（空の間は出さない） */
  setupSupportLink() {
    const meta = document.querySelector('meta[name="support-url"]');
    const url = meta ? (meta.getAttribute("content") || "").trim() : "";
    const link = document.getElementById("btn-support");
    if (url && link) {
      link.setAttribute("href", url);
      link.classList.remove("hidden");
    }
  }

  bindEvents() {
    // はじめ画面
    document.getElementById("btn-choose-land").addEventListener("click", () => {
      this.landPanel.classList.remove("hidden");
    });

    document.getElementById("btn-random-land").addEventListener("click", () => {
      this.startWithNewLife({ landMode: "random" });
    });

    const landBtns = document.querySelectorAll(".btn-land");
    landBtns.forEach(btn => {
      btn.addEventListener("click", (e) => {
        const landId = e.currentTarget.getAttribute("data-land");
        this.startWithNewLife({ landMode: "pick", landId });
      });
    });

    // 境遇画面
    document.getElementById("btn-start-life").addEventListener("click", () => {
      this.startLife();
    });

    // 一時停止 / 再開（決断中・終了後は何もしない）
    document.getElementById("btn-pause").addEventListener("click", () => {
      if (!this.state || this.state.ended || this.state.pendingDecision) {
        return;
      }
      this.paused = !this.paused;
      if (this.paused) {
        this.stopLoop();
      } else {
        this.runLoop();
      }
      this.updatePauseButton();
      this.syncLifeScene();
    });

    // 倍速（結果は変わらない。一時停止中に押しても再開しない）
    document.querySelectorAll("[data-speed]").forEach(btn => {
      btn.addEventListener("click", () => {
        const mult = Number(btn.getAttribute("data-speed"));
        if (!mult || mult <= 0) return;
        this.speedMultiplier = mult;
        this.speed = Math.max(1, Math.round(this.baseSpeed / mult));
        this.refreshSpeedButtons();
        this.syncLifeScene();
        // 進行中のときだけタイマーを新しい速さで張り直す（停止中はそのまま）
        const running = this.state && !this.state.ended && !this.state.pendingDecision && !this.paused;
        if (running) {
          this.runLoop();
        }
      });
    });

    // 結末画面
    document.getElementById("btn-replay-same").addEventListener("click", () => {
      this.replaySameOrigin();
    });

    document.getElementById("btn-play-new").addEventListener("click", () => {
      this.resetToStart();
    });

    document.getElementById("btn-save-image").addEventListener("click", () => {
      this.saveImage();
    });

    document.getElementById("btn-share").addEventListener("click", () => {
      this.shareCard();
    });

    document.getElementById("btn-copy-url").addEventListener("click", () => {
      this.copyShareUrl();
    });

    // エラー画面
    document.getElementById("btn-error-new").addEventListener("click", () => {
      this.resetToStart();
    });
  }

  showScreen(screenKey) {
    for (const [key, el] of Object.entries(this.screens)) {
      if (key === screenKey) {
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    }
    for (const [key, scene] of Object.entries(this.scenes)) {
      if (key === screenKey) {
        scene.start();
      } else {
        scene.stop();
      }
    }
  }

  setSceneCaption(text) {
    const el = document.getElementById("scene-caption");
    if (!el) return;
    if (text) {
      el.textContent = text;
      el.classList.remove("hidden");
    } else {
      el.textContent = "";
      el.classList.add("hidden");
    }
  }

  showError(message) {
    document.getElementById("error-message").textContent = message;
    this.showScreen("error");
  }

  /** 同じ境遇URL（s v seed mode land のみ。speed は入れない） */
  buildShareUrl() {
    if (!this.state) return "";
    const params = toShareParams(this.state);
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  }

  /** 進行中表示のURL（試験用の speed は最初にあったときだけ保持） */
  updateUrlParams() {
    if (!this.state) return;
    const shareParams = toShareParams(this.state);
    if (this.urlSpeed) {
      shareParams.set("speed", String(this.urlSpeed));
    }
    const newUrl = `${window.location.pathname}?${shareParams.toString()}`;
    window.history.replaceState(null, "", newUrl);
  }

  startWithNewLife({ seed, landMode, landId }) {
    this.state = newLife(this.scenario, { seed, landMode, landId });
    this.updateUrlParams();
    this.showOrigin();
  }

  showOrigin() {
    const summaryEl = document.getElementById("origin-summary");
    const land = this.scenario.lands.find(l => l.id === this.state.landId);

    summaryEl.innerHTML = `
      <div class="origin-row"><span class="origin-label">生まれ年</span><span class="origin-val">${toEdoEra(this.state.birthYear)}（${this.state.birthYear}年）</span></div>
      <div class="origin-row"><span class="origin-label">生まれの地</span><span class="origin-val">${land ? land.name : this.state.landId}</span></div>
      <div class="origin-row"><span class="origin-label">${this.scenario.originKeys[0]}</span><span class="origin-val">${this.state.origin[this.scenario.originKeys[0]]}</span></div>
      <div class="origin-row"><span class="origin-label">${this.scenario.originKeys[1]}</span><span class="origin-val">${this.state.origin[this.scenario.originKeys[1]]}</span></div>
      <div class="origin-row"><span class="origin-label">${this.scenario.originKeys[2]}</span><span class="origin-val">${this.state.origin[this.scenario.originKeys[2]]}</span></div>
    `;

    this.scenes.origin.setState({
      landId: this.state.landId,
      season: "spring",
      year: this.state.birthYear,
      age: 0
    });
    this.showScreen("origin");
  }

  startLife() {
    this.paused = false;
    this.speedMultiplier = 1;
    this.speed = this.baseSpeed;
    this.clearDeltas();
    this.updatePauseButton();
    this.refreshSpeedButtons();
    const land = this.scenario.lands.find(l => l.id === this.state.landId);
    this.syncLifeScene({ sceneType: "home_warm", variant: "baby" });
    this.setSceneCaption(`誕生・${land ? land.name : ""}`);
    this.showScreen("life");
    this.renderLife();
    this.runLoop();
  }

  syncLifeScene(extra = {}) {
    if (!this.state || !this.scenes.life) return;
    const s = this.state;
    this.scenes.life.setState({
      landId: s.landId,
      age: s.age,
      year: s.birthYear + s.age,
      season: SEASONS[s.age % 4],
      body: s.gauges.body,
      paused: this.paused,
      deciding: !!s.pendingDecision,
      speedMultiplier: this.speedMultiplier,
      ...extra
    });
  }

  clearDeltas() {
    for (const g of ["body", "mind", "bond", "wealth"]) {
      if (this.deltaTimers[g]) {
        clearTimeout(this.deltaTimers[g]);
        this.deltaTimers[g] = null;
      }
      const el = document.getElementById(`delta-${g}`);
      if (el) {
        el.textContent = "";
        el.className = "gauge-delta";
      }
    }
  }

  showDeltas(deltas) {
    for (const g of ["body", "mind", "bond", "wealth"]) {
      const diff = deltas[g] || 0;
      const el = document.getElementById(`delta-${g}`);
      if (!el || diff === 0) continue;
      if (this.deltaTimers[g]) clearTimeout(this.deltaTimers[g]);
      el.textContent = diff > 0 ? `+${diff}` : `${diff}`;
      el.className = `gauge-delta ${diff > 0 ? "delta-pos" : "delta-neg"}`;
      this.deltaTimers[g] = setTimeout(() => {
        el.textContent = "";
        el.className = "gauge-delta";
        this.deltaTimers[g] = null;
      }, 1600);
    }
  }

  runLoop() {
    this.stopLoop();
    this.timerId = setTimeout(() => {
      this.step();
    }, this.speed);
  }

  stopLoop() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  step() {
    if (!this.state || this.state.ended || this.state.pendingDecision || this.paused) {
      return;
    }

    const prevGauges = { ...this.state.gauges };
    const prevHistLen = this.state.history.length;
    this.state = tick(this.scenario, this.state);

    const deltas = {
      body: this.state.gauges.body - prevGauges.body,
      mind: this.state.gauges.mind - prevGauges.mind,
      bond: this.state.gauges.bond - prevGauges.bond,
      wealth: this.state.gauges.wealth - prevGauges.wealth
    };
    this.showDeltas(deltas);
    this.renderLife();

    if (this.state.history.length > prevHistLen) {
      const lastHist = this.state.history[this.state.history.length - 1];
      const lastLog = this.state.log[this.state.log.length - 1] || "";
      if (lastHist.type === "event") {
        const evtDef = this.scenario.events.find(e => e.id === lastHist.id);
        this.scenes.life.setEventScene({
          id: lastHist.id,
          title: lastHist.title || (evtDef && evtDef.title) || "",
          text: (evtDef && evtDef.text) || lastLog,
          historical: !!lastHist.historical
        });
        this.setSceneCaption(lastHist.title || "");
      }
      this.scenes.life.triggerReaction(deltas);
    }
    this.syncLifeScene();

    if (this.state.pendingDecision) {
      this.scenes.life.setDecisionScene(this.state.pendingDecision);
      this.setSceneCaption(this.state.pendingDecision.title || "");
      this.showDecisionModal();
      return; // 決断待ちのためループ再開は決定後
    }

    if (this.state.ended) {
      this.showEnding();
      return;
    }

    this.runLoop();
  }

  updatePauseButton() {
    const btn = document.getElementById("btn-pause");
    if (!btn) return;
    btn.textContent = this.paused ? "再開" : "一時停止";
    btn.setAttribute("aria-pressed", this.paused ? "true" : "false");
  }

  refreshSpeedButtons() {
    document.querySelectorAll("[data-speed]").forEach(btn => {
      const active = Number(btn.getAttribute("data-speed")) === this.speedMultiplier;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.classList.toggle("active", active);
    });
  }

  renderLife() {
    const s = this.state;
    const currentYear = s.birthYear + s.age;
    const seasonKey = SEASONS[s.age % 4];

    document.getElementById("display-year").textContent = `${toEdoEra(currentYear)}（${currentYear}年）`;
    document.getElementById("display-age").textContent = `${s.age}歳`;

    const seasonEl = document.getElementById("display-season");
    if (seasonEl) {
      seasonEl.textContent = SEASON_LABELS[seasonKey];
      seasonEl.className = `season-tag season-${seasonKey}`;
    }

    const land = this.scenario.lands.find(l => l.id === s.landId);
    document.getElementById("display-land").textContent = land ? land.name : s.landId;

    // ゲージ
    const gauges = ["body", "mind", "bond", "wealth"];
    for (const g of gauges) {
      const val = s.gauges[g];
      const valEl = document.getElementById(`val-${g}`);
      const barEl = document.getElementById(`bar-${g}`);
      if (valEl) valEl.textContent = val;
      if (barEl) barEl.style.width = `${val}%`;
    }

    // ログリスト
    const listEl = document.getElementById("log-list");
    listEl.innerHTML = "";
    const len = s.log.length;
    for (let i = 0; i < len; i++) {
      const logLine = s.log[i];
      const li = document.createElement("li");
      let cls = "log-entry";
      if (logLine.includes("【決断")) cls += " log-decision";
      else if (logLine.includes("享年")) cls += " log-death";
      else if (/黒船|大塩|飢饉|安政|コレラ|大火/.test(logLine)) cls += " log-historical";
      if (i === len - 1) cls += " log-latest";
      li.className = cls;
      li.textContent = logLine;
      listEl.appendChild(li);
    }

    // ログ末尾へスクロール
    const container = document.getElementById("log-container");
    container.scrollTop = container.scrollHeight;
  }

  showDecisionModal() {
    this.stopLoop();
    this.isDeciding = false;
    this.syncLifeScene({ deciding: true });
    const d = this.state.pendingDecision;

    document.getElementById("decision-title").textContent = d.title;
    document.getElementById("decision-text").textContent = d.text;

    const modalGauges = document.getElementById("modal-gauges");
    if (modalGauges) {
      const labels = [
        ["body", "体"],
        ["mind", "心"],
        ["bond", "縁"],
        ["wealth", "蓄え"]
      ];
      modalGauges.innerHTML = labels
        .map(([k, name]) => `<span class="modal-gauge-pill"><span>${name}</span><strong>${this.state.gauges[k]}</strong></span>`)
        .join("");
    }

    const optContainer = document.getElementById("decision-options");
    optContainer.innerHTML = "";

    d.options.forEach(opt => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-decision";
      btn.textContent = opt.text;

      btn.addEventListener("click", () => {
        if (this.isDeciding) return;
        this.isDeciding = true;

        // 全ボタンを即時無効化（連打防止）
        const allBtns = optContainer.querySelectorAll("button");
        allBtns.forEach(b => { b.disabled = true; });

        this.chooseOption(opt.id);
      });

      optContainer.appendChild(btn);
    });

    this.modalDecision.classList.remove("hidden");
    const s = this.state;
    this.scenes.decision.setDecisionScene(d, {
      landId: s.landId,
      age: s.age,
      year: s.birthYear + s.age,
      season: SEASONS[s.age % 4],
      body: s.gauges.body
    });
    this.scenes.decision.start();
  }

  chooseOption(optionId) {
    this.scenes.decision.stop();
    this.modalDecision.classList.add("hidden");
    const prevGauges = { ...this.state.gauges };
    this.state = decide(this.scenario, this.state, optionId);
    const deltas = {
      body: this.state.gauges.body - prevGauges.body,
      mind: this.state.gauges.mind - prevGauges.mind,
      bond: this.state.gauges.bond - prevGauges.bond,
      wealth: this.state.gauges.wealth - prevGauges.wealth
    };
    this.showDeltas(deltas);
    this.renderLife();
    this.scenes.life.triggerReaction(deltas);
    this.syncLifeScene({ deciding: false, sceneType: "walk", variant: "stroll" });
    this.setSceneCaption("");
    this.isDeciding = false;
    if (this.paused) {
      this.updatePauseButton();
      return;
    }
    this.runLoop();
  }

  showEnding() {
    this.stopLoop();
    this.scenes.decision.stop();
    this.paused = false;
    const s = this.state;
    const endYear = s.birthYear + s.age;

    document.getElementById("ending-summary-time").textContent = `${toEdoEra(endYear)}（${endYear}年） 享年${s.age}`;
    document.getElementById("ending-title").textContent = s.title;

    const endingDef = this.scenario.endings.find(e => e.id === s.endingId) || this.scenario.endings[this.scenario.endings.length - 1];
    document.getElementById("ending-name").textContent = endingDef.name;
    document.getElementById("ending-desc").textContent = endingDef.text;

    const chronicleList = document.getElementById("chronicle-list");
    chronicleList.innerHTML = "";
    for (const item of s.chronicle) {
      const li = document.createElement("li");
      li.textContent = item.text;
      chronicleList.appendChild(li);
    }

    // 共有系の表示を初期化
    document.getElementById("copy-feedback").classList.add("hidden");
    document.getElementById("share-url-box").classList.add("hidden");
    document.getElementById("btn-share").classList.toggle("hidden", !this.canShareFiles());

    this.scenes.ending.setEndingScene({
      endingId: s.endingId,
      deathCause: s.deathCause,
      landId: s.landId,
      age: s.age,
      year: endYear,
      season: SEASONS[s.age % 4]
    });
    this.showScreen("ending");
  }

  /** navigator.share があり navigator.canShare({files}) が true のときだけ共有ボタンを出す */
  canShareFiles() {
    try {
      if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
        return false;
      }
      const probe = new File(["probe"], "nanimonaki.png", { type: "image/png" });
      return !!navigator.canShare({ files: [probe] });
    } catch (e) {
      return false;
    }
  }

  /* ---------- 年代記カード（canvas・外部部品なし） ---------- */

  renderChronicleBlob() {
    const s = this.state;
    const land = this.scenario.lands.find(l => l.id === s.landId);
    const landName = land ? land.name : s.landId;
    const ending = this.scenario.endings.find(e => e.id === s.endingId) || this.scenario.endings[0];

    const W = 1080;
    const H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const MINCHO = "'Yu Mincho','Hiragino Mincho ProN','YuMincho','MS PMincho','Noto Serif JP',serif";
    const SUMI = "#24211e";
    const MUTED = "#5e5850";
    const SEAL = "#962d22";
    const DARK = "#403a34";
    const LINE = "#d6cebe";

    // 和紙の地
    ctx.fillStyle = "#f7f4ec";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const r = 0.4 + Math.random() * 1.7;
      ctx.fillStyle = `rgba(186,176,146,${(0.03 + Math.random() * 0.10).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCardWatermark(ctx, s.landId, 56, 56, W - 112, 230);

    // 墨の枠
    ctx.strokeStyle = DARK;
    ctx.lineWidth = 5;
    ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    ctx.textBaseline = "alphabetic";
    const M = 150;
    const WID = W - M * 2;

    try { ctx.letterSpacing = "14px"; } catch (e) { /* 対応しない環境はそのまま */ }

    // 題名
    ctx.fillStyle = SUMI;
    ctx.font = `700 84px ${MINCHO}`;
    ctx.textAlign = "center";
    ctx.fillText("名もなき一生", W / 2, 190);
    try { ctx.letterSpacing = "0px"; } catch (e) {}

    ctx.font = `300 26px ${MINCHO}`;
    ctx.fillStyle = MUTED;
    ctx.fillText("江戸の世、市井に生きた一人の生涯", W / 2, 244);
    ctx.textAlign = "left";

    // 落款印
    ctx.save();
    ctx.translate(W - 168, 138);
    ctx.rotate(-5 * Math.PI / 180);
    ctx.strokeStyle = SEAL;
    ctx.lineWidth = 4;
    ctx.strokeRect(-42, -42, 84, 84);
    ctx.fillStyle = SEAL;
    ctx.font = `700 44px ${MINCHO}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("完", 0, 4);
    ctx.restore();
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    const wrap = (text, maxW) => {
      const rows = [];
      let cur = "";
      for (const ch of String(text)) {
        if (cur && ctx.measureText(cur + ch).width > maxW) {
          rows.push(cur);
          cur = ch;
        } else {
          cur += ch;
        }
      }
      if (cur) rows.push(cur);
      return rows;
    };
    const drawWrapped = (text, x, y, maxW, lineH) => {
      for (const row of wrap(text, maxW)) {
        ctx.fillText(row, x, y);
        y += lineH;
      }
      return y;
    };

    let y = 330;
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, y - 40);
    ctx.lineTo(W - M, y - 40);
    ctx.stroke();

    // 生まれ年・土地・享年
    ctx.fillStyle = SUMI;
    ctx.font = `400 34px ${MINCHO}`;
    y = drawWrapped(`${s.birthYear}年　${landName}に生まれ、享年${s.age}`, M, y, WID, 46);

    // 称号
    y += 34;
    ctx.font = `700 30px ${MINCHO}`;
    const tw = ctx.measureText(s.title).width;
    const badgeW = Math.min(tw + 44, WID);
    const badgeH = 56;
    ctx.fillStyle = DARK;
    ctx.fillRect(M, y, badgeW, badgeH);
    ctx.fillStyle = "#fdfbf7";
    ctx.fillText(s.title, M + 22, y + 39);
    y += badgeH;

    // 結末の題と文
    y += 62;
    ctx.fillStyle = SUMI;
    ctx.font = `700 44px ${MINCHO}`;
    y = drawWrapped(ending.name, M, y, WID, 54) + 14;
    ctx.fillStyle = MUTED;
    ctx.font = `400 28px ${MINCHO}`;
    y = drawWrapped(ending.text, M, y, WID, 42);

    // 区切り
    y += 26;
    ctx.strokeStyle = DARK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();

    // 年代記
    y += 62;
    ctx.fillStyle = SUMI;
    ctx.font = `700 34px ${MINCHO}`;
    ctx.fillText("年代記", M, y);
    y += 50;

    const NUMS = ["一、", "二、", "三、", "四、", "五、"];
    ctx.font = `400 28px ${MINCHO}`;
    for (let i = 0; i < s.chronicle.length; i++) {
      if (y > H - 140) break;
      const prefix = NUMS[i] || "・";
      const pw = ctx.measureText(prefix).width;
      ctx.fillStyle = MUTED;
      ctx.fillText(prefix, M, y);
      ctx.fillStyle = SUMI;
      let rowY = y;
      const rows = wrap(s.chronicle[i].text, WID - pw);
      rows.forEach((row, ri) => {
        ctx.fillText(row, M + (ri === 0 ? pw : pw), rowY);
        rowY += 40;
      });
      y = rowY + 8;
    }

    // 落款代わりの小書き
    ctx.fillStyle = MUTED;
    ctx.font = `400 22px ${MINCHO}`;
    ctx.textAlign = "center";
    ctx.fillText(`seed ${s.seed}`, W / 2, H - 96);
    ctx.textAlign = "left";

    return new Promise(resolve => {
      canvas.toBlob(blob => resolve(blob), "image/png");
    });
  }

  async saveImage() {
    if (!this.state) return;
    const blob = await this.renderChronicleBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nanimonaki-${this.state.seed}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  async shareCard() {
    if (!this.state || !this.canShareFiles()) return;
    try {
      const blob = await this.renderChronicleBlob();
      const file = new File([blob], `nanimonaki-${this.state.seed}.png`, { type: "image/png" });
      await navigator.share({
        files: [file],
        url: this.buildShareUrl(),
        text: "名もなき一生"
      });
    } catch (e) {
      // 共有を中断した場合などは何もしない
    }
  }

  async copyShareUrl() {
    if (!this.state) return;
    const url = this.buildShareUrl();
    const feedback = document.getElementById("copy-feedback");
    const box = document.getElementById("share-url-box");
    const input = document.getElementById("share-url-input");
    let copied = false;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch (e) {
      copied = false;
    }

    if (copied) {
      box.classList.add("hidden");
      feedback.classList.remove("hidden");
      return;
    }

    // クリップボードが使えないときはURLを選択できる形で見せる
    box.classList.remove("hidden");
    input.value = url;
    try {
      input.focus();
      input.select();
      if (document.execCommand && document.execCommand("copy")) {
        copied = true;
        feedback.classList.remove("hidden");
      }
    } catch (e) {
      copied = false;
    }
  }

  replaySameOrigin() {
    this.startWithNewLife({
      seed: this.state.seed,
      landMode: this.state.landMode,
      landId: this.state.landId
    });
  }

  resetToStart() {
    this.stopLoop();
    this.scenes.decision.stop();
    this.state = null;
    this.paused = false;
    this.speedMultiplier = 1;
    this.speed = this.baseSpeed;
    this.clearDeltas();
    this.setSceneCaption("");
    this.updatePauseButton();
    this.refreshSpeedButtons();
    this.landPanel.classList.add("hidden");
    const newUrl = window.location.pathname + (this.urlSpeed ? `?speed=${this.urlSpeed}` : "");
    window.history.replaceState(null, "", newUrl);
    this.showScreen("start");
  }
}

// 起動
window.addEventListener("DOMContentLoaded", () => {
  new GameApp();
});