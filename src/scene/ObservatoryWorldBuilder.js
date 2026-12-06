// 建立多層生物醫學觀測艙建築、5 面即時 CanvasTexture 3D 顯示器、5 項可移動運轉設備與 6 位可互動 3D 人物

import * as THREE from 'three';
import { CHARACTERS_DATA } from '../data/educationalContent.js';

export class ObservatoryWorldBuilder {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'ObservatoryArchitectureAndActors';
    this.scene.add(this.root);

    this.interactiveMeshes = [];
    this.characterActors = new Map();
    this.equipmentStates = new Map([
      ['orbital_scanner', { running: true, speedMult: 1.0, group: null }],
      ['perfusion_rig', { running: true, speedMult: 1.0, group: null }],
      ['centrifuge_arm', { running: true, speedMult: 1.0, group: null }],
      ['medical_cart', { running: true, speedMult: 1.0, group: null, angle: 0.65 }],
      ['bio_drone', { running: true, speedMult: 1.0, group: null, angle: 2.3 }]
    ]);

    // 3D 空間顯示器 Canvas 清單
    this.screens = [];
    this._screenFrameCounter = 0;

    this._buildArchitecture();
    this._buildEquipment();
    this._buildCharacters();
    this._buildSpatialMonitors();
  }

  _registerInteractive(rootObj, interactType, entityId) {
    rootObj.traverse((child) => {
      if (child.isMesh) {
        child.userData.interactType = interactType;
        child.userData.entityId = entityId;
        this.interactiveMeshes.push(child);
      }
    });
  }

  toggleEquipmentRun(eqId) {
    const st = this.equipmentStates.get(eqId);
    if (!st) return true;
    st.running = !st.running;
    if (eqId === 'orbital_scanner' && this.scannerBeamMesh) {
      this.scannerBeamMesh.visible = st.running;
    }
    return st.running;
  }

  toggleEquipmentBoost(eqId) {
    const st = this.equipmentStates.get(eqId);
    if (!st) return 1.0;
    st.speedMult = st.speedMult > 1.2 ? 1.0 : 2.35;
    st.running = true;
    if (eqId === 'orbital_scanner' && this.scannerBeamMesh) {
      this.scannerBeamMesh.visible = true;
    }
    return st.speedMult;
  }

  setScannerActive(active) {
    const st = this.equipmentStates.get('orbital_scanner');
    if (st) st.running = active;
    if (this.scannerBeamMesh) this.scannerBeamMesh.visible = active;
  }

  triggerCharacterGreeting(charId) {
    const actor = this.characterActors.get(charId);
    if (actor) {
      actor.greetTimer = 2.6;
    }
  }

  getCharacterWorldAnchor(charId) {
    const actor = this.characterActors.get(charId);
    const out = new THREE.Vector3();
    if (actor) {
      actor.group.getWorldPosition(out);
      out.y += 1.78;
    }
    return out;
  }

  getEquipmentWorldAnchor(eqId) {
    const st = this.equipmentStates.get(eqId);
    const out = new THREE.Vector3();
    if (st && st.group) {
      st.group.getWorldPosition(out);
      if (eqId === 'orbital_scanner') {
        out.x += 1.25;
        out.y += 0.2;
      } else if (eqId === 'bio_drone') {
        out.y += 0.35;
      } else {
        out.y += 1.35;
      }
    }
    return out;
  }

  // ==================== 1. 醫學觀測艙多層建築結構 ====================
  _buildArchitecture() {
    const arch = new THREE.Group();
    arch.name = 'LabArchitecture';
    this.root.add(arch);

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0c1724,
      roughness: 0.42,
      metalness: 0.25
    });
    const metalDarkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.65
    });
    const metalLightMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.32,
      metalness: 0.72
    });
    const cyanTrimMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8
    });
    const glassRailMat = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.15,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    // 一樓圓形防靜電實驗大廳地面
    const mainFloor = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.8, 0.18, 64), floorMat);
    mainFloor.position.y = -0.09;
    mainFloor.receiveShadow = true;
    arch.add(mainFloor);

    // 地面放射座標格線與自主推車巡檢軌道環 (r = 3.35)
    const polarGrid = new THREE.PolarGridHelper(9.2, 16, 8, 64, 0x1e3a5f, 0x13263d);
    polarGrid.position.y = 0.005;
    arch.add(polarGrid);

    const cartTrack = new THREE.Mesh(
      new THREE.RingGeometry(3.29, 3.41, 72),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
    );
    cartTrack.rotation.x = -Math.PI / 2;
    cartTrack.position.y = 0.01;
    arch.add(cartTrack);

    // 中央人體無菌手術觀測基座（雙層發光圓台，頂高 y = 0.54）
    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.32, 48), metalDarkMat);
    pedBase.position.y = 0.16;
    pedBase.receiveShadow = true;
    arch.add(pedBase);

    const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.22, 48), metalLightMat);
    pedTop.position.y = 0.43;
    pedTop.receiveShadow = true;
    arch.add(pedTop);

    const pedGlowRing = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.018, 10, 56), cyanTrimMat);
    pedGlowRing.rotation.x = Math.PI / 2;
    pedGlowRing.position.y = 0.54;
    arch.add(pedGlowRing);

    // 中央斷層掃描儀雙側垂直結構導軌立柱 (x = ±1.42, z = -0.18)
    for (const side of [-1, 1]) {
      const railPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 5.4, 0.14), metalLightMat);
      railPillar.position.set(side * 1.42, 2.85, -0.18);
      arch.add(railPillar);

      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 5.1, 0.02), cyanTrimMat);
      ledStrip.position.set(side * 1.35, 2.85, -0.11);
      arch.add(ledStrip);
    }

    // 二樓弧形心肺觀測走廊 (高度 y = 2.2，環繞左後側扇區，不遮擋正面視線)
    const deck2Arc = Math.PI * 0.88;
    const deck2Start = Math.PI * 0.62;
    const deck2Shape = new THREE.Shape();
    const innerR2 = 2.05;
    const outerR2 = 3.75;
    deck2Shape.absarc(0, 0, outerR2, deck2Start, deck2Start + deck2Arc, false);
    deck2Shape.absarc(0, 0, innerR2, deck2Start + deck2Arc, deck2Start, true);
    deck2Shape.closePath();

    const deck2Geo = new THREE.ExtrudeGeometry(deck2Shape, { depth: 0.14, bevelEnabled: false, curveSegments: 36 });
    deck2Geo.rotateX(Math.PI / 2);
    const deck2 = new THREE.Mesh(deck2Geo, metalDarkMat);
    deck2.position.y = 2.2;
    arch.add(deck2);

    // 二樓內側透明強化玻璃護欄
    const rail2Geo = new THREE.CylinderGeometry(innerR2 + 0.03, innerR2 + 0.03, 0.92, 36, 1, true, -deck2Start - deck2Arc + Math.PI / 2, deck2Arc);
    const rail2 = new THREE.Mesh(rail2Geo, glassRailMat);
    rail2.position.y = 2.66;
    arch.add(rail2);

    // 連接一樓至二樓的側翼金屬階梯
    for (let s = 0; s < 10; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.28), metalLightMat);
      step.position.set(-3.35, 0.22 + s * 0.21, 1.85 - s * 0.24);
      arch.add(step);
    }

    // 三樓神經科學懸挑觀測天橋 (高度 y = 4.2，位於右後側 +X，供腦神經陳教授平視大腦)
    const bridgePlatform = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 1.95), metalDarkMat);
    bridgePlatform.position.set(2.45, 4.13, 0.35);
    arch.add(bridgePlatform);

    const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 1.92), glassRailMat);
    bridgeGlass.position.set(1.3, 4.66, 0.35);
    arch.add(bridgeGlass);

    const bridgeHandrail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.95), metalLightMat);
    bridgeHandrail.position.set(1.3, 5.12, 0.35);
    arch.add(bridgeHandrail);

    // 建築環艙主支撐鋼柱（6 根外圍結構柱）
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.52;
      // 避開正前方主視角中央
      if (Math.sin(ang) > 0.85) continue;
      const px = Math.cos(ang) * 6.4;
      const pz = Math.sin(ang) * 6.4;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 6.4, 16), metalDarkMat);
      col.position.set(px, 3.2, pz);
      arch.add(col);
    }

    // 後方生醫超算伺服器機櫃牆與無塵室雙開氣密門 (z = -6.1)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 5.6, 0.35), metalDarkMat);
    backWall.position.set(0, 2.8, -6.2);
    arch.add(backWall);

    // 兩側伺服器機櫃與狀態指示燈
    for (const sx of [-3.4, -2.6, 2.6, 3.4]) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.5, 0.55), metalLightMat);
      rack.position.set(sx, 1.25, -5.82);
      arch.add(rack);

      for (let row = 0; row < 5; row++) {
        const lightBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.04, 0.02),
          new THREE.MeshBasicMaterial({ color: row % 2 === 0 ? 0x38bdf8 : 0x22c55e })
        );
        lightBar.position.set(sx, 0.55 + row * 0.4, -5.53);
        arch.add(lightBar);
      }
    }

    // 無塵室雙開氣密醫療門（位於左後方牆面）
    const airlockFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.45, 0.16), metalLightMat);
    airlockFrame.position.set(0, 1.22, -5.98);
    arch.add(airlockFrame);

    for (const side of [-1, 1]) {
      const doorLeaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 2.28, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x162638, roughness: 0.3, metalness: 0.5 })
      );
      doorLeaf.position.set(side * 0.45, 1.16, -5.92);
      arch.add(doorLeaf);

      const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 0.1), glassRailMat);
      doorWin.position.set(side * 0.45, 1.52, -5.91);
      arch.add(doorWin);
    }

    // 頂部大型雙環無影手術照明燈陣列 (y = 6.15)
    const ceilingRig = new THREE.Group();
    ceilingRig.position.set(0, 6.15, 0);
    arch.add(ceilingRig);

    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.07, 12, 56), metalLightMat);
    outerHalo.rotation.x = Math.PI / 2;
    ceilingRig.add(outerHalo);

    const innerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.055, 12, 48),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    innerHalo.rotation.x = Math.PI / 2;
    ceilingRig.add(innerHalo);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lampPod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 0.12, 16),
        new THREE.MeshBasicMaterial({ color: 0xf0f9ff })
      );
      lampPod.position.set(Math.cos(a) * 2.65, -0.06, Math.sin(a) * 2.65);
      ceilingRig.add(lampPod);
    }
  }

  // ==================== 2. 五項可移動與運轉的實驗設備物品 ====================
  _buildEquipment() {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.72 });
    const whiteCaseMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.15 });
    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // (A) 環形斷層雷射掃描儀 (orbital_scanner)
    const scannerGroup = new THREE.Group();
    scannerGroup.position.set(0, 3.1, 0);
    this.root.add(scannerGroup);
    this.equipmentStates.get('orbital_scanner').group = scannerGroup;

    const outerGantry = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.065, 14, 56), whiteCaseMat);
    outerGantry.rotation.x = Math.PI / 2;
    scannerGroup.add(outerGantry);

    this.scannerInnerRotor = new THREE.Group();
    scannerGroup.add(this.scannerInnerRotor);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.21, 0.032, 10, 48), metalMat);
    innerRing.rotation.x = Math.PI / 2;
    this.scannerInnerRotor.add(innerRing);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const sensorNode = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), cyanGlowMat);
      sensorNode.position.set(Math.cos(a) * 1.18, 0, Math.sin(a) * 1.18);
      this.scannerInnerRotor.add(sensorNode);
    }

    // 水平半透明雷射斷層掃描切片光束
    this.scannerBeamMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.18, 48),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.scannerBeamMesh.rotation.x = -Math.PI / 2;
    scannerGroup.add(this.scannerBeamMesh);
    this._registerInteractive(scannerGroup, 'equipment', 'orbital_scanner');

    // (B) 體外循環與心肺灌流模擬機 (perfusion_rig)
    const perfGroup = new THREE.Group();
    perfGroup.position.set(-3.15, 0, 0.55);
    perfGroup.rotation.y = 0.45;
    this.root.add(perfGroup);
    this.equipmentStates.get('perfusion_rig').group = perfGroup;

    const perfCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.72), whiteCaseMat);
    perfCabinet.position.y = 0.425;
    perfGroup.add(perfCabinet);

    // 透明氧合儲血圓筒 + 動態血液活塞與旋轉滾輪幫浦
    const glassTankMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.1,
      transparent: true,
      opacity: 0.35
    });
    for (const cx of [-0.26, 0.26]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.58, 20), glassTankMat);
      tank.position.set(cx, 1.16, 0);
      perfGroup.add(tank);
    }

    this.perfusionPiston = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.135, 0.28, 18),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x4c0519, roughness: 0.3 })
    );
    this.perfusionPiston.position.set(-0.26, 1.08, 0);
    perfGroup.add(this.perfusionPiston);

    this.perfusionRotor = new THREE.Group();
    this.perfusionRotor.position.set(0.26, 1.06, 0);
    perfGroup.add(this.perfusionRotor);
    const rotorBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), metalMat);
    const rotorCross = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.24), cyanGlowMat);
    this.perfusionRotor.add(rotorBar, rotorCross);

    this._registerInteractive(perfGroup, 'equipment', 'perfusion_rig');

    // (C) 自動檢體機械臂與高速離心機 (centrifuge_arm)
    const centGroup = new THREE.Group();
    centGroup.position.set(3.25, 0, 0.25);
    centGroup.rotation.y = -0.35;
    this.root.add(centGroup);
    this.equipmentStates.get('centrifuge_arm').group = centGroup;

    const labBench = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.82, 0.78), metalMat);
    labBench.position.y = 0.41;
    centGroup.add(labBench);

    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.84), whiteCaseMat);
    benchTop.position.y = 0.85;
    centGroup.add(benchTop);

    // 高速離心機轉盤（含 6 支血液檢體試管）
    const centrifugeBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.18, 24), whiteCaseMat);
    centrifugeBowl.position.set(0.34, 0.97, 0);
    centGroup.add(centrifugeBowl);

    this.centrifugeSpinGroup = new THREE.Group();
    this.centrifugeSpinGroup.position.set(0.34, 1.06, 0);
    centGroup.add(this.centrifugeSpinGroup);
    for (let t = 0; t < 6; t++) {
      const ang = (t / 6) * Math.PI * 2;
      const vial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.016, 0.11, 10),
        new THREE.MeshStandardMaterial({ color: t % 2 === 0 ? 0xf43f5e : 0x38bdf8 })
      );
      vial.position.set(Math.cos(ang) * 0.14, 0.02, Math.sin(ang) * 0.14);
      vial.rotation.z = Math.cos(ang) * 0.35;
      this.centrifugeSpinGroup.add(vial);
    }

    // 多關節取樣機械臂
    this.robotArmTurret = new THREE.Group();
    this.robotArmTurret.position.set(-0.32, 0.88, 0);
    centGroup.add(this.robotArmTurret);

    const turretPed = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 16), metalMat);
    turretPed.position.y = 0.07;
    this.robotArmTurret.add(turretPed);

    this.robotShoulder = new THREE.Group();
    this.robotShoulder.position.y = 0.14;
    this.robotArmTurret.add(this.robotShoulder);

    const armSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), whiteCaseMat);
    armSeg1.position.y = 0.21;
    this.robotShoulder.add(armSeg1);

    this.robotElbow = new THREE.Group();
    this.robotElbow.position.y = 0.41;
    this.robotShoulder.add(this.robotElbow);

    const armSeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.065, 0.065), cyanGlowMat);
    armSeg2.position.x = 0.16;
    this.robotElbow.add(armSeg2);

    this._registerInteractive(centGroup, 'equipment', 'centrifuge_arm');

    // (D) 自主巡檢超音波醫療推車 (medical_cart)
    const cartGroup = new THREE.Group();
    this.root.add(cartGroup);
    this.equipmentStates.get('medical_cart').group = cartGroup;

    const cartShelf1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.48), whiteCaseMat);
    cartShelf1.position.y = 0.22;
    const cartShelf2 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.48), whiteCaseMat);
    cartShelf2.position.y = 0.78;
    cartGroup.add(cartShelf1, cartShelf2);

    for (const [lx, lz] of [
      [-0.29, -0.19],
      [0.29, -0.19],
      [-0.29, 0.19],
      [0.29, 0.19]
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 8), metalMat);
      leg.position.set(lx, 0.46, lz);
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.04, 12),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(lx, 0.07, lz);
      cartGroup.add(leg, wheel);
    }

    // 推車上的急救藥箱與超音波主機
    const medBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.22, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    medBox.position.set(-0.1, 0.36, 0);
    cartGroup.add(medBox);

    const usUnit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.34), metalMat);
    usUnit.position.set(0, 0.88, 0);
    cartGroup.add(usUnit);

    this.cartMonitorMount = new THREE.Group();
    this.cartMonitorMount.position.set(0, 1.15, -0.06);
    cartGroup.add(this.cartMonitorMount);

    this._registerInteractive(cartGroup, 'equipment', 'medical_cart');

    // (E) 光學生物遙測巡航無人機 (bio_drone)
    const droneGroup = new THREE.Group();
    droneGroup.position.set(-1.85, 3.85, 1.2);
    this.root.add(droneGroup);
    this.equipmentStates.get('bio_drone').group = droneGroup;

    const droneBody = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), whiteCaseMat);
    droneBody.scale.set(1.2, 0.55, 1.2);
    droneGroup.add(droneBody);

    const gimbalEye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), cyanGlowMat);
    gimbalEye.position.set(0, -0.08, 0.06);
    droneGroup.add(gimbalEye);

    // 向下投射的光學檢測錐束
    const coneBeam = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.95, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    coneBeam.position.set(0, -0.52, 0.22);
    coneBeam.rotation.x = -0.42;
    droneGroup.add(coneBeam);

    this.droneRotors = [];
    for (const [rx, rz] of [
      [-0.22, -0.22],
      [0.22, -0.22],
      [-0.22, 0.22],
      [0.22, 0.22]
    ]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.32), metalMat);
      arm.position.set(rx * 0.5, 0.02, rz * 0.5);
      arm.rotation.y = Math.atan2(rx, rz);
      droneGroup.add(arm);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.01, 0.03), cyanGlowMat);
      blade.position.set(rx, 0.05, rz);
      droneGroup.add(blade);
      this.droneRotors.push(blade);
    }

    this._registerInteractive(droneGroup, 'equipment', 'bio_drone');
  }

  // ==================== 3. 六位可互動 3D 醫療人物角色 ====================
  _buildCharacters() {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5d0b5, roughness: 0.55 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

    for (let idx = 0; idx < CHARACTERS_DATA.length; idx++) {
      const cfg = CHARACTERS_DATA[idx];
      const charGroup = new THREE.Group();
      charGroup.position.set(...cfg.position);
      charGroup.rotation.y = cfg.rotationY;
      this.root.add(charGroup);

      const coatMat = new THREE.MeshStandardMaterial({ color: cfg.outfit.coat, roughness: 0.48 });
      const scrubMat = new THREE.MeshStandardMaterial({ color: cfg.outfit.scrub, roughness: 0.5 });
      const hairMat = new THREE.MeshStandardMaterial({ color: cfg.outfit.hair, roughness: 0.65 });

      // 雙腿關節
      const leftLegPivot = new THREE.Group();
      leftLegPivot.position.set(-0.1, 0.76, 0);
      const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.54, 6, 12), pantsMat);
      leftLeg.position.y = -0.32;
      const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), shoeMat);
      leftShoe.position.set(0, -0.68, 0.04);
      leftLegPivot.add(leftLeg, leftShoe);

      const rightLegPivot = new THREE.Group();
      rightLegPivot.position.set(0.1, 0.76, 0);
      const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.54, 6, 12), pantsMat);
      rightLeg.position.y = -0.32;
      const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), shoeMat);
      rightShoe.position.set(0, -0.68, 0.04);
      rightLegPivot.add(rightLeg, rightShoe);

      charGroup.add(leftLegPivot, rightLegPivot);

      // 軀幹（內搭刷手服 + 外層醫師袍或背心）
      const torsoGroup = new THREE.Group();
      torsoGroup.position.y = 1.06;
      charGroup.add(torsoGroup);

      const innerTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.56, 16), scrubMat);
      innerTorso.scale.set(1.08, 1, 0.72);
      torsoGroup.add(innerTorso);

      const outerCoat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.185, 0.205, 0.62, 16, 1, false, -Math.PI * 0.82, Math.PI * 1.64),
        coatMat
      );
      outerCoat.scale.set(1.08, 1, 0.76);
      outerCoat.position.y = -0.03;
      torsoGroup.add(outerCoat);

      // 胸前發光醫療識別證
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.09, 0.015),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      badge.position.set(0.09, 0.12, 0.14);
      torsoGroup.add(badge);

      // 聽診器掛頸環（醫師專屬）
      if (cfg.outfit.stethoscope) {
        const steth = new THREE.Mesh(
          new THREE.TorusGeometry(0.13, 0.014, 8, 20, Math.PI * 1.3),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 })
        );
        steth.rotation.x = Math.PI * 0.42;
        steth.rotation.z = -Math.PI * 0.15;
        steth.position.set(0, 0.24, 0.04);
        torsoGroup.add(steth);
      }

      // 頭部、髮型與朝向眼睛
      const headPivot = new THREE.Group();
      headPivot.position.y = 0.42;
      torsoGroup.add(headPivot);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 18), skinMat);
      head.position.y = 0.06;
      headPivot.add(head);

      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.152, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
        hairMat
      );
      hairCap.position.y = 0.075;
      hairCap.rotation.x = -0.18;
      headPivot.add(hairCap);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      for (const ex of [-0.048, 0.048]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeMat);
        eye.position.set(ex, 0.065, 0.132);
        headPivot.add(eye);
      }

      // 左右手臂關節（左手持醫療數位平板，右手自然擺動或揮手致意）
      const leftArmPivot = new THREE.Group();
      leftArmPivot.position.set(-0.22, 0.23, 0);
      const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.42, 6, 10), coatMat);
      leftArm.position.y = -0.2;
      leftArmPivot.add(leftArm);
      leftArmPivot.rotation.x = -0.58;
      leftArmPivot.rotation.z = 0.12;

      const tablet = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.24, 0.018),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0ea5e9, emissiveIntensity: 0.45 })
      );
      tablet.position.set(0.04, -0.42, 0.08);
      tablet.rotation.x = 0.65;
      leftArmPivot.add(tablet);

      const rightArmPivot = new THREE.Group();
      rightArmPivot.position.set(0.22, 0.23, 0);
      const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.42, 6, 10), coatMat);
      rightArm.position.y = -0.2;
      rightArmPivot.add(rightArm);
      rightArmPivot.rotation.x = -0.25;
      rightArmPivot.rotation.z = -0.1;

      torsoGroup.add(leftArmPivot, rightArmPivot);

      // 腳下互動光環（清楚提示使用者此人物可互動）
      const footRing = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.37, 28),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
      );
      footRing.rotation.x = -Math.PI / 2;
      footRing.position.y = 0.02;
      charGroup.add(footRing);

      this._registerInteractive(charGroup, 'character', cfg.id);

      this.characterActors.set(cfg.id, {
        cfg,
        group: charGroup,
        torsoGroup,
        headPivot,
        leftArmPivot,
        rightArmPivot,
        leftLegPivot,
        rightLegPivot,
        baseRotY: cfg.rotationY,
        phaseOffset: idx * 1.15,
        greetTimer: 0,
        patrolPhase: 0
      });
    }
  }

  // ==================== 4. 3D 空間顯示器與即時動態螢幕 ====================
  _createDynamicMonitor({ width, height, canvasW, canvasH, mode }) {
    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const frameGroup = new THREE.Group();
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.08, height + 0.08, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 })
    );
    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map: texture })
    );
    screenMesh.position.z = 0.028;
    frameGroup.add(bezel, screenMesh);

    this.screens.push({ canvas, ctx, texture, mode });
    return frameGroup;
  }

  _buildSpatialMonitors() {
    // 1. 後方主控牆巨型生理總覽顯示器牆
    const mainWallScreen = this._createDynamicMonitor({
      width: 3.7,
      height: 1.75,
      canvasW: 512,
      canvasH: 256,
      mode: 'overview'
    });
    mainWallScreen.position.set(0, 3.45, -5.85);
    this.root.add(mainWallScreen);

    // 2. 一樓心臟科林主任身旁的立式雙通道心電圖監視器
    const ecgStand = new THREE.Group();
    ecgStand.position.set(-3.15, 0, 2.35);
    ecgStand.rotation.y = 0.68;
    const standPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 1.45, 12),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 })
    );
    standPole.position.y = 0.72;
    const ecgMonitor = this._createDynamicMonitor({
      width: 0.92,
      height: 0.58,
      canvasW: 256,
      canvasH: 160,
      mode: 'cardiac'
    });
    ecgMonitor.position.y = 1.48;
    ecgStand.add(standPole, ecgMonitor);
    this.root.add(ecgStand);

    // 3. 二樓胸腔廊道張治療師旁的呼吸氣體交換顯示器
    const respMonitor = this._createDynamicMonitor({
      width: 1.05,
      height: 0.64,
      canvasW: 256,
      canvasH: 160,
      mode: 'respiratory'
    });
    respMonitor.position.set(-2.95, 3.65, -1.25);
    respMonitor.rotation.y = 1.08;
    this.root.add(respMonitor);

    // 4. 三樓神經天橋陳教授旁的腦波頻譜顯示器
    const neuroStand = new THREE.Group();
    neuroStand.position.set(2.85, 4.2, -0.25);
    neuroStand.rotation.y = -0.95;
    const neuroPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 1.35, 12),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 })
    );
    neuroPole.position.y = 0.68;
    const neuroMonitor = this._createDynamicMonitor({
      width: 0.96,
      height: 0.6,
      canvasW: 256,
      canvasH: 160,
      mode: 'neuro'
    });
    neuroMonitor.position.y = 1.42;
    neuroStand.add(neuroPole, neuroMonitor);
    this.root.add(neuroStand);

    // 5. 綁定在移動超音波推車上的車載顯示器
    if (this.cartMonitorMount) {
      const cartScreen = this._createDynamicMonitor({
        width: 0.44,
        height: 0.3,
        canvasW: 192,
        canvasH: 128,
        mode: 'ultrasound'
      });
      cartScreen.rotation.x = -0.18;
      this.cartMonitorMount.add(cartScreen);
    }
  }

  _renderMonitorCanvas(scr, physio) {
    const { ctx, canvas, texture, mode } = scr;
    const w = canvas.width;
    const h = canvas.height;
    const s = physio.state;

    ctx.fillStyle = '#06101a';
    ctx.fillRect(0, 0, w, h);

    // 細格線
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const drawTrace = (arr, yMid, yScale, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i++) {
        const px = (i / (arr.length - 1)) * (w * 0.68) + 12;
        const py = yMid - arr[i] * yScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    if (mode === 'overview') {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('全身生理耦合總覽監視牆  |  CELLML / PULSE REALTIME ENGINE', 14, 24);

      drawTrace(physio.ecgHistory, 78, 30, '#22c55e');
      const normAbp = physio.abpHistory.map((v) => (v - 90) / 40);
      drawTrace(normAbp, 148, 26, '#f43f5e');
      drawTrace(physio.respHistory, 218, 34, '#fbbf24');

      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 26px monospace';
      ctx.fillText(`HR ${Math.round(s.hr)} bpm`, w * 0.72, 72);
      ctx.fillStyle = '#f43f5e';
      ctx.fillText(`BP ${s.sbp}/${s.dbp}`, w * 0.72, 128);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`SpO2 ${s.spo2.toFixed(1)}%`, w * 0.72, 182);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`CO ${s.co.toFixed(1)} L/m`, w * 0.72, 232);
    } else if (mode === 'cardiac') {
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('心電與血流動力工作站', 10, 20);
      drawTrace(physio.ecgHistory, 76, 34, '#22c55e');
      ctx.font = 'bold 22px monospace';
      ctx.fillText(`${Math.round(s.hr)}`, 188, 68);
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(`${s.sbp}/${s.dbp}`, 178, 122);
    } else if (mode === 'respiratory') {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('肺通氣與血氧交換監視器', 10, 20);
      drawTrace(physio.respHistory, 108, 48, '#fbbf24');
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`${s.spo2.toFixed(1)}%`, 178, 68);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`VT ${Math.round(s.vt)}`, 174, 122);
    } else if (mode === 'neuro') {
      ctx.fillStyle = '#a855f7';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('皮質腦波 EEG 頻譜分析', 10, 20);
      drawTrace(physio.eegHistory, 88, 28, '#c084fc');
      ctx.fillStyle = '#e9d5ff';
      ctx.font = 'bold 19px monospace';
      ctx.fillText(`${s.eegHz.toFixed(1)} Hz`, 174, 88);
    } else if (mode === 'ultrasound') {
      // 模擬扇形彩色杜卜勒超音波掃描扇區
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('行動杜卜勒超音波', 8, 16);
      ctx.save();
      ctx.translate(w / 2, 26);
      const sweep = Math.sin(physio.simTime * 3.8) * 0.48;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 86, Math.PI * 0.28, Math.PI * 0.72);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(Math.PI * 0.5 + sweep) * 84, Math.sin(Math.PI * 0.5 + sweep) * 84);
      ctx.stroke();
      ctx.restore();
    }

    texture.needsUpdate = true;
  }

  // ==================== 5. 每幀更新所有設備運轉、人物互動與 3D 螢幕 ====================
  update(dt, physio, cameraPos) {
    const t = physio.simTime;

    // (A) 環形斷層雷射掃描儀上下掃描與內環旋轉
    const scState = this.equipmentStates.get('orbital_scanner');
    if (scState && scState.running && scState.group) {
      this._scannerPhase = (this._scannerPhase || 0) + dt * 0.55 * scState.speedMult;
      scState.group.position.y = 2.85 + Math.sin(this._scannerPhase) * 1.92;
      if (this.scannerInnerRotor) {
        this.scannerInnerRotor.rotation.y += dt * 1.8 * scState.speedMult;
      }
    }

    // (B) 體外循環模擬機活塞與幫浦旋轉（耦合心輸出量）
    const pfState = this.equipmentStates.get('perfusion_rig');
    if (pfState && pfState.running) {
      const rate = (physio.state.co / 5.1) * pfState.speedMult;
      if (this.perfusionRotor) {
        this.perfusionRotor.rotation.y += dt * 4.5 * rate;
      }
      if (this.perfusionPiston) {
        this.perfusionPiston.position.y = 1.08 + Math.sin(t * 4.2 * rate) * 0.1;
      }
    }

    // (C) 自動檢體機械臂擺動取樣與離心機高速旋轉
    const cfState = this.equipmentStates.get('centrifuge_arm');
    if (cfState && cfState.running) {
      if (this.centrifugeSpinGroup) {
        this.centrifugeSpinGroup.rotation.y += dt * 11.0 * cfState.speedMult;
      }
      if (this.robotArmTurret && this.robotShoulder && this.robotElbow) {
        const armCycle = t * 1.35 * cfState.speedMult;
        this.robotArmTurret.rotation.y = Math.sin(armCycle) * 0.75;
        this.robotShoulder.rotation.z = -0.22 + Math.cos(armCycle * 2) * 0.18;
        this.robotElbow.rotation.z = -0.3 + Math.sin(armCycle * 2) * 0.25;
      }
    }

    // (D) 自主巡檢超音波醫療推車沿環形軌道行駛
    const cartState = this.equipmentStates.get('medical_cart');
    if (cartState && cartState.group) {
      if (cartState.running) {
        cartState.angle = (cartState.angle + dt * 0.22 * cartState.speedMult) % (Math.PI * 2);
      }
      const r = 3.35;
      const cx = Math.cos(cartState.angle) * r;
      const cz = Math.sin(cartState.angle) * r;
      cartState.group.position.set(cx, 0, cz);
      cartState.group.rotation.y = -cartState.angle;
    }

    // (E) 空中生物遙測無人機旋翼高速轉動與環繞人體飛行
    const droneState = this.equipmentStates.get('bio_drone');
    if (droneState && droneState.group) {
      for (const blade of this.droneRotors) {
        blade.rotation.y += dt * 26;
      }
      if (droneState.running) {
        droneState.angle = (droneState.angle - dt * 0.36 * droneState.speedMult) % (Math.PI * 2);
      }
      const dr = 2.05;
      const dx = Math.cos(droneState.angle) * dr;
      const dz = Math.sin(droneState.angle) * dr;
      droneState.group.position.set(dx, 3.82 + Math.sin(t * 2.4) * 0.12, dz);
      droneState.group.lookAt(0, 3.45, 0);
    }

    // (F) 六位醫療人物生動動作：呼吸起伏、轉頭觀察、巡邏走動與點擊揮手致意
    for (const actor of this.characterActors.values()) {
      const p = t * 2.1 + actor.phaseOffset;
      actor.torsoGroup.position.y = 1.06 + Math.sin(p) * 0.012;

      if (actor.cfg.patrol && actor.greetTimer <= 0) {
        // 工程師趙組長在前側外圍弧線來回巡檢走動
        actor.patrolPhase += dt * 0.35;
        const arcAngle = Math.PI * 0.5 + Math.sin(actor.patrolPhase) * 0.42;
        const walkDir = Math.cos(actor.patrolPhase) >= 0 ? 1 : -1;
        const px = Math.cos(arcAngle) * 4.15;
        const pz = Math.sin(arcAngle) * 4.15;
        actor.group.position.set(px, 0, pz);
        actor.group.rotation.y = -arcAngle + (walkDir > 0 ? 0 : Math.PI);

        const swing = Math.sin(t * 5.2) * 0.38;
        actor.leftLegPivot.rotation.x = swing;
        actor.rightLegPivot.rotation.x = -swing;
        actor.rightArmPivot.rotation.x = swing * 0.7;
      } else {
        actor.leftLegPivot.rotation.x *= 0.9;
        actor.rightLegPivot.rotation.x *= 0.9;
      }

      if (actor.greetTimer > 0) {
        actor.greetTimer -= dt;
        // 轉向鏡頭並熱情揮動右手致意
        const dx = cameraPos.x - actor.group.position.x;
        const dz = cameraPos.z - actor.group.position.z;
        const targetYaw = Math.atan2(dx, dz);
        actor.group.rotation.y += (targetYaw - actor.group.rotation.y) * Math.min(1, dt * 6);
        actor.rightArmPivot.rotation.x = -2.35;
        actor.rightArmPivot.rotation.z = -0.35 + Math.sin(t * 10) * 0.28;
        actor.headPivot.rotation.y = 0;
      } else {
        if (!actor.cfg.patrol) {
          actor.group.rotation.y += (actor.baseRotY - actor.group.rotation.y) * Math.min(1, dt * 3);
        }
        actor.headPivot.rotation.y = Math.sin(p * 0.65) * 0.22;
        if (!actor.cfg.patrol) {
          actor.rightArmPivot.rotation.x = -0.35 + Math.sin(p * 0.9) * 0.12;
          actor.rightArmPivot.rotation.z = -0.12;
        }
      }
    }

    // (G) 每 3 幀更新一次 3D 空間顯示器畫布貼圖（兼顧即時性與 60fps 流暢度）
    this._screenFrameCounter = (this._screenFrameCounter + 1) % 3;
    if (this._screenFrameCounter === 0) {
      for (const scr of this.screens) {
        this._renderMonitorCanvas(scr, physio);
      }
    }
  }
}
