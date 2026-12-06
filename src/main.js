// 主程式入口：整合 Three.js 3D 場景、GSAP 鏡頭動畫、OrbitControls 桌面與觸控手勢、Tone.js 生理音訊與互動教學儀表板

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

import { ORGANS_DATA, CHARACTERS_DATA, EQUIPMENT_DATA } from './data/educationalContent.js';
import { PhysiologyEngine, SCENARIO_PRESETS } from './simulation/PhysiologyEngine.js';
import { BioAudioEngine } from './audio/BioAudioEngine.js';
import { HumanBodyBuilder } from './scene/HumanBodyBuilder.js';
import { ObservatoryWorldBuilder } from './scene/ObservatoryWorldBuilder.js';

// 預設全景與建築快速導覽鏡頭座標
const CAMERA_PRESETS = {
  panorama: {
    pos: [1.85, 4.35, 9.15],
    target: [0.0, 2.55, 0.0],
    toast: '已回到實驗艙全景視角'
  },
  torso_front: {
    pos: [0.0, 3.25, 3.25],
    target: [0.0, 3.05, 0.05],
    toast: '已切換至人體胸腹腔正視教學視角'
  },
  deck_upper: {
    pos: [3.85, 5.45, 3.15],
    target: [0.25, 4.45, 0.1],
    toast: '已移動至三樓神經科學觀測天橋'
  },
  monitor_wall: {
    pos: [0.0, 3.35, -1.85],
    target: [0.0, 3.35, -5.85],
    toast: '已面向後方全身生理耦合總覽顯示器牆'
  }
};

class BioObservatoryApp {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.labelsLayer = document.getElementById('labels-layer');
    this.physio = new PhysiologyEngine();
    this.audio = new BioAudioEngine();

    this.activeTab = 'organs'; // 'organs' | 'characters' | 'equipment'
    this.selectedEntity = { type: 'overview', id: null };
    this.labelsVisible = true;
    this.labelElements = [];
    this.toastTimer = null;

    this._setBootProgress(35, '建立 WebGL 光學場景與多源醫療照明…');
    this._initThree();

    this._setBootProgress(65, '生成半透明人體解剖骨架與七大動態器官…');
    this.humanBuilder = new HumanBodyBuilder(this.scene);

    this._setBootProgress(85, '建構多層觀測艙建築、動態設備與醫療專家角色…');
    this.worldBuilder = new ObservatoryWorldBuilder(this.scene);

    // 串接心跳週期與 Tone.js 心音/監護儀脈搏音
    this.physio.onHeartSound = (phaseType, state) => {
      this.audio.triggerHeartCycleSound(phaseType, state);
    };

    this._initSpatialLabels();
    this._initUIEvents();
    this._initPWA();
    this._renderNavList();
    this._renderOverviewInspector();

    this._setBootProgress(100, '系統就緒，歡迎進入人體生理觀測中心！');
    setTimeout(() => {
      const boot = document.getElementById('boot-overlay');
      if (boot) boot.classList.add('fade-out');
    }, 320);

    this.clock = new THREE.Clock();
    this._uiRefreshAccum = 0;
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _setBootProgress(pct, msg) {
    const bar = document.getElementById('boot-progress-bar');
    const st = document.getElementById('boot-status');
    if (bar) bar.style.width = `${pct}%`;
    if (st) st.textContent = msg;
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x071019);
    this.scene.fog = new THREE.FogExp2(0x071019, 0.032);

    const w = window.innerWidth;
    const h = window.innerHeight;
    const initAspect = w / h;
    this.camera = new THREE.PerspectiveCamera(initAspect < 0.8 ? 50 : 45, initAspect, 0.1, 65);
    const initCamPos = this._getResponsiveCameraPos(
      CAMERA_PRESETS.panorama.pos,
      CAMERA_PRESETS.panorama.target
    );
    this.camera.position.set(...initCamPos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    // OrbitControls：完整支援桌面拖曳旋轉、滾輪縮放、右鍵平移；手機單指旋轉、雙指縮放
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...CAMERA_PRESETS.panorama.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.zoomSpeed = 0.95;
    this.controls.rotateSpeed = 0.78;
    this.controls.minDistance = 1.05;
    this.controls.maxDistance = 14.2;
    this.controls.maxPolarAngle = Math.PI * 0.492;

    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN
    };
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };

    // 多層次醫療手術無影照明與輪廓補光
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.95);
    this.scene.add(hemiLight);

    const surgicalTopLight = new THREE.DirectionalLight(0xf8fafc, 1.85);
    surgicalTopLight.position.set(1.8, 7.5, 4.2);
    this.scene.add(surgicalTopLight);

    const rimCyanLight = new THREE.DirectionalLight(0x38bdf8, 1.05);
    rimCyanLight.position.set(-4.5, 4.2, -3.8);
    this.scene.add(rimCyanLight);

    const warmOrganFill = new THREE.PointLight(0xfda4af, 0.95, 6.5);
    warmOrganFill.position.set(0.0, 3.2, 1.45);
    this.scene.add(warmOrganFill);

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    window.addEventListener('resize', () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      const aspect = nw / nh;
      this.camera.fov = aspect < 0.8 ? 50 : 45;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
    });
  }

  // 依據螢幕長寬比（特別針對直立手機窄螢幕）自動補償鏡頭距離，避免左右裁切
  _getResponsiveCameraPos(posArr, targetArr) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (aspect >= 0.88) return posArr;
    const scale = Math.min(1.45, Math.max(1.0, 0.9 / Math.max(0.42, aspect)) * 0.76 + 0.24);
    const dx = (posArr[0] - targetArr[0]) * scale;
    const dy = (posArr[1] - targetArr[1]) * (1 + (scale - 1) * 0.35);
    const dz = (posArr[2] - targetArr[2]) * scale;
    return [targetArr[0] + dx, targetArr[1] + dy, targetArr[2] + dz];
  }

  // 註冊 PWA Service Worker、安裝提示與離線狀態偵測
  _initPWA() {
    this.deferredInstallPrompt = null;
    const installBtn = document.getElementById('btn-pwa-install');
    const offlineBadge = document.getElementById('offline-badge');

    const syncNetworkBadge = () => {
      const isOffline = !navigator.onLine;
      offlineBadge?.classList.toggle('hidden', !isOffline);
    };
    syncNetworkBadge();

    window.addEventListener('offline', () => {
      syncNetworkBadge();
      this.showToast('目前已切換為離線模式，由 PWA 快取持續提供教學功能');
    });
    window.addEventListener('online', () => {
      syncNetworkBadge();
      this.showToast('網路連線已恢復');
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      installBtn?.classList.remove('hidden');
    });

    installBtn?.addEventListener('click', async () => {
      if (!this.deferredInstallPrompt) return;
      this.deferredInstallPrompt.prompt();
      const { outcome } = await this.deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') {
        installBtn.classList.add('hidden');
        this.showToast('感謝安裝「人體生理觀測中心」應用程式！');
      }
      this.deferredInstallPrompt = null;
    });

    window.addEventListener('appinstalled', () => {
      installBtn?.classList.add('hidden');
      this.deferredInstallPrompt = null;
    });

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js')
          .then((reg) => reg.update())
          .catch((err) => {
            console.warn('Service Worker 註冊略過:', err);
          });
      });
    }
  }

  // 建立 3D 空間懸浮標籤（器官、人物、設備皆可一鍵點選）
  _initSpatialLabels() {
    const createTag = (type, id, text, getWorldPosFn) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `spatial-label type-${type}`;
      el.innerHTML = `<span class="dot"></span><span>${text}</span>`;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectEntity(type, id);
      });
      this.labelsLayer.appendChild(el);
      this.labelElements.push({ type, id, el, getWorldPosFn });
    };

    for (const org of ORGANS_DATA) {
      createTag('organ', org.id, org.name.split('與')[0], () =>
        this.humanBuilder.getOrganWorldAnchor(org.id, org.anchorOffset)
      );
    }

    for (const ch of CHARACTERS_DATA) {
      createTag('character', ch.id, ch.name, () =>
        this.worldBuilder.getCharacterWorldAnchor(ch.id)
      );
    }

    for (const eq of EQUIPMENT_DATA) {
      createTag('equipment', eq.id, eq.name, () =>
        this.worldBuilder.getEquipmentWorldAnchor(eq.id)
      );
    }
  }

  _initUIEvents() {
    // 1. 3D 畫布精準點擊拾取（濾除拖曳旋轉手勢，避免誤觸）
    let downX = 0;
    let downY = 0;
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    dom.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = dom.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const targets = [
        ...this.humanBuilder.interactiveMeshes,
        ...this.worldBuilder.interactiveMeshes
      ];
      const hits = this.raycaster.intersectObjects(targets, false);
      dom.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    });

    dom.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // 超過 6px 視為旋轉或平移拖曳

      const rect = dom.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);

      // 優先檢測器官（避免半透明外殼阻擋，外殼本來就未加入 interactiveMeshes）
      const allInteractive = [
        ...this.humanBuilder.interactiveMeshes,
        ...this.worldBuilder.interactiveMeshes
      ];
      const hits = this.raycaster.intersectObjects(allInteractive, false);
      if (hits.length > 0) {
        const { interactType, entityId } = hits[0].object.userData;
        if (interactType && entityId) {
          this.selectEntity(interactType, entityId);
        }
      } else if (window.innerWidth <= 860) {
        // 手機端點擊 3D 空白背景時自動收合底部抽屜，擴大觀看視野
        this._closeMobileDrawers();
      }
    });

    // 2. 回到全景按鈕（桌面頂部 + 手機底部雙按鈕同步）
    const triggerPanorama = () => {
      this.resetToPanorama();
    };
    document.getElementById('btn-panorama')?.addEventListener('click', triggerPanorama);
    document.getElementById('btn-panorama-mobile')?.addEventListener('click', () => {
      this._closeMobileDrawers();
      triggerPanorama();
    });

    // 3. 全身生理情境切換列
    document.getElementById('scenario-buttons')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-scenario]');
      if (!btn) return;
      const scKey = btn.dataset.scenario;
      this.activateScenario(scKey);
    });

    // 4. 體表與骨骼透視滑桿（桌面與行動端雙向同步）
    const opacitySlider = document.getElementById('shell-opacity');
    const opacitySliderMobile = document.getElementById('shell-opacity-mobile');
    const onOpacityInput = (val) => {
      const num = Number(val);
      this.humanBuilder.setShellOpacity(num);
      if (opacitySlider && Number(opacitySlider.value) !== num) opacitySlider.value = String(num);
      if (opacitySliderMobile && Number(opacitySliderMobile.value) !== num) {
        opacitySliderMobile.value = String(num);
      }
    };
    opacitySlider?.addEventListener('input', (e) => onOpacityInput(e.target.value));
    opacitySliderMobile?.addEventListener('input', (e) => onOpacityInput(e.target.value));

    // 5. 環形斷層雷射掃描開關
    const btnScanner = document.getElementById('btn-scanner');
    btnScanner?.addEventListener('click', () => {
      const running = this.worldBuilder.toggleEquipmentRun('orbital_scanner');
      btnScanner.classList.toggle('active', running);
      this.audio.playInteractionChime('select');
      this.showToast(running ? '環形斷層雷射掃描儀已啟動' : '環形斷層雷射掃描儀已暫停');
      if (this.activeTab === 'equipment') this._renderNavList();
      if (this.selectedEntity.type === 'equipment' && this.selectedEntity.id === 'orbital_scanner') {
        this._renderEquipmentInspector('orbital_scanner');
      }
    });

    // 6. 3D 空間標籤開關
    const btnLabels = document.getElementById('btn-labels');
    btnLabels?.addEventListener('click', () => {
      this.labelsVisible = !this.labelsVisible;
      btnLabels.classList.toggle('active', this.labelsVisible);
      this.labelsLayer.style.display = this.labelsVisible ? 'block' : 'none';
      this.audio.playInteractionChime('select');
    });

    // 7. Tone.js 生理音訊開關
    const btnAudio = document.getElementById('btn-audio');
    const audioLabel = document.getElementById('audio-label');
    btnAudio?.addEventListener('click', async () => {
      const active = await this.audio.toggle();
      btnAudio.classList.toggle('active', active);
      if (audioLabel) audioLabel.textContent = active ? '音效運轉中' : '開啟音效';
      this.showToast(
        active
          ? '已啟動 Tone.js 雙相心音（Lub-Dub）、呼吸音與血氧脈搏監護音'
          : '已將生理與醫療監護音訊設為靜音'
      );
    });

    // 8. 左側三個目錄分頁切換
    document.querySelectorAll('.dock-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        document.querySelectorAll('.dock-tab').forEach((b) => b.classList.remove('active'));
        tabBtn.classList.add('active');
        this.activeTab = tabBtn.dataset.tab;
        this._renderNavList();
        this.audio.playInteractionChime('select');
      });
    });

    // 9. 建築視角快速切換按鈕
    document.querySelectorAll('[data-cam]').forEach((camBtn) => {
      camBtn.addEventListener('click', () => {
        const key = camBtn.dataset.cam;
        const preset = CAMERA_PRESETS[key];
        if (!preset) return;
        this.flyCameraTo(preset.pos, preset.target);
        this.audio.playInteractionChime('panorama');
        this.showToast(preset.toast);
        this._closeMobileDrawers();
      });
    });

    // 10. 手機版底部抽屜切換與收合按鈕
    document.querySelectorAll('[data-close-drawer]').forEach((closeBtn) => {
      closeBtn.addEventListener('click', () => this._closeMobileDrawers());
    });

    document.querySelectorAll('[data-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const side = btn.dataset.drawer;
        const leftDock = document.getElementById('left-dock');
        const rightDock = document.getElementById('right-dock');
        const isLeft = side === 'left';
        const targetDock = isLeft ? leftDock : rightDock;
        const otherDock = isLeft ? rightDock : leftDock;

        const willOpen = !targetDock.classList.contains('drawer-open');
        otherDock.classList.remove('drawer-open');
        targetDock.classList.toggle('drawer-open', willOpen);

        document.querySelectorAll('[data-drawer]').forEach((b) => b.classList.remove('active'));
        if (willOpen) btn.classList.add('active');
      });
    });
  }

  _closeMobileDrawers() {
    document.getElementById('left-dock')?.classList.remove('drawer-open');
    document.getElementById('right-dock')?.classList.remove('drawer-open');
    document.querySelectorAll('[data-drawer]').forEach((b) => b.classList.remove('active'));
  }

  activateScenario(scKey) {
    if (!SCENARIO_PRESETS[scKey]) return;
    this.physio.setScenario(scKey);
    document.querySelectorAll('[data-scenario]').forEach((b) => {
      b.classList.toggle('active', b.dataset.scenario === scKey);
    });
    this.audio.playInteractionChime('experiment');
    this.showToast(`全身生理模擬已切換至「${SCENARIO_PRESETS[scKey].name}」`);
  }

  // GSAP 平滑飛越鏡頭與觀測中心點（自動套用 RWD 窄螢幕視野補償）
  flyCameraTo(posArr, targetArr, duration = 1.05) {
    const responsivePos = this._getResponsiveCameraPos(posArr, targetArr);
    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.controls.target);

    gsap.to(this.camera.position, {
      x: responsivePos[0],
      y: responsivePos[1],
      z: responsivePos[2],
      duration,
      ease: 'power3.inOut'
    });

    gsap.to(this.controls.target, {
      x: targetArr[0],
      y: targetArr[1],
      z: targetArr[2],
      duration,
      ease: 'power3.inOut'
    });
  }

  resetToPanorama() {
    this.selectedEntity = { type: 'overview', id: null };
    this.humanBuilder.setSelectedOrgan(null);
    this.flyCameraTo(CAMERA_PRESETS.panorama.pos, CAMERA_PRESETS.panorama.target, 1.1);
    this._renderNavList();
    this._renderOverviewInspector();
    this.audio.playInteractionChime('panorama');
    this.showToast('鏡頭已重置回觀測中心全景');
  }

  // 統一選取入口：支援選取「器官」、「人物」或「動態設備」
  selectEntity(type, id) {
    this.selectedEntity = { type, id };

    if (type === 'organ') {
      const org = ORGANS_DATA.find((o) => o.id === id);
      if (!org) return;
      this.activeTab = 'organs';
      this._syncTabHighlight();
      this.humanBuilder.setSelectedOrgan(id);
      this.flyCameraTo(org.cameraPos, org.cameraTarget, 0.95);
      this._renderOrganInspector(org);
      this.audio.playInteractionChime('select');
      this.showToast(`聚焦教學器官：${org.name}`);
    } else if (type === 'character') {
      const ch = CHARACTERS_DATA.find((c) => c.id === id);
      if (!ch) return;
      this.activeTab = 'characters';
      this._syncTabHighlight();
      this.humanBuilder.setSelectedOrgan(ch.linkedOrgan);
      this.worldBuilder.triggerCharacterGreeting(id);
      this.flyCameraTo(ch.cameraPos, ch.cameraTarget, 0.95);
      this._renderCharacterInspector(ch);
      this.audio.playInteractionChime('character');
      this.showToast(`與 ${ch.name}（${ch.role}）開始互動對話`);
    } else if (type === 'equipment') {
      const eq = EQUIPMENT_DATA.find((e) => e.id === id);
      if (!eq) return;
      this.activeTab = 'equipment';
      this._syncTabHighlight();
      this.humanBuilder.setSelectedOrgan(null);
      this.flyCameraTo(eq.cameraPos, eq.cameraTarget, 0.95);
      this._renderEquipmentInspector(id);
      this.audio.playInteractionChime('select');
      this.showToast(`檢視實驗室動態設備：${eq.name}`);
    }

    this._renderNavList();

    // 在手機螢幕上點選 3D 模型時，自動彈出右側教學詳情抽屜方便閱讀
    if (window.innerWidth <= 860) {
      const rightDock = document.getElementById('right-dock');
      const leftDock = document.getElementById('left-dock');
      leftDock?.classList.remove('drawer-open');
      rightDock?.classList.add('drawer-open');
      document.querySelectorAll('[data-drawer]').forEach((b) => {
        b.classList.toggle('active', b.dataset.drawer === 'right');
      });
    }
  }

  _syncTabHighlight() {
    document.querySelectorAll('.dock-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === this.activeTab);
    });
  }

  // 渲染左側導覽目錄清單
  _renderNavList() {
    const listEl = document.getElementById('nav-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const s = this.physio.state;

    if (this.activeTab === 'organs') {
      for (const org of ORGANS_DATA) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `nav-item ${
          this.selectedEntity.type === 'organ' && this.selectedEntity.id === org.id ? 'active' : ''
        }`;
        const badgeText = this._getOrganBadgeString(org.badgeKey, s);
        btn.innerHTML = `
          <div class="nav-item-main">
            <span class="nav-item-title">${org.name}</span>
            <span class="nav-item-sub">${org.system}</span>
          </div>
          <span class="nav-item-badge" data-organ-badge="${org.badgeKey}">${badgeText}</span>
        `;
        btn.addEventListener('click', () => this.selectEntity('organ', org.id));
        listEl.appendChild(btn);
      }
    } else if (this.activeTab === 'characters') {
      for (const ch of CHARACTERS_DATA) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `nav-item ${
          this.selectedEntity.type === 'character' && this.selectedEntity.id === ch.id ? 'active' : ''
        }`;
        btn.innerHTML = `
          <div class="nav-item-main">
            <span class="nav-item-title">${ch.name}</span>
            <span class="nav-item-sub">${ch.role}</span>
          </div>
          <span class="nav-item-badge">互動</span>
        `;
        btn.addEventListener('click', () => this.selectEntity('character', ch.id));
        listEl.appendChild(btn);
      }
    } else if (this.activeTab === 'equipment') {
      for (const eq of EQUIPMENT_DATA) {
        const st = this.worldBuilder.equipmentStates.get(eq.id);
        const running = st ? st.running : true;
        const fast = st && st.speedMult > 1.2;
        const badge = !running ? '已暫停' : fast ? '高速運轉' : '運轉中';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `nav-item ${
          this.selectedEntity.type === 'equipment' && this.selectedEntity.id === eq.id ? 'active' : ''
        }`;
        btn.innerHTML = `
          <div class="nav-item-main">
            <span class="nav-item-title">${eq.name}</span>
            <span class="nav-item-sub">${eq.category}</span>
          </div>
          <span class="nav-item-badge">${badge}</span>
        `;
        btn.addEventListener('click', () => this.selectEntity('equipment', eq.id));
        listEl.appendChild(btn);
      }
    }
  }

  _getOrganBadgeString(key, s) {
    switch (key) {
      case 'eeg':
        return `${s.eegHz.toFixed(1)} Hz`;
      case 'hr':
        return `${Math.round(s.hr)} bpm`;
      case 'rr':
        return `${Math.round(s.rr)} /m`;
      case 'portal':
        return `${s.portalFlow.toFixed(2)} L/m`;
      case 'gastric':
        return `${s.peristalsis.toFixed(1)} 波/m`;
      case 'gut':
        return `吸收中`;
      case 'gfr':
        return `${Math.round(s.gfr)} mL/m`;
      default:
        return '';
    }
  }

  // ==================== 右下教學詳情卡渲染 ====================
  _renderOverviewInspector() {
    const card = document.getElementById('inspector-card');
    if (!card) return;
    card.innerHTML = `
      <div class="inspector-badge-row">
        <span class="category-pill">全景教學總覽</span>
        <span class="latin-name">Anatomia & Physiologia</span>
      </div>
      <h2 class="inspector-title">立體人體器官與觀測艙互動指南</h2>
      <p class="inspector-summary">
        本觀測艙結合半透明生物力學人體模型與即時生理耦合引擎。您可以自由旋轉縮放檢視內部七大器官，或點擊艙內的醫療專家與運轉設備進行深度互動。
      </p>
      <div class="teaching-block">
        <h3>快速探索建議</h3>
        <ul>
          <li><strong>點擊七大器官</strong>：觀察心室雙相跳動、肺葉呼吸起伏、胃部平滑肌蠕動波與腎元過濾流，並作答臨床隨堂問題。</li>
          <li><strong>點擊六位醫療專家</strong>：專家將轉向揮手並解說負責系統，可一鍵帶領鏡頭前往對應器官。</li>
          <li><strong>點擊五項動態設備</strong>：操控環形斷層雷射掃描儀、人工心肺灌流機、檢體機械臂、超音波推車與遙測無人機。</li>
        </ul>
      </div>
      <div class="action-btn-group">
        <button type="button" class="exp-btn" data-quick-organ="heart">探索心臟循環教學</button>
        <button type="button" class="exp-btn" data-quick-organ="brain">探索大腦神經教學</button>
        <button type="button" class="exp-btn secondary" data-quick-organ="lungs">探索肺臟氣體交換</button>
        <button type="button" class="exp-btn secondary" data-quick-organ="stomach">探索胃腸消化蠕動</button>
      </div>
    `;

    card.querySelectorAll('[data-quick-organ]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectEntity('organ', btn.dataset.quickOrgan);
      });
    });
  }

  _renderOrganInspector(org) {
    const card = document.getElementById('inspector-card');
    if (!card) return;

    const tagsHtml = org.structures.map((st) => `<span class="struct-tag">${st}</span>`).join('');
    const physioListHtml = org.physiology.map((p) => `<li>${p}</li>`).join('');
    const quizOptionsHtml = org.quiz.options
      .map(
        (opt, idx) =>
          `<button type="button" class="quiz-btn" data-quiz-idx="${idx}">${idx + 1}. ${opt}</button>`
      )
      .join('');

    card.innerHTML = `
      <div class="inspector-badge-row">
        <span class="category-pill">${org.system}</span>
        <span class="latin-name">${org.latin}</span>
      </div>
      <h2 class="inspector-title">${org.name}</h2>
      <p class="inspector-summary">${org.summary}</p>

      <div class="structure-tags" aria-label="主要解剖構造">${tagsHtml}</div>

      <div class="live-organ-metrics" id="live-organ-metrics">
        ${this._buildOrganMetricsHtml(org.id)}
      </div>

      <div class="action-btn-group">
        <button type="button" class="exp-btn" id="btn-organ-exp">${org.experiment.label}</button>
        <button type="button" class="exp-btn secondary" id="btn-organ-back">回到全景視角</button>
      </div>

      <div class="teaching-block">
        <h3>生理運作機制</h3>
        <ul>${physioListHtml}</ul>
      </div>

      <div class="teaching-block">
        <h3>臨床隨堂檢測</h3>
        <p>${org.quiz.question}</p>
        <div class="quiz-options" id="quiz-options">${quizOptionsHtml}</div>
        <div class="quiz-feedback" id="quiz-feedback"></div>
      </div>
    `;

    document.getElementById('btn-organ-exp')?.addEventListener('click', () => {
      this.physio.triggerExperiment(org.experiment.id);
      this.audio.playInteractionChime('experiment');
      this.showToast(org.experiment.toast);
    });

    document.getElementById('btn-organ-back')?.addEventListener('click', () => {
      this.resetToPanorama();
    });

    const quizWrap = document.getElementById('quiz-options');
    const feedbackEl = document.getElementById('quiz-feedback');
    quizWrap?.querySelectorAll('.quiz-btn').forEach((qBtn) => {
      qBtn.addEventListener('click', () => {
        const chosen = Number(qBtn.dataset.quizIdx);
        quizWrap.querySelectorAll('.quiz-btn').forEach((b) => {
          b.classList.remove('correct', 'wrong');
        });
        if (chosen === org.quiz.answerIndex) {
          qBtn.classList.add('correct');
          if (feedbackEl) feedbackEl.textContent = org.quiz.explanation;
          this.audio.playInteractionChime('experiment');
        } else {
          qBtn.classList.add('wrong');
          if (feedbackEl) feedbackEl.textContent = '再想一下！請參考上方的解剖構造與生理運作機制說明。';
          this.audio.playInteractionChime('select');
        }
      });
    });
  }

  _buildOrganMetricsHtml(organId) {
    const s = this.physio.state;
    const pairs = {
      brain: [
        ['皮質主導腦波', `${s.eegHz.toFixed(1)} Hz`],
        ['腦部估算血流', `${(0.75 * (s.co / 5.1)).toFixed(2)} L/min`]
      ],
      heart: [
        ['每搏輸出量 SV', `${Math.round(s.sv)} mL/次`],
        ['心輸出量 CO', `${s.co.toFixed(2)} L/min`]
      ],
      lungs: [
        ['單次潮氣量 VT', `${Math.round(s.vt)} mL`],
        ['每分通氣量 VE', `${((s.rr * s.vt) / 1000).toFixed(1)} L/min`]
      ],
      liver: [
        ['肝門靜脈流量', `${s.portalFlow.toFixed(2)} L/min`],
        ['膽囊排空活性', `${Math.round((s.portalFlow / 1.15) * 100)}%`]
      ],
      stomach: [
        ['胃竇蠕動頻率', `${s.peristalsis.toFixed(1)} 次/分`],
        ['胃腔酸度環境', `pH 1.8`]
      ],
      intestines: [
        ['小腸推進節律', `${(s.peristalsis * 2.8).toFixed(1)} 次/分`],
        ['絨毛門脈吸收流', `${s.portalFlow.toFixed(2)} L/min`]
      ],
      kidneys: [
        ['腎絲球過濾率 eGFR', `${Math.round(s.gfr)} mL/min`],
        ['雙腎總血流量', `${(s.co * 0.22).toFixed(2)} L/min`]
      ]
    }[organId] || [];

    return pairs
      .map(
        ([label, val]) => `
        <div class="metric-cell">
          <div class="metric-label">${label}</div>
          <div class="metric-val">${val}</div>
        </div>
      `
      )
      .join('');
  }

  _renderCharacterInspector(ch) {
    const card = document.getElementById('inspector-card');
    if (!card) return;

    const linkedOrg = ORGANS_DATA.find((o) => o.id === ch.linkedOrgan);

    card.innerHTML = `
      <div class="inspector-badge-row">
        <span class="category-pill">${ch.role}</span>
        <span class="latin-name">${ch.location}</span>
      </div>
      <h2 class="inspector-title">${ch.name}</h2>
      <blockquote class="dialogue-quote">${ch.dialogue}</blockquote>

      <div class="teaching-block">
        <h3>專家負責教學領域</h3>
        <p>專責導覽器官：<strong>${linkedOrg ? linkedOrg.name : ''}</strong>（${
          linkedOrg ? linkedOrg.system : ''
        }）。點擊下方按鈕可跟隨專家鏡頭深入檢視器官解剖細節或直接啟動生理實驗。</p>
      </div>

      <div class="action-btn-group">
        <button type="button" class="exp-btn" id="btn-follow-organ">前往「${
          linkedOrg ? linkedOrg.name : '負責器官'
        }」</button>
        <button type="button" class="exp-btn secondary" id="btn-char-demo">執行專家示範互動</button>
      </div>
    `;

    document.getElementById('btn-follow-organ')?.addEventListener('click', () => {
      if (linkedOrg) this.selectEntity('organ', linkedOrg.id);
    });

    document.getElementById('btn-char-demo')?.addEventListener('click', () => {
      if (SCENARIO_PRESETS[ch.scenarioAction]) {
        this.activateScenario(ch.scenarioAction);
      } else if (ch.scenarioAction === 'toggle_scanner') {
        const running = this.worldBuilder.toggleEquipmentRun('orbital_scanner');
        document.getElementById('btn-scanner')?.classList.toggle('active', running);
        this.showToast(running ? '趙組長已啟動環形斷層雷射掃描儀' : '趙組長已暫停環形斷層雷射掃描儀');
      } else {
        this.physio.triggerExperiment(ch.scenarioAction);
        this.audio.playInteractionChime('experiment');
        this.showToast(`已執行 ${ch.name} 的專題生理刺激實驗`);
      }
    });
  }

  _renderEquipmentInspector(eqId) {
    const card = document.getElementById('inspector-card');
    const eq = EQUIPMENT_DATA.find((e) => e.id === eqId);
    const st = this.worldBuilder.equipmentStates.get(eqId);
    if (!card || !eq || !st) return;

    const statusStr = !st.running
      ? '已暫停待命'
      : st.speedMult > 1.2
      ? '高速增壓運轉中 (2.35x)'
      : '標準臨床速率運轉中 (1.0x)';

    card.innerHTML = `
      <div class="inspector-badge-row">
        <span class="category-pill">${eq.category}</span>
        <span class="latin-name">設備編號 #${eq.id.toUpperCase()}</span>
      </div>
      <h2 class="inspector-title">${eq.name}</h2>
      <p class="inspector-summary">${eq.summary}</p>

      <div class="live-organ-metrics">
        <div class="metric-cell">
          <div class="metric-label">目前運轉狀態</div>
          <div class="metric-val">${statusStr}</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">轉速倍率</div>
          <div class="metric-val">${st.running ? st.speedMult.toFixed(2) + 'x' : '0.00x'}</div>
        </div>
      </div>

      <div class="action-btn-group">
        <button type="button" class="exp-btn" id="btn-eq-toggle">${eq.controls[0].label}</button>
        <button type="button" class="exp-btn secondary" id="btn-eq-boost">${eq.controls[1].label}</button>
      </div>
    `;

    document.getElementById('btn-eq-toggle')?.addEventListener('click', () => {
      const running = this.worldBuilder.toggleEquipmentRun(eqId);
      if (eqId === 'orbital_scanner') {
        document.getElementById('btn-scanner')?.classList.toggle('active', running);
      }
      this.audio.playInteractionChime('select');
      this.showToast(`${eq.name}：${running ? '已恢復運轉' : '已暫停運轉'}`);
      this._renderNavList();
      this._renderEquipmentInspector(eqId);
    });

    document.getElementById('btn-eq-boost')?.addEventListener('click', () => {
      const mult = this.worldBuilder.toggleEquipmentBoost(eqId);
      if (eqId === 'orbital_scanner') {
        document.getElementById('btn-scanner')?.classList.add('active');
      }
      this.audio.playInteractionChime('experiment');
      this.showToast(`${eq.name}：已切換至 ${mult > 1.2 ? '高速運轉模式' : '標準運轉模式'}`);
      this._renderNavList();
      this._renderEquipmentInspector(eqId);
    });
  }

  // ==================== 右上 ICU 臨床生理波形監視器繪圖 ====================
  _drawMonitorWaveforms() {
    const canvas = document.getElementById('waveform-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#050b11';
    ctx.fillRect(0, 0, w, h);

    // 醫療監視器標準暗格線
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const plot = (arr, yBase, scale, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const len = arr.length;
      for (let i = 0; i < len; i++) {
        const px = (i / (len - 1)) * (w - 8) + 4;
        const py = yBase - arr[i] * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // 最右側即時亮點掃描頭
      const lastY = yBase - arr[len - 1] * scale;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(w - 4, lastY, 2.6, 0, Math.PI * 2);
      ctx.fill();
    };

    // 第 1 道：Lead II ECG 綠色心電圖
    plot(this.physio.ecgHistory, 30, 20, '#22c55e');

    // 第 2 道：ABP 紅色動脈血壓波
    const abpNorm = this.physio.abpHistory.map((v) => (v - 90) / 45);
    plot(abpNorm, 68, 17, '#f43f5e');

    // 第 3 道：Resp 琥珀黃呼吸潮氣容積波
    plot(this.physio.respHistory, 104, 18, '#fbbf24');
  }

  _refreshNumericHUD() {
    const s = this.physio.state;
    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setTxt('val-hr', Math.round(s.hr));
    setTxt('sub-co', `心輸出 ${s.co.toFixed(1)} L/min`);
    setTxt('val-bp', `${s.sbp}/${s.dbp}`);
    setTxt('sub-map', `平均壓 ${Math.round(s.map)} mmHg`);
    setTxt('val-spo2', s.spo2.toFixed(1));
    setTxt('sub-vt', `潮氣量 ${Math.round(s.vt)} mL`);
    setTxt('val-rr', Math.round(s.rr));
    setTxt('sub-gfr', `腎過濾 ${Math.round(s.gfr)} mL/m`);

    const mins = Math.floor(this.physio.simTime / 60)
      .toString()
      .padStart(2, '0');
    const secs = Math.floor(this.physio.simTime % 60)
      .toString()
      .padStart(2, '0');
    setTxt('sim-clock', `模擬時間 ${mins}:${secs}`);

    // 同步更新左側器官目錄上的即時數值小徽章
    document.querySelectorAll('[data-organ-badge]').forEach((badgeEl) => {
      badgeEl.textContent = this._getOrganBadgeString(badgeEl.dataset.organBadge, s);
    });

    // 若當前正打開某個器官的詳情卡，即時更新該器官專屬生理指標
    if (this.selectedEntity.type === 'organ' && this.selectedEntity.id) {
      const metricsWrap = document.getElementById('live-organ-metrics');
      if (metricsWrap) {
        metricsWrap.innerHTML = this._buildOrganMetricsHtml(this.selectedEntity.id);
      }
    }
  }

  // 更新 3D 空間懸浮標籤螢幕座標投影
  _updateSpatialLabels() {
    if (!this.labelsVisible) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const proj = new THREE.Vector3();

    const topbarEl = document.querySelector('.topbar');
    const leftDockEl = document.getElementById('left-dock');
    const rightDockEl = document.getElementById('right-dock');
    const minY = topbarEl ? topbarEl.getBoundingClientRect().bottom + 20 : 88;
    const isDesktop = w > 860;
    const minX = isDesktop && leftDockEl ? leftDockEl.getBoundingClientRect().right + 44 : 24;
    const maxX = isDesktop && rightDockEl ? rightDockEl.getBoundingClientRect().left - 44 : w - 24;

    for (const item of this.labelElements) {
      // 在手機螢幕上，為了避免標籤過密，僅顯示「器官」標籤及當前選取類別標籤
      if (!isDesktop && item.type === 'equipment' && this.activeTab !== 'equipment') {
        item.el.style.display = 'none';
        continue;
      }

      const worldPos = item.getWorldPosFn();
      proj.copy(worldPos).project(this.camera);

      // 檢查是否在鏡頭前方且位於可視範圍內
      if (proj.z > 1 || proj.z < -1 || Math.abs(proj.x) > 1.05 || Math.abs(proj.y) > 1.05) {
        item.el.style.display = 'none';
        continue;
      }

      const sx = (proj.x * 0.5 + 0.5) * w;
      const sy = (-proj.y * 0.5 + 0.5) * h;

      // 避免空間標籤滑入頂部導航列或左右常駐資訊面板後方造成裁切重疊
      if (sy < minY || sy > h - 52 || sx < minX || sx > maxX) {
        item.el.style.display = 'none';
        continue;
      }

      item.el.style.display = 'inline-flex';
      item.el.style.left = `${sx}px`;
      item.el.style.top = `${sy}px`;

      const isSelected =
        this.selectedEntity.type === item.type && this.selectedEntity.id === item.id;
      item.el.classList.toggle('selected', isSelected);
    }
  }

  showToast(message) {
    const banner = document.getElementById('toast-banner');
    if (!banner) return;
    banner.textContent = message;
    banner.classList.remove('hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      banner.classList.add('hidden');
    }, 3200);
  }

  // 主動畫迴圈
  _animate() {
    requestAnimationFrame(this._animate);

    const dt = this.clock.getDelta();
    this.physio.update(dt);

    const respVal = this.physio.computeRespWave(this.physio.respPhase);
    this.audio.updateRespirationAudio(respVal);

    this.humanBuilder.update(dt, this.physio);
    this.worldBuilder.update(dt, this.physio, this.camera.position);

    this.controls.update();
    this._updateSpatialLabels();
    this._drawMonitorWaveforms();

    this._uiRefreshAccum += dt;
    if (this._uiRefreshAccum >= 0.25) {
      this._uiRefreshAccum = 0;
      this._refreshNumericHUD();
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new BioObservatoryApp();
});
