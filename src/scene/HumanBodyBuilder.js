// 建立全尺寸半透明生物力學人體、立體骨骼支架、動靜脈循環粒子流與七大精細動態教學器官
// 嚴格遵循標準醫學解剖方位（人體面向 +Z：人體右側為 -X，人體左側為 +X）

import * as THREE from 'three';

export class HumanBodyBuilder {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'HumanBioAssembly';
    this.scene.add(this.root);

    this.shellMaterials = [];
    this.skeletalMaterials = [];
    this.organGroups = new Map();
    this.interactiveMeshes = [];

    // 動畫參考物件
    this.heartChambers = {};
    this.lungLobes = {};
    this.stomachTubeMesh = null;
    this.stomachBasePositions = null;
    this.gallbladderMesh = null;
    this.liverMeshes = [];
    this.synapsePoints = null;
    this.synapseMeta = [];
    this.bloodParticles = null;
    this.bloodPaths = [];
    this.bloodParticleMeta = [];
    this.gutParticles = null;
    this.gutCurve = null;
    this.gutParticleOffsets = [];
    this.urineParticles = null;
    this.ureterCurves = [];
    this.urineOffsets = [];

    this._buildShellAndSkeleton();
    this._buildVascularSystem();
    this._buildBrain();
    this._buildHeart();
    this._buildLungs();
    this._buildLiverAndGallbladder();
    this._buildStomach();
    this._buildIntestines();
    this._buildKidneys();
  }

  // 註冊可供滑鼠點擊／觸控選取的器官網格
  _registerOrganMesh(mesh, organId) {
    mesh.userData.interactType = 'organ';
    mesh.userData.entityId = organId;
    this.interactiveMeshes.push(mesh);
  }

  // 設定人體外殼與肋骨透明度 (0 ~ 100)
  setShellOpacity(percent) {
    const t = Math.max(0, Math.min(1, percent / 100));
    for (const mat of this.shellMaterials) {
      mat.opacity = t * 0.42;
      mat.visible = t > 0.02;
    }
    for (const mat of this.skeletalMaterials) {
      mat.opacity = Math.min(0.92, t * 1.35);
      mat.visible = t > 0.03;
    }
  }

  // 高亮選中的器官並微幅突顯發光
  setSelectedOrgan(selectedId) {
    for (const [id, group] of this.organGroups.entries()) {
      const isSelected = id === selectedId;
      group.traverse((child) => {
        if (child.isMesh && child.material && child.material.emissive) {
          if (child.userData.baseEmissiveHex === undefined) {
            child.userData.baseEmissiveHex = child.material.emissive.getHex();
            child.userData.baseEmissiveIntensity = child.material.emissiveIntensity ?? 0.2;
          }
          if (isSelected) {
            child.material.emissiveIntensity = child.userData.baseEmissiveIntensity + 0.35;
          } else {
            child.material.emissiveIntensity = child.userData.baseEmissiveIntensity;
          }
        }
      });
    }
  }

  _buildShellAndSkeleton() {
    const shellGroup = new THREE.Group();
    shellGroup.name = 'HumanShellAndSkeleton';
    this.root.add(shellGroup);

    const skinMat = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.22,
      metalness: 0.05,
      transparent: true,
      opacity: 0.16,
      transmission: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const wireShellMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.06,
      depthWrite: false
    });
    this.shellMaterials.push(skinMat, wireShellMat);

    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.48,
      metalness: 0.08,
      transparent: true,
      opacity: 0.52
    });
    this.skeletalMaterials.push(boneMat);

    // 1. 頭顱半透明外殼與頸部
    const craniumGeo = new THREE.SphereGeometry(0.39, 32, 28);
    craniumGeo.scale(0.88, 1.08, 0.96);
    const cranium = new THREE.Mesh(craniumGeo, skinMat);
    cranium.position.set(0, 4.72, 0.02);
    shellGroup.add(cranium);

    const jawGeo = new THREE.CylinderGeometry(0.24, 0.17, 0.32, 20);
    jawGeo.scale(0.9, 1, 0.95);
    const jaw = new THREE.Mesh(jawGeo, skinMat);
    jaw.position.set(0, 4.38, 0.06);
    shellGroup.add(jaw);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.38, 20), skinMat);
    neck.position.set(0, 4.12, -0.01);
    shellGroup.add(neck);

    // 2. 胸腹軀幹流線車削幾何 (Lathe) 壓扁成真實人體前後胸厚比例
    const torsoPoints = [
      new THREE.Vector2(0.01, 1.92),
      new THREE.Vector2(0.42, 2.02),
      new THREE.Vector2(0.48, 2.28),
      new THREE.Vector2(0.43, 2.68),
      new THREE.Vector2(0.47, 3.12),
      new THREE.Vector2(0.58, 3.62),
      new THREE.Vector2(0.62, 3.88),
      new THREE.Vector2(0.22, 4.02)
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPoints, 36);
    torsoGeo.scale(1.0, 1.0, 0.62);
    const torsoShell = new THREE.Mesh(torsoGeo, skinMat);
    const torsoWire = new THREE.Mesh(torsoGeo, wireShellMat);
    shellGroup.add(torsoShell, torsoWire);

    // 3. 左右上肢與下肢半透明解剖外觀（站立標準解剖姿勢）
    for (const side of [-1, 1]) {
      // 肩關節、上臂、前臂、手掌
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), skinMat);
      shoulder.position.set(side * 0.68, 3.82, 0);
      shellGroup.add(shoulder);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.68, 8, 16), skinMat);
      upperArm.position.set(side * 0.79, 3.36, 0.01);
      upperArm.rotation.z = side * 0.14;
      shellGroup.add(upperArm);

      const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.102, 0.66, 8, 16), skinMat);
      foreArm.position.set(side * 0.91, 2.62, 0.06);
      foreArm.rotation.z = side * 0.12;
      foreArm.rotation.x = -0.08;
      shellGroup.add(foreArm);

      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.14), skinMat);
      hand.position.set(side * 0.98, 2.12, 0.1);
      shellGroup.add(hand);

      // 大腿、膝蓋、小腿、足部（踩在 y = 0.55 中央觀測台頂面）
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.72, 10, 18), skinMat);
      thigh.position.set(side * 0.25, 1.62, 0.01);
      shellGroup.add(thigh);

      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.68, 10, 18), skinMat);
      calf.position.set(side * 0.26, 0.92, -0.01);
      shellGroup.add(calf);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.36), skinMat);
      foot.position.set(side * 0.26, 0.6, 0.08);
      shellGroup.add(foot);
    }

    // 4. 內部立體骨骼支架：脊柱節段、胸骨柄與對稱弧形肋骨籠、骨盆環
    for (let i = 0; i < 20; i++) {
      const y = 2.18 + i * 0.105;
      const zCurve = Math.sin((i / 19) * Math.PI * 2) * 0.035 - 0.19;
      const vertebra = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.072, 12), boneMat);
      vertebra.position.set(0, y, zCurve);
      shellGroup.add(vertebra);
    }

    // 胸骨 (Sternum)
    const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.58, 0.035), boneMat);
    sternum.position.set(0, 3.55, 0.31);
    sternum.rotation.x = -0.08;
    shellGroup.add(sternum);

    // 9 對弧形肋骨 (Ribcage)
    for (let r = 0; r < 9; r++) {
      const y = 3.84 - r * 0.085;
      const widthScale = 0.36 + Math.sin((r / 8) * Math.PI * 0.85) * 0.17;
      const depthScale = 0.23 + Math.sin((r / 8) * Math.PI * 0.85) * 0.09;
      for (const side of [-1, 1]) {
        const pts = [
          new THREE.Vector3(0, y + 0.02, -0.19),
          new THREE.Vector3(side * widthScale * 0.72, y + 0.01, -0.12),
          new THREE.Vector3(side * widthScale, y - 0.02, 0.05),
          new THREE.Vector3(side * widthScale * 0.65, y - 0.05, depthScale),
          new THREE.Vector3(
            r < 7 ? side * 0.05 : side * 0.18,
            y - 0.05,
            r < 7 ? 0.3 : 0.22
          )
        ];
        const curve = new THREE.CatmullRomCurve3(pts);
        const ribGeo = new THREE.TubeGeometry(curve, 18, 0.016, 7, false);
        const rib = new THREE.Mesh(ribGeo, boneMat);
        shellGroup.add(rib);
      }
    }

    // 鎖骨與骨盆髂骨環
    for (const side of [-1, 1]) {
      const clavicleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.05, 3.88, 0.28),
        new THREE.Vector3(side * 0.32, 3.92, 0.18),
        new THREE.Vector3(side * 0.62, 3.87, 0.02)
      ]);
      shellGroup.add(new THREE.Mesh(new THREE.TubeGeometry(clavicleCurve, 12, 0.02, 7, false), boneMat));
    }

    const pelvisRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 10, 28), boneMat);
    pelvisRing.position.set(0, 2.08, -0.02);
    pelvisRing.rotation.x = Math.PI * 0.45;
    pelvisRing.scale.set(1.25, 0.82, 1.1);
    shellGroup.add(pelvisRing);
  }

  _buildVascularSystem() {
    const vascGroup = new THREE.Group();
    vascGroup.name = 'VascularNetwork';
    this.root.add(vascGroup);

    const arteryMat = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      emissive: 0x4c0519,
      roughness: 0.35,
      transparent: true,
      opacity: 0.72
    });
    const veinMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      emissive: 0x082f49,
      roughness: 0.35,
      transparent: true,
      opacity: 0.68
    });

    // 建立主要動脈與靜脈路徑，並同時註冊至血液粒子流系統
    const pathsDef = [
      // 胸腹主動脈下行幹
      {
        type: 'artery',
        radius: 0.028,
        pts: [
          [0.06, 3.62, 0.05],
          [0.02, 3.74, -0.02],
          [-0.02, 3.55, -0.11],
          [-0.01, 2.95, -0.11],
          [0.0, 2.25, -0.08]
        ]
      },
      // 左右總頸動脈上行至大腦
      {
        type: 'artery',
        radius: 0.014,
        pts: [
          [0.03, 3.72, 0.01],
          [0.09, 4.15, 0.02],
          [0.08, 4.64, 0.02]
        ]
      },
      {
        type: 'artery',
        radius: 0.014,
        pts: [
          [-0.02, 3.72, 0.01],
          [-0.09, 4.15, 0.02],
          [-0.08, 4.64, 0.02]
        ]
      },
      // 左右股動脈下行
      {
        type: 'artery',
        radius: 0.016,
        pts: [
          [0.0, 2.25, -0.08],
          [0.19, 1.85, -0.02],
          [0.23, 1.15, 0.0]
        ]
      },
      {
        type: 'artery',
        radius: 0.016,
        pts: [
          [0.0, 2.25, -0.08],
          [-0.19, 1.85, -0.02],
          [-0.23, 1.15, 0.0]
        ]
      },
      // 下腔靜脈回流至右心房 (-X 側)
      {
        type: 'vein',
        radius: 0.028,
        pts: [
          [-0.21, 1.25, -0.03],
          [-0.08, 2.18, -0.07],
          [-0.09, 2.88, -0.06],
          [-0.1, 3.46, 0.03]
        ]
      },
      // 上腔靜脈由腦部回流右心房
      {
        type: 'vein',
        radius: 0.02,
        pts: [
          [-0.12, 4.6, 0.0],
          [-0.13, 4.12, 0.01],
          [-0.11, 3.56, 0.04]
        ]
      },
      // 肝門靜脈：由小腸絨毛匯流進入肝臟！
      {
        type: 'portal',
        radius: 0.018,
        pts: [
          [0.03, 2.34, 0.08],
          [-0.04, 2.62, 0.05],
          [-0.15, 2.86, 0.04]
        ]
      }
    ];

    const portalMat = new THREE.MeshPhysicalMaterial({
      color: 0x9333ea,
      emissive: 0x3b0764,
      roughness: 0.35,
      transparent: true,
      opacity: 0.72
    });

    for (const def of pathsDef) {
      const curve = new THREE.CatmullRomCurve3(def.pts.map((p) => new THREE.Vector3(...p)));
      const mat = def.type === 'artery' ? arteryMat : def.type === 'vein' ? veinMat : portalMat;
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, def.radius, 8, false), mat);
      vascGroup.add(mesh);
      this.bloodPaths.push({ curve, type: def.type });
    }

    // 建立 240 顆沿血管高速流動的紅血球、靜脈血與肝門靜脈營養微粒
    const particleCount = 240;
    const posArr = new Float32Array(particleCount * 3);
    const colArr = new Float32Array(particleCount * 3);
    const cArtery = new THREE.Color(0xff4d6d);
    const cVein = new THREE.Color(0x38bdf8);
    const cPortal = new THREE.Color(0xc084fc);

    for (let i = 0; i < particleCount; i++) {
      const pathIndex = i % this.bloodPaths.length;
      const pathObj = this.bloodPaths[pathIndex];
      const t = Math.random();
      this.bloodParticleMeta.push({
        pathIndex,
        t,
        speedFactor: 0.75 + Math.random() * 0.5
      });
      const col = pathObj.type === 'artery' ? cArtery : pathObj.type === 'vein' ? cVein : cPortal;
      colArr[i * 3] = col.r;
      colArr[i * 3 + 1] = col.g;
      colArr[i * 3 + 2] = col.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.042,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.bloodParticles = new THREE.Points(pGeo, pMat);
    vascGroup.add(this.bloodParticles);
  }

  // 1. 大腦與腦幹 (Brain)
  _buildBrain() {
    const group = new THREE.Group();
    group.position.set(0, 4.74, 0.01);
    this.root.add(group);
    this.organGroups.set('brain', group);

    const cortexMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4a8b8,
      emissive: 0x3b1224,
      emissiveIntensity: 0.25,
      roughness: 0.42,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25
    });

    // 建立具腦溝回立體凹凸紋理的左右大腦半球
    for (const side of [-1, 1]) {
      const hemiGeo = new THREE.SphereGeometry(0.24, 38, 32);
      const pos = hemiGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        // 內側縱裂壓平
        if (side === -1 && v.x > 0.02) v.x *= 0.25;
        if (side === 1 && v.x < -0.02) v.x *= 0.25;
        // 底部略壓平
        if (v.y < -0.05) v.y *= 0.68;
        // 腦迴程序化凹凸波紋 (Sulci & Gyri)
        const gyri =
          Math.sin(v.x * 28 + v.z * 14) *
          Math.cos(v.y * 26 - v.z * 18) *
          0.016;
        v.addScaledVector(v.clone().normalize(), gyri);
        v.x *= 0.78;
        v.y *= 0.92;
        v.z *= 1.18;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      hemiGeo.computeVertexNormals();
      const hemi = new THREE.Mesh(hemiGeo, cortexMat.clone());
      hemi.position.set(side * 0.105, 0.04, 0.01);
      group.add(hemi);
      this._registerOrganMesh(hemi, 'brain');
    }

    // 小腦 (Cerebellum)
    const cerebellumMat = new THREE.MeshStandardMaterial({
      color: 0xd98295,
      emissive: 0x2d0e1b,
      roughness: 0.55
    });
    for (const side of [-1, 1]) {
      const cb = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), cerebellumMat.clone());
      cb.scale.set(0.95, 0.68, 0.85);
      cb.position.set(side * 0.085, -0.14, -0.14);
      group.add(cb);
      this._registerOrganMesh(cb, 'brain');
    }

    // 腦幹 (Brainstem: 中腦、橋腦、延髓)
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0xfbcfe8,
      emissive: 0x3b0764,
      emissiveIntensity: 0.2,
      roughness: 0.45
    });
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 8, 16), stemMat);
    stem.position.set(0, -0.22, -0.04);
    stem.rotation.x = 0.22;
    group.add(stem);
    this._registerOrganMesh(stem, 'brain');

    // 大腦內部閃爍神經突觸放電粒子
    const synCount = 72;
    const synPos = new Float32Array(synCount * 3);
    const synCol = new Float32Array(synCount * 3);
    for (let i = 0; i < synCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 0.08 + Math.random() * 0.16;
      const x = r * Math.sin(phi) * Math.cos(theta) * 1.1;
      const y = r * Math.cos(phi) * 0.78 + 0.03;
      const z = r * Math.sin(phi) * Math.sin(theta) * 1.25;
      synPos[i * 3] = x;
      synPos[i * 3 + 1] = y;
      synPos[i * 3 + 2] = z;
      this.synapseMeta.push({ baseY: y, phase: Math.random() * Math.PI * 2 });
      synCol[i * 3] = 0.22;
      synCol[i * 3 + 1] = 0.82;
      synCol[i * 3 + 2] = 1.0;
    }
    const synGeo = new THREE.BufferGeometry();
    synGeo.setAttribute('position', new THREE.BufferAttribute(synPos, 3));
    synGeo.setAttribute('color', new THREE.BufferAttribute(synCol, 3));
    this.synapsePoints = new THREE.Points(
      synGeo,
      new THREE.PointsMaterial({
        size: 0.034,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    group.add(this.synapsePoints);
  }

  // 2. 心臟與主動脈弓 (Heart)
  _buildHeart() {
    const group = new THREE.Group();
    group.position.set(0.06, 3.44, 0.08);
    this.root.add(group);
    this.organGroups.set('heart', group);

    const myocardiumMat = new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      emissive: 0x450a0a,
      emissiveIntensity: 0.3,
      roughness: 0.32,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2
    });

    const rightHeartMat = new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      emissive: 0x3b0712,
      emissiveIntensity: 0.25,
      roughness: 0.36,
      clearcoat: 0.55
    });

    // 心室組（左心室厚大偏 +X 與心尖朝左下前；右心室偏前 -X）
    const ventricles = new THREE.Group();
    group.add(ventricles);

    const lvGeo = new THREE.SphereGeometry(0.135, 24, 20);
    lvGeo.scale(0.85, 1.32, 0.88);
    const lv = new THREE.Mesh(lvGeo, myocardiumMat);
    lv.position.set(0.05, -0.05, 0.02);
    lv.rotation.z = 0.36;
    ventricles.add(lv);
    this._registerOrganMesh(lv, 'heart');

    const rvGeo = new THREE.SphereGeometry(0.115, 22, 18);
    rvGeo.scale(0.82, 1.18, 0.82);
    const rv = new THREE.Mesh(rvGeo, rightHeartMat);
    rv.position.set(-0.05, -0.03, 0.05);
    rv.rotation.z = 0.28;
    ventricles.add(rv);
    this._registerOrganMesh(rv, 'heart');

    // 心房組（右心房與左心房位於上方基底部）
    const atria = new THREE.Group();
    group.add(atria);

    const ra = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 16), rightHeartMat.clone());
    ra.position.set(-0.09, 0.1, -0.01);
    atria.add(ra);
    this._registerOrganMesh(ra, 'heart');

    const la = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 16), myocardiumMat.clone());
    la.position.set(0.06, 0.11, -0.04);
    atria.add(la);
    this._registerOrganMesh(la, 'heart');

    // 主動脈弓（Aortic Arch）與三條頭臂分支血管
    const aortaMat = new THREE.MeshPhysicalMaterial({
      color: 0xef4444,
      emissive: 0x450a0a,
      roughness: 0.3,
      clearcoat: 0.5
    });
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.06, 0.01),
      new THREE.Vector3(-0.01, 0.21, 0.02),
      new THREE.Vector3(0.02, 0.26, -0.04),
      new THREE.Vector3(0.01, 0.15, -0.12)
    ]);
    const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.034, 10, false), aortaMat);
    group.add(archMesh);
    this._registerOrganMesh(archMesh, 'heart');

    // 主動脈弓上方三分支（頭臂幹、左總頸動脈、左鎖骨下動脈）
    for (const bx of [-0.035, 0.0, 0.035]) {
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.09, 10), aortaMat);
      stub.position.set(bx, 0.29, -0.02);
      group.add(stub);
      this._registerOrganMesh(stub, 'heart');
    }

    // 肺動脈幹（藍色缺氧血送往左右肺）
    const pulmMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x172554,
      roughness: 0.38
    });
    const pulmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.04, 0.06),
      new THREE.Vector3(0.01, 0.16, 0.04),
      new THREE.Vector3(0.12, 0.18, -0.01)
    ]);
    const pulmMesh = new THREE.Mesh(new THREE.TubeGeometry(pulmCurve, 14, 0.026, 9, false), pulmMat);
    group.add(pulmMesh);
    this._registerOrganMesh(pulmMesh, 'heart');

    this.heartChambers = { ventricles, atria, archMesh };
  }

  // 3. 肺臟與支氣管樹 (Lungs & Bronchi)
  _buildLungs() {
    const group = new THREE.Group();
    group.position.set(0, 3.52, 0.02);
    this.root.add(group);
    this.organGroups.set('lungs', group);

    // 氣管與軟骨環節理
    const tracheaMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.18,
      roughness: 0.42
    });
    const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.42, 16), tracheaMat);
    trachea.position.set(0, 0.36, -0.02);
    group.add(trachea);
    this._registerOrganMesh(trachea, 'lungs');

    for (let r = 0; r < 8; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.006, 8, 18), tracheaMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.19 + r * 0.046, -0.02);
      group.add(ring);
    }

    // 左右主支氣管與肺內分支樹
    for (const side of [-1, 1]) {
      const bronchusCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.16, -0.02),
        new THREE.Vector3(side * 0.14, 0.08, -0.01),
        new THREE.Vector3(side * 0.25, -0.02, 0.01)
      ]);
      const bronchus = new THREE.Mesh(
        new THREE.TubeGeometry(bronchusCurve, 14, 0.022, 8, false),
        tracheaMat
      );
      group.add(bronchus);
      this._registerOrganMesh(bronchus, 'lungs');
    }

    // 半透明粉珊瑚肺實質材質（可透視內部支氣管樹）
    const lungMat = new THREE.MeshPhysicalMaterial({
      color: 0xfda4af,
      emissive: 0x4c0519,
      emissiveIntensity: 0.22,
      roughness: 0.38,
      transparent: true,
      opacity: 0.78,
      transmission: 0.18,
      clearcoat: 0.35
    });

    // 右肺 (-X)：上、中、下三葉組合，體積較飽滿
    const rightLung = new THREE.Group();
    rightLung.position.set(-0.25, -0.03, 0.01);
    group.add(rightLung);

    const rUpper = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 20), lungMat.clone());
    rUpper.scale.set(0.88, 1.05, 0.95);
    rUpper.position.set(0, 0.13, 0);

    const rMid = new THREE.Mesh(new THREE.SphereGeometry(0.175, 24, 20), lungMat.clone());
    rMid.scale.set(0.92, 0.75, 1.02);
    rMid.position.set(0.01, -0.02, 0.03);

    const rLower = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 20), lungMat.clone());
    rLower.scale.set(0.95, 0.92, 1.02);
    rLower.position.set(-0.01, -0.16, -0.02);

    rightLung.add(rUpper, rMid, rLower);
    [rUpper, rMid, rLower].forEach((m) => this._registerOrganMesh(m, 'lungs'));

    // 左肺 (+X)：上、下兩葉，內側縮入形成心切跡 (Cardiac Notch) 禮讓心臟！
    const leftLung = new THREE.Group();
    leftLung.position.set(0.26, -0.02, 0.01);
    group.add(leftLung);

    const lUpper = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 20), lungMat.clone());
    lUpper.scale.set(0.82, 1.08, 0.94);
    lUpper.position.set(0.02, 0.12, 0);

    const lLower = new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 20), lungMat.clone());
    lLower.scale.set(0.84, 0.98, 1.0);
    lLower.position.set(0.03, -0.15, -0.02);

    leftLung.add(lUpper, lLower);
    [lUpper, lLower].forEach((m) => this._registerOrganMesh(m, 'lungs'));

    this.lungLobes = { rightLung, leftLung };
  }

  // 4. 肝臟與膽囊 (Liver & Gallbladder) — 位於右上腹 (-X)
  _buildLiverAndGallbladder() {
    const group = new THREE.Group();
    group.position.set(-0.14, 2.91, 0.07);
    this.root.add(group);
    this.organGroups.set('liver', group);

    const liverMat = new THREE.MeshPhysicalMaterial({
      color: 0x991b1b,
      emissive: 0x320909,
      emissiveIntensity: 0.24,
      roughness: 0.34,
      clearcoat: 0.62,
      clearcoatRoughness: 0.22
    });

    // 肝右大葉（飽滿楔形）
    const rightLobeGeo = new THREE.SphereGeometry(0.22, 28, 22);
    rightLobeGeo.scale(1.08, 0.78, 0.85);
    const rightLobe = new THREE.Mesh(rightLobeGeo, liverMat);
    rightLobe.position.set(-0.08, 0.02, 0.0);
    rightLobe.rotation.z = 0.22;
    group.add(rightLobe);
    this._registerOrganMesh(rightLobe, 'liver');

    // 肝左小葉（向中線延伸變薄）
    const leftLobeGeo = new THREE.SphereGeometry(0.155, 24, 20);
    leftLobeGeo.scale(1.22, 0.56, 0.75);
    const leftLobe = new THREE.Mesh(leftLobeGeo, liverMat.clone());
    leftLobe.position.set(0.12, 0.06, 0.03);
    leftLobe.rotation.z = 0.16;
    group.add(leftLobe);
    this._registerOrganMesh(leftLobe, 'liver');

    this.liverMeshes = [rightLobe, leftLobe];

    // 翠綠色梨形膽囊與膽囊管（藏於肝右葉下緣）
    const bileMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x064e3b,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      clearcoat: 0.7
    });
    const gbGeo = new THREE.SphereGeometry(0.052, 18, 16);
    gbGeo.scale(0.75, 1.35, 0.75);
    this.gallbladderMesh = new THREE.Mesh(gbGeo, bileMat);
    this.gallbladderMesh.position.set(-0.04, -0.11, 0.08);
    this.gallbladderMesh.rotation.z = -0.35;
    this.gallbladderMesh.rotation.x = 0.3;
    group.add(this.gallbladderMesh);
    this._registerOrganMesh(this.gallbladderMesh, 'liver');
  }

  // 5. 胃 (Stomach) — 位於左上腹 (+X)，經典 J 型彎曲囊袋 + 軸向平滑肌蠕動波
  _buildStomach() {
    const group = new THREE.Group();
    group.position.set(0.16, 2.86, 0.07);
    this.root.add(group);
    this.organGroups.set('stomach', group);

    const stomachMat = new THREE.MeshPhysicalMaterial({
      color: 0xfb7185,
      emissive: 0x4c0519,
      emissiveIntensity: 0.22,
      roughness: 0.38,
      clearcoat: 0.52
    });

    // 以自訂變徑截面建構 J 型胃（食道賁門 -> 膨大胃底胃體 -> 狹窄幽門）
    const jCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.22, -0.02), // 賁門接食道下端
      new THREE.Vector3(0.07, 0.15, 0.01), // 胃底膨大部
      new THREE.Vector3(0.11, -0.02, 0.04), // 胃大彎中段
      new THREE.Vector3(0.02, -0.14, 0.03), // 胃竇
      new THREE.Vector3(-0.11, -0.11, -0.01) // 幽門括約肌接十二指腸
    ]);

    const radialSegs = 20;
    const tubularSegs = 40;
    const tubeGeo = new THREE.TubeGeometry(jCurve, tubularSegs, 0.085, radialSegs, false);

    // 依照路徑參數 u 調整胃各區段粗細（胃體粗、賁門與幽門細）並記錄基準頂點供蠕動波計算
    const pos = tubeGeo.attributes.position;
    const uv = tubeGeo.attributes.uv;
    const centerPoint = new THREE.Vector3();
    const vertex = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i);
      jCurve.getPointAt(Math.min(1, Math.max(0, u)), centerPoint);
      vertex.fromBufferAttribute(pos, i);
      const offset = vertex.clone().sub(centerPoint);

      // 賁門 (u=0) ~0.38 倍，胃體 (u=0.38) ~1.28 倍，幽門 (u=1) ~0.36 倍
      const radiusProfile = 0.36 + Math.sin(Math.pow(u, 0.82) * Math.PI) * 0.96;
      offset.multiplyScalar(radiusProfile);
      vertex.copy(centerPoint).add(offset);
      pos.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    tubeGeo.computeVertexNormals();

    this.stomachBasePositions = new Float32Array(pos.array);
    this.stomachCurve = jCurve;
    this.stomachTubeMesh = new THREE.Mesh(tubeGeo, stomachMat);
    group.add(this.stomachTubeMesh);
    this._registerOrganMesh(this.stomachTubeMesh, 'stomach');
  }

  // 6. 小腸與大腸系統 (Intestines)
  _buildIntestines() {
    const group = new THREE.Group();
    group.position.set(0, 2.34, 0.06);
    this.root.add(group);
    this.organGroups.set('intestines', group);

    // 大腸外框（盲腸、升結腸 -X、橫結腸、降結腸 +X、乙狀結腸）
    const colonMat = new THREE.MeshPhysicalMaterial({
      color: 0xe879f9,
      emissive: 0x3b0764,
      emissiveIntensity: 0.16,
      roughness: 0.45,
      clearcoat: 0.35
    });
    colonMat.color.setHex(0xd9777f);

    const colonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, -0.22, 0.01), // 盲腸
      new THREE.Vector3(-0.26, 0.06, 0.02), // 升結腸
      new THREE.Vector3(-0.22, 0.25, 0.06), // 肝曲
      new THREE.Vector3(0.0, 0.22, 0.09), // 橫結腸中段
      new THREE.Vector3(0.23, 0.26, 0.05), // 脾曲
      new THREE.Vector3(0.25, -0.05, 0.01), // 降結腸
      new THREE.Vector3(0.14, -0.24, -0.02), // 乙狀結腸
      new THREE.Vector3(0.0, -0.34, -0.06) // 直腸上段
    ]);

    const colonGeo = new THREE.TubeGeometry(colonCurve, 64, 0.056, 14, false);
    // 加入真實結腸袋 (Haustra) 節狀凹凸！
    const cPos = colonGeo.attributes.position;
    const cUv = colonGeo.attributes.uv;
    const cp = new THREE.Vector3();
    const cv = new THREE.Vector3();
    for (let i = 0; i < cPos.count; i++) {
      const u = cUv.getX(i);
      colonCurve.getPointAt(Math.min(1, Math.max(0, u)), cp);
      cv.fromBufferAttribute(cPos, i);
      const dir = cv.clone().sub(cp);
      const haustra = 0.86 + 0.2 * Math.abs(Math.sin(u * Math.PI * 22));
      dir.multiplyScalar(haustra);
      cv.copy(cp).add(dir);
      cPos.setXYZ(i, cv.x, cv.y, cv.z);
    }
    colonGeo.computeVertexNormals();
    const colonMesh = new THREE.Mesh(colonGeo, colonMat);
    group.add(colonMesh);
    this._registerOrganMesh(colonMesh, 'intestines');

    // 中央盤繞曲折的小腸（空腸與迴腸）
    const smallIntestineMat = new THREE.MeshPhysicalMaterial({
      color: 0xfda4af,
      emissive: 0x4c0519,
      emissiveIntensity: 0.18,
      roughness: 0.4,
      clearcoat: 0.45
    });

    const siPts = [];
    const loops = 6;
    for (let i = 0; i <= 42; i++) {
      const t = i / 42;
      const y = 0.15 - t * 0.34;
      const x = Math.sin(t * Math.PI * loops) * 0.165;
      const z = 0.03 + Math.cos(t * Math.PI * loops * 2) * 0.045;
      siPts.push(new THREE.Vector3(x, y, z));
    }
    this.gutCurve = new THREE.CatmullRomCurve3(siPts);
    const siMesh = new THREE.Mesh(
      new THREE.TubeGeometry(this.gutCurve, 96, 0.034, 12, false),
      smallIntestineMat
    );
    group.add(siMesh);
    this._registerOrganMesh(siMesh, 'intestines');

    // 小腸內部營養素推進吸收金色微粒
    const gutCount = 48;
    const gPos = new Float32Array(gutCount * 3);
    for (let i = 0; i < gutCount; i++) {
      this.gutParticleOffsets.push(i / gutCount);
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
    this.gutParticles = new THREE.Points(
      gGeo,
      new THREE.PointsMaterial({
        color: 0xfde047,
        size: 0.032,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    group.add(this.gutParticles);
  }

  // 7. 雙側腎臟與輸尿管 (Kidneys) — 位於後腹腔，右腎 (-X) 略低於左腎 (+X)
  _buildKidneys() {
    const group = new THREE.Group();
    group.position.set(0, 2.58, -0.11);
    this.root.add(group);
    this.organGroups.set('kidneys', group);

    const kidneyMat = new THREE.MeshPhysicalMaterial({
      color: 0x9f1239,
      emissive: 0x3b0819,
      emissiveIntensity: 0.24,
      roughness: 0.36,
      clearcoat: 0.55
    });

    const ureterMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0x422006,
      roughness: 0.45,
      transparent: true,
      opacity: 0.78
    });

    const configs = [
      { side: -1, yOffset: -0.045 }, // 右腎 (-X) 受肝臟擠壓略低
      { side: 1, yOffset: 0.035 } // 左腎 (+X) 略高
    ];

    for (const cfg of configs) {
      // 蠶豆形腎臟幾何（內側腎門凹陷）
      const kGeo = new THREE.SphereGeometry(0.105, 24, 20);
      const pos = kGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        v.x *= 0.68;
        v.y *= 1.32;
        v.z *= 0.55;
        // 內側腎門凹入變形
        const inward = cfg.side === -1 ? v.x > 0 : v.x < 0;
        if (inward && Math.abs(v.y) < 0.09) {
          v.x -= cfg.side * -0.028 * (1 - Math.abs(v.y) / 0.09);
        }
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      kGeo.computeVertexNormals();
      const kidney = new THREE.Mesh(kGeo, kidneyMat.clone());
      kidney.position.set(cfg.side * 0.19, cfg.yOffset, 0);
      kidney.rotation.z = cfg.side * -0.18;
      group.add(kidney);
      this._registerOrganMesh(kidney, 'kidneys');

      // 輸尿管下行路徑
      const uCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cfg.side * 0.14, cfg.yOffset - 0.02, 0.01),
        new THREE.Vector3(cfg.side * 0.11, -0.28, 0.02),
        new THREE.Vector3(cfg.side * 0.05, -0.56, 0.06)
      ]);
      this.ureterCurves.push(uCurve);
      const ureter = new THREE.Mesh(new THREE.TubeGeometry(uCurve, 20, 0.011, 8, false), ureterMat);
      group.add(ureter);
      this._registerOrganMesh(ureter, 'kidneys');
    }

    // 膀胱半透明示意囊體（承接雙側輸尿管）
    const bladder = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 18, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0xfde68a,
        roughness: 0.35,
        transparent: true,
        opacity: 0.58
      })
    );
    bladder.scale.set(1.05, 0.85, 0.95);
    bladder.position.set(0, -0.6, 0.08);
    group.add(bladder);
    this._registerOrganMesh(bladder, 'kidneys');

    // 腎臟過濾與輸尿管粒子
    const uCount = 24;
    const uPos = new Float32Array(uCount * 3);
    for (let i = 0; i < uCount; i++) {
      this.urineOffsets.push({ curveIdx: i % 2, t: (i / uCount) % 1 });
    }
    const uGeo = new THREE.BufferGeometry();
    uGeo.setAttribute('position', new THREE.BufferAttribute(uPos, 3));
    this.urineParticles = new THREE.Points(
      uGeo,
      new THREE.PointsMaterial({
        color: 0xfef08a,
        size: 0.028,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    group.add(this.urineParticles);
  }

  // 取得指定器官的世界中心錨點（供 3D 標籤投影使用）
  getOrganWorldAnchor(organId, offset = [0, 0, 0]) {
    const g = this.organGroups.get(organId);
    const out = new THREE.Vector3();
    if (g) {
      g.getWorldPosition(out);
      out.x += offset[0];
      out.y += offset[1];
      out.z += offset[2];
    }
    return out;
  }

  // 每幀依據生理模擬引擎參數更新所有器官與微觀粒子動態！
  update(dt, physio) {
    const s = physio.state;
    const cPhase = physio.cardiacPhase;
    const rWave = physio.computeRespWave(physio.respPhase);

    // 1. 心臟雙相搏動：心房先在相位 ~0.88 收縮，心室在相位 0.0 ~ 0.25 強力收縮射血！
    if (this.heartChambers.ventricles) {
      const ventSystole = cPhase < 0.28 ? Math.sin((cPhase / 0.28) * Math.PI) : 0;
      const strokeAmp = 0.09 * (s.sv / 71);
      this.heartChambers.ventricles.scale.set(
        1 - ventSystole * strokeAmp,
        1 - ventSystole * strokeAmp * 0.7,
        1 + ventSystole * strokeAmp * 0.55
      );

      const atrialPhase = (cPhase + 0.14) % 1.0;
      const atrialSystole = atrialPhase < 0.2 ? Math.sin((atrialPhase / 0.2) * Math.PI) : 0;
      this.heartChambers.atria.scale.setScalar(1 - atrialSystole * 0.08);

      // 主動脈弓隨收縮壓脈動微幅擴張
      this.heartChambers.archMesh.scale.setScalar(1 + ventSystole * 0.045);
    }

    // 2. 肺臟隨潮氣量與呼吸相位真實擴張與下降（模擬橫膈膜與肋間肌運動）
    if (this.lungLobes.rightLung) {
      const expandX = 1 + rWave * 0.14;
      const expandY = 1 + rWave * 0.16;
      const expandZ = 1 + rWave * 0.15;
      this.lungLobes.rightLung.scale.set(expandX, expandY, expandZ);
      this.lungLobes.leftLung.scale.set(expandX, expandY, expandZ);
    }

    // 3. 胃平滑肌軸向行進蠕動波（Peristaltic Traveling Wave）
    if (this.stomachTubeMesh && this.stomachBasePositions) {
      const pos = this.stomachTubeMesh.geometry.attributes.position;
      const uv = this.stomachTubeMesh.geometry.attributes.uv;
      const base = this.stomachBasePositions;
      const cp = new THREE.Vector3();
      const v = new THREE.Vector3();
      const amp = 0.11 * Math.min(2.2, s.peristalsis / 3.0);

      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i);
        this.stomachCurve.getPointAt(Math.min(1, Math.max(0, u)), cp);
        v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]);
        const radial = v.sub(cp);
        const wave = 1 + Math.sin((u * 3.2 - physio.gastricPhase) * Math.PI * 2) * amp;
        radial.multiplyScalar(wave);
        pos.setXYZ(i, cp.x + radial.x, cp.y + radial.y, cp.z + radial.z);
      }
      pos.needsUpdate = true;
    }

    // 4. 肝臟代謝微光與膽囊收縮呼吸連動
    if (this.gallbladderMesh) {
      const bilePulse = 1 - Math.sin(physio.simTime * 2.4) * 0.06 * (s.portalFlow / 1.15);
      this.gallbladderMesh.scale.set(0.75 * bilePulse, 1.35 * bilePulse, 0.75 * bilePulse);
    }

    // 5. 大腦神經突觸閃爍跳躍（隨腦電頻率 eegHz 加速）
    if (this.synapsePoints) {
      const pos = this.synapsePoints.geometry.attributes.position;
      const col = this.synapsePoints.geometry.attributes.color;
      const freqScale = s.eegHz / 10.5;
      for (let i = 0; i < this.synapseMeta.length; i++) {
        const m = this.synapseMeta[i];
        const wave = 0.5 + 0.5 * Math.sin(physio.simTime * 5.5 * freqScale + m.phase);
        pos.setY(i, m.baseY + (wave - 0.5) * 0.025);
        col.setXYZ(i, 0.18 + wave * 0.65, 0.75 + wave * 0.25, 1.0);
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }

    // 6. 全身動靜脈與肝門靜脈血球粒子推進（流速正比於心輸出量 CO 與門靜脈流量）
    if (this.bloodParticles) {
      const pos = this.bloodParticles.geometry.attributes.position;
      const tmp = new THREE.Vector3();
      const flowSpeed = 0.34 * (s.co / 5.1);
      for (let i = 0; i < this.bloodParticleMeta.length; i++) {
        const meta = this.bloodParticleMeta[i];
        const pathObj = this.bloodPaths[meta.pathIndex];
        const rate =
          pathObj.type === 'portal'
            ? 0.32 * (s.portalFlow / 1.15)
            : flowSpeed * meta.speedFactor;
        meta.t = (meta.t + dt * rate) % 1.0;
        pathObj.curve.getPointAt(meta.t, tmp);
        pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
      }
      pos.needsUpdate = true;
    }

    // 7. 小腸營養粒子推進與雙側輸尿管濾液推進
    if (this.gutParticles && this.gutCurve) {
      const pos = this.gutParticles.geometry.attributes.position;
      const tmp = new THREE.Vector3();
      const gutRate = 0.08 * (s.peristalsis / 3.0);
      for (let i = 0; i < this.gutParticleOffsets.length; i++) {
        this.gutParticleOffsets[i] = (this.gutParticleOffsets[i] + dt * gutRate) % 1.0;
        this.gutCurve.getPointAt(this.gutParticleOffsets[i], tmp);
        pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
      }
      pos.needsUpdate = true;
    }

    if (this.urineParticles && this.ureterCurves.length === 2) {
      const pos = this.urineParticles.geometry.attributes.position;
      const tmp = new THREE.Vector3();
      const gfrRate = 0.28 * (s.gfr / 118);
      for (let i = 0; i < this.urineOffsets.length; i++) {
        const u = this.urineOffsets[i];
        u.t = (u.t + dt * gfrRate) % 1.0;
        this.ureterCurves[u.curveIdx].getPointAt(u.t, tmp);
        pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
      }
      pos.needsUpdate = true;
    }
  }
}
