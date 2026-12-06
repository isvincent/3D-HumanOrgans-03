// 使用 Tone.js 建構擬真臨床生理與實驗室互動音訊系統
// 包含：雙相心音 (Lub-Dub S1/S2)、隨血氧 SpO2 音高變化的 ICU 脈搏提示音、肺呼吸氣流濾波音與 UI 醫療回饋音

import * as Tone from 'tone';

export class BioAudioEngine {
  constructor() {
    this.enabled = false;
    this.initialized = false;
    this.heartSynth = null;
    this.monitorBeep = null;
    this.uiSynth = null;
    this.breathNoise = null;
    this.breathFilter = null;
    this.breathGain = null;
  }

  async toggle() {
    if (!this.initialized) {
      await Tone.start();
      this._buildAudioGraph();
      this.initialized = true;
    }
    this.enabled = !this.enabled;
    if (this.breathGain) {
      this.breathGain.gain.rampTo(this.enabled ? 0.045 : 0.0, 0.25);
    }
    if (this.enabled) {
      this.playInteractionChime('enable');
    }
    return this.enabled;
  }

  _buildAudioGraph() {
    // 1. 心臟胸腔聽診低頻共鳴合成器 (Lub-Dub)
    this.heartSynth = new Tone.MembraneSynth({
      pitchDecay: 0.045,
      octaves: 2.2,
      oscillator: { type: 'sine' },
      envelope: {
        attack: 0.008,
        decay: 0.14,
        sustain: 0.0,
        release: 0.08
      },
      volume: -9
    }).toDestination();

    // 2. 手術室生理監視器脈搏音（音高映射血氧飽和度 SpO2）
    this.monitorBeep = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: {
        attack: 0.004,
        decay: 0.065,
        sustain: 0.0,
        release: 0.04
      },
      volume: -21
    }).toDestination();

    // 3. 肺部呼吸氣流粉紅噪音 + 動態帶通濾波
    this.breathGain = new Tone.Gain(0.0).toDestination();
    this.breathFilter = new Tone.Filter({
      type: 'bandpass',
      frequency: 420,
      Q: 2.2
    }).connect(this.breathGain);

    this.breathNoise = new Tone.Noise('pink').connect(this.breathFilter);
    this.breathNoise.start();

    // 4. 點擊器官、人物對話與儀器按鈕互動音效
    this.uiSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: {
        attack: 0.005,
        decay: 0.12,
        sustain: 0.02,
        release: 0.15
      },
      volume: -16
    }).toDestination();
  }

  // 由 PhysiologyEngine 心跳週期即時觸發
  triggerHeartCycleSound(phaseType, physioState) {
    if (!this.enabled || !this.initialized) return;
    const now = Tone.now();

    if (phaseType === 'S1') {
      // S1 第一心音（較低沉飽滿 Lub）
      this.heartSynth.triggerAttackRelease('C2', '16n', now, 0.75);

      // ICU 監護儀 R 波短促提示音：依真實醫療規範，SpO2 越高音高越高 (約 520Hz ~ 880Hz)
      const spo2Ratio = Math.max(0, Math.min(1, (physioState.spo2 - 82) / 18));
      const freq = 440 + spo2Ratio * 380;
      this.monitorBeep.triggerAttackRelease(freq, 0.045, now + 0.01, 0.45);
    } else if (phaseType === 'S2') {
      // S2 第二心音（主動脈瓣閉合，音高略高且較短促 Dub）
      this.heartSynth.triggerAttackRelease('E2', '32n', now, 0.55);
    }
  }

  // 每幀根據肺部呼吸相位微調氣流濾波頻率與音量
  updateRespirationAudio(respWaveValue) {
    if (!this.enabled || !this.initialized || !this.breathFilter) return;
    const targetFreq = 320 + respWaveValue * 520;
    this.breathFilter.frequency.value = targetFreq;
  }

  playInteractionChime(kind = 'select') {
    if (!this.enabled || !this.initialized || !this.uiSynth) return;
    const now = Tone.now();
    if (kind === 'enable') {
      this.uiSynth.triggerAttackRelease(['C5', 'G5'], 0.1, now);
    } else if (kind === 'character') {
      this.uiSynth.triggerAttackRelease('E5', 0.07, now);
      this.uiSynth.triggerAttackRelease('A5', 0.09, now + 0.06);
    } else if (kind === 'experiment') {
      this.uiSynth.triggerAttackRelease(['D5', 'F#5', 'A5'], 0.12, now);
    } else if (kind === 'panorama') {
      this.uiSynth.triggerAttackRelease('G5', 0.07, now);
      this.uiSynth.triggerAttackRelease('C5', 0.1, now + 0.06);
    } else {
      this.uiSynth.triggerAttackRelease('F5', 0.06, now);
    }
  }
}
