// 參考 CellML / Physiome Model Repository / Pulse Physiology Engine 概念之全身耦合生理模擬引擎
// 即時計算心血管、呼吸氣體交換、腦電、肝門靜脈、胃腸蠕動與腎絲球過濾動力學，並合成臨床標準波形

export const SCENARIO_PRESETS = {
  rest: {
    name: '靜息常態',
    hr: 72,
    sv: 71, // mL/beat
    svr: 1.0, // 相對周邊阻力
    rr: 15,
    vt: 510, // mL
    spo2: 98.4,
    eegHz: 10.5, // Alpha 波主導
    portalFlow: 1.15, // L/min
    peristalsis: 3.0, // 次/分
    gfrBase: 118 // mL/min
  },
  exercise: {
    name: '有氧運動',
    hr: 138,
    sv: 104,
    svr: 0.68, // 骨骼肌血管舒張降低阻力，但心輸出量大幅增加使收縮壓上升
    rr: 32,
    vt: 1380,
    spo2: 97.6,
    eegHz: 21.5, // Beta 波活躍
    portalFlow: 0.78, // 血液重新分配至骨骼肌與心肺
    peristalsis: 1.8,
    gfrBase: 96
  },
  deep_breath: {
    name: '深呼吸訓練',
    hr: 61, // 副交感迷走神經張力提高
    sv: 76,
    svr: 0.94,
    rr: 7.5,
    vt: 1180,
    spo2: 99.6,
    eegHz: 8.4, // 放鬆 Alpha/Theta 邊界
    portalFlow: 1.22,
    peristalsis: 3.4,
    gfrBase: 121
  },
  digestion: {
    name: '餐後消化',
    hr: 82,
    sv: 74,
    svr: 0.91, // 內臟血管床舒張充血
    rr: 16,
    vt: 530,
    spo2: 98.2,
    eegHz: 9.2,
    portalFlow: 1.88, // 肝門靜脈吸收血流大幅提升
    peristalsis: 5.8, // 胃腸平滑肌強烈蠕動
    gfrBase: 125
  },
  hypoxia: {
    name: '高原缺氧',
    hr: 106, // 頸動脈體化學受器反射代償
    sv: 79,
    svr: 1.16,
    rr: 25, // 過度換氣代償
    vt: 790,
    spo2: 88.6,
    eegHz: 14.8,
    portalFlow: 0.95,
    peristalsis: 2.4,
    gfrBase: 108
  }
};

export class PhysiologyEngine {
  constructor() {
    this.currentScenario = 'rest';
    this.simTime = 0;

    // 連續相位變數（避免心率或呼吸率改變時動畫跳針）
    this.cardiacPhase = 0; // 0.0 ~ 1.0 (0 為 R 波峰值心室收縮起點)
    this.respPhase = 0; // 0.0 ~ 1.0
    this.gastricPhase = 0; // 0.0 ~ 1.0

    // 目前平滑生理數值
    this.state = {
      hr: 72,
      sv: 71,
      co: 5.1, // L/min
      svr: 1.0,
      sbp: 118,
      dbp: 76,
      map: 90,
      rr: 15,
      vt: 510,
      spo2: 98.4,
      eegHz: 10.5,
      portalFlow: 1.15,
      peristalsis: 3.0,
      gfr: 118
    };

    // 暫態器官實驗刺激加成（隨時間指數衰減回基準）
    this.modifiers = {
      hrBoost: 0,
      svBoost: 0,
      vtBoost: 0,
      eegBoost: 0,
      portalBoost: 0,
      peristalsisBoost: 0,
      gfrBoost: 0
    };

    // 用於繪製右側監視器與 3D 空間螢幕的歷史波形環形緩衝區
    this.historyLength = 220;
    this.ecgHistory = new Array(this.historyLength).fill(0);
    this.abpHistory = new Array(this.historyLength).fill(85);
    this.respHistory = new Array(this.historyLength).fill(0);
    this.eegHistory = new Array(this.historyLength).fill(0);
    this.sampleAccum = 0;

    // 心音觸發回呼（供 Tone.js 同步發聲）
    this.onHeartSound = null;
    this._s1FiredInCycle = false;
    this._s2FiredInCycle = false;
  }

  setScenario(key) {
    if (SCENARIO_PRESETS[key]) {
      this.currentScenario = key;
    }
  }

  triggerExperiment(expId) {
    switch (expId) {
      case 'adrenaline_surge':
        this.modifiers.hrBoost = 42;
        this.modifiers.svBoost = 24;
        break;
      case 'vital_capacity_breath':
        this.modifiers.vtBoost = 760;
        break;
      case 'cognitive_burst':
        this.modifiers.eegBoost = 18;
        this.modifiers.hrBoost += 10;
        break;
      case 'bile_metabolism':
        this.modifiers.portalBoost = 0.85;
        break;
      case 'gastric_peristalsis':
        this.modifiers.peristalsisBoost = 3.6;
        this.modifiers.portalBoost = 0.45;
        break;
      case 'nutrient_absorption':
        this.modifiers.peristalsisBoost = 2.8;
        this.modifiers.portalBoost = 0.72;
        break;
      case 'renal_diuresis':
        this.modifiers.gfrBoost = 34;
        break;
      default:
        break;
    }
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.08);
    this.simTime += clampedDt;

    // 實驗暫態刺激平滑衰減（半衰期約 8 秒）
    const decay = Math.exp(-clampedDt * 0.14);
    for (const k of Object.keys(this.modifiers)) {
      this.modifiers[k] *= decay;
      if (Math.abs(this.modifiers[k]) < 0.01) this.modifiers[k] = 0;
    }

    const target = SCENARIO_PRESETS[this.currentScenario];
    const lerpRate = 1 - Math.exp(-clampedDt * 1.8);

    // 計算呼吸性竇性心律不整 (RSA)：吸氣時心率微升，呼氣時微降，更貼近真實人體生理
    const rsaMod = Math.sin(this.respPhase * Math.PI * 2) * 2.2;

    const targetHr = target.hr + this.modifiers.hrBoost + rsaMod;
    const targetSv = target.sv + this.modifiers.svBoost;
    const targetRr = target.rr;
    const targetVt = target.vt + this.modifiers.vtBoost;
    const targetSpo2 = Math.min(99.9, target.spo2 + (this.modifiers.vtBoost > 100 ? 0.8 : 0));
    const targetEeg = target.eegHz + this.modifiers.eegBoost;
    const targetPortal = target.portalFlow + this.modifiers.portalBoost;
    const targetPeristalsis = target.peristalsis + this.modifiers.peristalsisBoost;

    this.state.hr += (targetHr - this.state.hr) * lerpRate;
    this.state.sv += (targetSv - this.state.sv) * lerpRate;
    this.state.svr += (target.svr - this.state.svr) * lerpRate;
    this.state.rr += (targetRr - this.state.rr) * lerpRate;
    this.state.vt += (targetVt - this.state.vt) * lerpRate;
    this.state.spo2 += (targetSpo2 - this.state.spo2) * lerpRate;
    this.state.eegHz += (targetEeg - this.state.eegHz) * lerpRate;
    this.state.portalFlow += (targetPortal - this.state.portalFlow) * lerpRate;
    this.state.peristalsis += (targetPeristalsis - this.state.peristalsis) * lerpRate;

    // Windkessel 耦合計算：心輸出量 CO (L/min) = HR * SV / 1000
    this.state.co = (this.state.hr * this.state.sv) / 1000;

    // 平均動脈壓 MAP 與收縮壓/舒張壓耦合演算（符合運動生理學：心搏量增加拉開脈壓，血管舒張穩定舒張壓）
    const dbpTarget = 76 * Math.pow(this.state.svr, 0.42) + (this.state.hr - 72) * 0.16;
    const pulsePressure = 42 * (this.state.sv / 71) * (1 + (this.state.co - 5.1) * 0.055);
    this.state.dbp = Math.round(Math.max(52, Math.min(105, dbpTarget)));
    this.state.sbp = Math.round(Math.max(88, Math.min(195, this.state.dbp + pulsePressure)));
    this.state.map = Math.round(this.state.dbp + (this.state.sbp - this.state.dbp) / 3);

    // 腎絲球過濾率受腎自體調節與 MAP 微幅耦合 + 水合實驗影響
    const autoregFactor = 1 + (this.state.map - 90) * 0.0025;
    const targetGfr = target.gfrBase * autoregFactor + this.modifiers.gfrBoost;
    this.state.gfr += (targetGfr - this.state.gfr) * lerpRate;

    // 推進連續生理相位
    const prevCardiac = this.cardiacPhase;
    this.cardiacPhase = (this.cardiacPhase + (this.state.hr / 60) * clampedDt) % 1.0;
    if (this.cardiacPhase < prevCardiac) {
      this._s1FiredInCycle = false;
      this._s2FiredInCycle = false;
    }

    // 觸發 S1 第一心音（心室收縮初，相位 ~0.04）與 S2 第二心音（主動脈瓣閉合，相位 ~0.38）
    if (!this._s1FiredInCycle && this.cardiacPhase >= 0.03) {
      this._s1FiredInCycle = true;
      if (this.onHeartSound) this.onHeartSound('S1', this.state);
    }
    if (!this._s2FiredInCycle && this.cardiacPhase >= 0.37) {
      this._s2FiredInCycle = true;
      if (this.onHeartSound) this.onHeartSound('S2', this.state);
    }

    this.respPhase = (this.respPhase + (this.state.rr / 60) * clampedDt) % 1.0;
    this.gastricPhase = (this.gastricPhase + (this.state.peristalsis / 60) * clampedDt) % 1.0;

    // 以固定約 60Hz 取樣寫入監視器歷史波形緩衝區
    this.sampleAccum += clampedDt;
    while (this.sampleAccum >= 1 / 60) {
      this.sampleAccum -= 1 / 60;
      this.ecgHistory.shift();
      this.ecgHistory.push(this.computeECG(this.cardiacPhase));

      this.abpHistory.shift();
      this.abpHistory.push(this.computeABP(this.cardiacPhase));

      this.respHistory.shift();
      this.respHistory.push(this.computeRespWave(this.respPhase));

      this.eegHistory.shift();
      this.eegHistory.push(this.computeEEG(this.simTime, this.state.eegHz));
    }
  }

  // 合成標準 Lead II 心電圖（高斯疊加模型：P 波、Q 波、R 尖峰、S 波、T 波）
  computeECG(phase) {
    const gauss = (x, mu, sigma, amp) => {
      const d = (x - mu) / sigma;
      return amp * Math.exp(-0.5 * d * d);
    };
    // 將相位平移使 P 波在 0.16，R 波在 0.30，T 波在 0.56（或對應 cardiacPhase 0 為收縮起點）
    const p = (phase + 0.3) % 1.0;
    const pWave = gauss(p, 0.16, 0.028, 0.18);
    const qWave = gauss(p, 0.268, 0.01, -0.14);
    const rWave = gauss(p, 0.3, 0.012, 1.05);
    const sWave = gauss(p, 0.332, 0.012, -0.24);
    const tWave = gauss(p, 0.56, 0.048, 0.32);
    return pWave + qWave + rWave + sWave + tWave;
  }

  // 合成具重搏切跡（Dicrotic Notch）之真實動脈壓力波 (mmHg)
  computeABP(phase) {
    const p = phase;
    let norm = 0;
    if (p < 0.16) {
      // 快速射血上升期
      norm = Math.sin((p / 0.16) * (Math.PI / 2));
    } else if (p < 0.36) {
      // 收縮晚期下降至重搏切跡
      const t = (p - 0.16) / 0.2;
      norm = 1.0 - 0.45 * t;
    } else if (p < 0.44) {
      // 主動脈瓣閉合反彈波（重搏波 Dicrotic Wave）
      const t = (p - 0.36) / 0.08;
      norm = 0.55 + 0.12 * Math.sin(t * Math.PI);
    } else {
      // 舒張期指數衰減（Windkessel 彈性回縮）
      const t = (p - 0.44) / 0.56;
      norm = 0.55 * Math.exp(-2.3 * t);
    }
    return this.state.dbp + norm * (this.state.sbp - this.state.dbp);
  }

  // 合成非對稱生理呼吸容積波（吸氣約佔 40%，呼氣彈性回縮約佔 60%）
  computeRespWave(phase) {
    let val = 0;
    if (phase < 0.42) {
      const t = phase / 0.42;
      val = 0.5 - 0.5 * Math.cos(t * Math.PI);
    } else {
      const t = (phase - 0.42) / 0.58;
      val = Math.pow(1 - t, 1.45);
    }
    return val * (this.state.vt / 1200);
  }

  // 合成多頻段腦電波（EEG）
  computeEEG(t, domHz) {
    return (
      0.55 * Math.sin(t * domHz * Math.PI * 2) +
      0.28 * Math.sin(t * (domHz * 1.73) * Math.PI * 2 + 1.1) +
      0.17 * Math.cos(t * (domHz * 0.53) * Math.PI * 2)
    );
  }
}
