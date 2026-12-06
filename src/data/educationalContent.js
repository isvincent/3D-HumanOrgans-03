// 七大核心教學器官、六位醫療專家人物與五項動態實驗設備完整資料庫

export const ORGANS_DATA = [
  {
    id: 'brain',
    name: '大腦與腦幹',
    latin: 'Encephalon & Truncus Encephali',
    system: '中樞神經系統',
    badgeKey: 'eeg',
    anchorOffset: [0, 0.34, 0],
    cameraPos: [0.0, 5.15, 2.35],
    cameraTarget: [0.0, 4.72, 0.05],
    structures: ['額葉與運動皮質', '頂葉感覺皮質', '枕葉視覺區', '小腦平衡半球', '腦幹生命中樞'],
    summary:
      '大腦由約 860 億個神經元與數兆個突觸組成，雖僅佔體重約 2%，卻消耗全身約 20% 的氧氣與葡萄糖。腦幹中的延髓更直接調控呼吸節律與心率血壓。',
    physiology: [
      '動作電位透過鈉鉀離子通道（Hodgkin-Huxley 電生理模型）沿軸突快速傳導，並在突觸間隙釋放神經傳導物質。',
      '小腦位於後顱窩，負責協調骨骼肌精細運動、姿勢張力與身體平衡。',
      '下視丘與延髓構成自主神經中樞，整合體溫、睡眠清醒週期以及心血管反射。'
    ],
    experiment: {
      id: 'cognitive_burst',
      label: '觸發高強度認知突觸活化',
      toast: '已啟動認知負荷實驗：大腦皮質 γ/β 腦波頻率上升，腦血流量同步增加'
    },
    quiz: {
      question: '人體在安靜狀態下，大腦大約消耗全身多少比例的氧氣？',
      options: ['約 3%', '約 20%', '約 55%'],
      answerIndex: 1,
      explanation: '正確！大腦神經元維持膜電位需要大量 ATP，因此耗氧量高達全身約 20%。'
    }
  },
  {
    id: 'heart',
    name: '心臟與主動脈弓',
    latin: 'Cor & Arcus Aortae',
    system: '心血管循環系統',
    badgeKey: 'hr',
    anchorOffset: [-0.08, 0.22, 0.16],
    cameraPos: [0.45, 3.68, 2.15],
    cameraTarget: [0.06, 3.45, 0.08],
    structures: ['右心房與竇房結', '右心室與肺動脈幹', '左心房', '厚壁左心室', '主動脈弓三分支'],
    summary:
      '心臟是推動體循環與肺循環的雙幫浦肌肉器官。右心將缺氧血送往肺臟進行氣體交換，左心室則以高壓將充氧血經主動脈弓搏出至全身組織。',
    physiology: [
      '竇房結（SA Node）自發產生節律電訊號，經房室結與浦肯野纖維傳導，引發心房與心室依序收縮。',
      '第一心音（Lub）源自房室瓣（二尖瓣、三尖瓣）閉合；第二心音（Dub）源自動脈瓣（主動脈瓣、肺動脈瓣）閉合。',
      '依據法蘭克－史達林定律（Frank-Starling Law），舒張末期回心血量增加時，心肌收縮力與心搏量會自動提高。'
    ],
    experiment: {
      id: 'adrenaline_surge',
      label: '模擬交感神經腎上腺素刺激',
      toast: '已模擬腎上腺素釋放：竇房結放電加速，心肌收縮力與心輸出量顯著提升'
    },
    quiz: {
      question: '四個心腔之中，哪一個腔室的心肌壁最厚，負責將充氧血打向全身？',
      options: ['右心房', '右心室', '左心室'],
      answerIndex: 2,
      explanation: '正確！左心室必須克服全身體循環的高血管阻力（收縮壓約 120 mmHg），心肌厚度約為右心室的 3 倍。'
    }
  },
  {
    id: 'lungs',
    name: '肺臟與支氣管樹',
    latin: 'Pulmones & Arbor Bronchialis',
    system: '呼吸氣體交換系統',
    badgeKey: 'rr',
    anchorOffset: [0.32, 0.28, 0.1],
    cameraPos: [-0.35, 3.72, 2.55],
    cameraTarget: [0.0, 3.48, 0.02],
    structures: ['氣管軟骨環', '左右主支氣管', '右肺三葉（上・中・下）', '左肺二葉與心切跡', '約 3 億顆肺泡微血管網'],
    summary:
      '肺臟位於胸腔內，右肺分為三葉，左肺因禮讓偏左的心臟而形成「心切跡」並分為兩葉。氣道層層分支直達肺泡，總氣體交換表面積相當於半座網球場。',
    physiology: [
      '吸氣時橫膈膜收縮下降、外肋間肌提起肋骨籠，使胸膜腔負壓增大，空氣順壓力差流入肺泡。',
      '氧氣與二氧化碳透過菲克擴散定律（Fick’s Law）穿過僅 0.5 微米厚的肺泡－微血管膜完成氣體交換。',
      '第二型肺泡細胞分泌表面張力素（Surfactant），防止肺泡在呼氣末期塌陷。'
    ],
    experiment: {
      id: 'vital_capacity_breath',
      label: '執行最大肺活量深吸氣測試',
      toast: '正在執行深吸氣肺活量測試：胸廓擴張幅度與潮氣量（VT）提升至 1200 mL 以上'
    },
    quiz: {
      question: '為什麼人類左肺只有兩葉，且內側有一處明顯凹陷（心切跡）？',
      options: ['容納偏左的心尖與左心室', '容納肝臟左葉', '讓食道通過'],
      answerIndex: 0,
      explanation: '正確！心臟位於縱膈腔偏左處，因此左肺演化出心切跡，體積略小於右肺。'
    }
  },
  {
    id: 'liver',
    name: '肝臟與膽囊',
    latin: 'Hepar & Vesica Biliaris',
    system: '消化代謝與解毒系統',
    badgeKey: 'portal',
    anchorOffset: [-0.24, 0.16, 0.14],
    cameraPos: [-0.65, 3.05, 2.25],
    cameraTarget: [-0.14, 2.86, 0.08],
    structures: ['肝右大葉', '肝左小葉', '鐮狀韌帶', '肝門靜脈與肝動脈', '梨形膽囊與膽總管'],
    summary:
      '肝臟是人體最大的實質內臟與化學工廠，位於右上腹橫膈膜下方。它接收來自胃腸道的肝門靜脈血液，執行營養轉化、肝醣儲存、凝血因子合成與藥物解毒。',
    physiology: [
      '雙重血液供應：約 75% 血流來自富含營養素的「肝門靜脈」，25% 來自富含氧氣的「肝固有動脈」。',
      '肝細胞持續分泌膽汁並儲存濃縮於下方的翠綠色膽囊中，進食脂肪時膽囊收縮將膽汁排入十二指腸乳化脂質。',
      '透過細胞色素 P450 酵素系統代謝外來藥物，並經尿素循環將有毒的氨轉化為尿素由腎臟排出。'
    ],
    experiment: {
      id: 'bile_metabolism',
      label: '啟動門靜脈營養代謝與膽汁分泌',
      toast: '已活化肝臟代謝：肝門靜脈血流量上升，膽囊收縮排空膽汁進行脂質乳化'
    },
    quiz: {
      question: '膽汁是由哪一個器官製造，並儲存在膽囊中濃縮？',
      options: ['胰臟細胞製造', '肝臟細胞製造', '膽囊壁自行製造'],
      answerIndex: 1,
      explanation: '正確！膽汁由肝細胞製造分泌，膽囊負責儲存、濃縮並在進食後收縮排出。'
    }
  },
  {
    id: 'stomach',
    name: '胃（賁門至幽門）',
    latin: 'Gaster / Ventriculus',
    system: '上消化道系統',
    badgeKey: 'gastric',
    anchorOffset: [0.22, 0.16, 0.14],
    cameraPos: [0.68, 3.02, 2.15],
    cameraTarget: [0.16, 2.84, 0.08],
    structures: ['賁門括約肌', '胃底（氣室區）', '胃體與胃皺襞', '胃大彎與胃小彎', '幽門括約肌'],
    summary:
      '胃是位於左上腹的 J 型肌肉囊袋，具備縱走、環狀與斜走三層平滑肌，能透過強力的機械蠕動將食物磨碎，並與強酸胃液混合成食糜（Chyme）。',
    physiology: [
      '壁細胞分泌鹽酸（pH 1.5–2.0）殺滅細菌並活化胃蛋白酶原；主細胞分泌胃蛋白酶原初步分解蛋白質。',
      '黏液細胞分泌富含碳酸氫根的鹼性黏液屏障，保護胃壁不被自身的強酸與酵素消化。',
      '胃竇每分鐘產生約 3 次慢波節律蠕動，透過幽門括約肌分批定量將食糜送入十二指腸。'
    ],
    experiment: {
      id: 'gastric_peristalsis',
      label: '模擬進食後胃蠕動波與胃酸分泌',
      toast: '已啟動胃消化蠕動實驗：三層平滑肌收縮波振幅加倍，幽門分批排空加速'
    },
    quiz: {
      question: '胃壁比一般消化道多出哪一層平滑肌，使其能進行扭轉研磨運動？',
      options: ['內斜走肌層', '橫紋骨骼肌層', '軟骨支撐層'],
      answerIndex: 0,
      explanation: '正確！胃具備外縱走、中環狀、內斜走三層平滑肌，能執行高效率的機械攪拌研磨。'
    }
  },
  {
    id: 'intestines',
    name: '小腸與大腸系統',
    latin: 'Intestinum Tenue & Crassum',
    system: '消化吸收與腸道微生態系統',
    badgeKey: 'gut',
    anchorOffset: [0.0, 0.2, 0.18],
    cameraPos: [0.05, 2.48, 2.38],
    cameraTarget: [0.0, 2.32, 0.08],
    structures: ['十二指腸', '空腸與迴腸盤繞段', '環狀皺襞與指狀絨毛', '升・橫・降結腸框架', '乙狀結腸'],
    summary:
      '小腸全長約 5 至 6 公尺，藉由環狀皺襞、絨毛與微絨毛將吸收面積放大數百倍，負責人體 90% 以上的營養吸收；外圍ㄇ字形大腸則負責回收水分與電解質。',
    physiology: [
      '十二指腸匯集胰液（澱粉酶、脂肪酶、蛋白酶與碳酸氫鈉）與膽汁，中和胃酸並完成三大營養素化學分解。',
      '葡萄糖與胺基酸經小腸絨毛微血管進入肝門靜脈；長鏈脂肪酸則形成乳糜微粒經中央乳糜管進入淋巴系統。',
      '大腸結腸袋透過袋狀攪拌與集團蠕動吸收剩餘水分，並由共生菌群合成維生素 K 與短鏈脂肪酸。'
    ],
    experiment: {
      id: 'nutrient_absorption',
      label: '加速絨毛營養粒子推進與吸收',
      toast: '已強化腸道推進蠕動：小腸絨毛吸收流與肝門靜脈營養輸送同步加速'
    },
    quiz: {
      question: '人體絕大多數的葡萄糖、胺基酸與脂質是在哪一段消化道完成吸收？',
      options: ['胃體部', '小腸（空腸與迴腸）', '降結腸'],
      answerIndex: 1,
      explanation: '正確！小腸擁有密集的絨毛與微絨毛刷狀緣，是人體最核心的營養素吸收場所。'
    }
  },
  {
    id: 'kidneys',
    name: '雙側腎臟與輸尿管',
    latin: 'Renes & Ureteres',
    system: '泌尿過濾與體液恆定系統',
    badgeKey: 'gfr',
    anchorOffset: [0.28, 0.18, -0.08],
    cameraPos: [0.85, 2.75, -2.15],
    cameraTarget: [0.0, 2.58, -0.12],
    structures: ['左腎與右腎（右略低於左）', '腎皮質與腎髓質錐體', '約百萬個腎元與腎絲球', '腎動脈與腎靜脈', '雙側輸尿管'],
    summary:
      '雙側腎臟位於後腹腔脊椎兩側（因上方有大型肝臟，右腎位置略低於左腎）。每日過濾高達約 180 公升的血漿濾液，精準調節水分、電解質、酸鹼度與血壓。',
    physiology: [
      '心輸出量的 20%–25% 直接流入腎動脈，經腎絲球高壓微血管球過濾形成鮑氏囊原尿（正常 GFR 約 120 mL/min）。',
      '近曲小管、亨利氏套與集尿管再吸收 99% 的水分、葡萄糖與必需離子，最終每日僅排出約 1.5 公升尿液。',
      '分泌腎素（RAAS 系統）調控全身動脈血壓，並分泌紅血球生成素（EPO）刺激骨髓造血。'
    ],
    experiment: {
      id: 'renal_diuresis',
      label: '模擬大量飲水後腎絲球過濾提升',
      toast: '已模擬水合利尿反應：腎血流量與腎絲球過濾率（eGFR）上升，輸尿管排液加速'
    },
    quiz: {
      question: '在人體正常解剖位置中，為什麼右腎通常比左腎略微偏低？',
      options: ['因為右上腹有體積龐大的肝臟', '因為心臟壓迫左腎向上', '因為胃位於右側'],
      answerIndex: 0,
      explanation: '正確！右上腹腔由肝臟右大葉佔據，因此後腹腔的右腎解剖高度會比左腎低約 1–2 公分。'
    }
  }
];

export const CHARACTERS_DATA = [
  {
    id: 'dr_lin',
    name: '林宥辰 主任',
    role: '心臟血管內科主治醫師',
    location: '一樓中央心電監控站',
    linkedOrgan: 'heart',
    scenarioAction: 'exercise',
    outfit: { coat: '#f1f5f9', scrub: '#0284c7', hair: '#1e293b', stethoscope: true },
    position: [-2.45, 0.0, 2.15],
    rotationY: 0.72,
    cameraPos: [-1.15, 1.85, 3.85],
    cameraTarget: [-2.25, 1.35, 2.0],
    dialogue:
      '「歡迎來到人體生理觀測中心！請看中央人體胸腔偏左的心臟模型與我身旁的心電顯示器。心電圖上的 QRS 波代表心室去極化，緊接著左心室就會強力收縮把鮮紅充氧血打進主動脈弓。你可以點擊下方按鈕，跟我一起觀察運動時心率與心輸出量的耦合變化！」'
  },
  {
    id: 'prof_chen',
    name: '陳雅筑 教授',
    role: '計算神經科學與腦波專家',
    location: '三樓神經觀測懸挑天橋',
    linkedOrgan: 'brain',
    scenarioAction: 'cognitive_burst',
    outfit: { coat: '#f8fafc', scrub: '#6366f1', hair: '#292524', stethoscope: false },
    position: [2.05, 4.2, 0.65],
    rotationY: -1.25,
    cameraPos: [3.65, 5.55, 2.25],
    cameraTarget: [1.85, 5.3, 0.55],
    dialogue:
      '「從三樓天橋正好能平視大腦皮質的立體腦迴與閃爍的突觸電訊號！我們透過 Hodgkin-Huxley 與神經群體振盪模型即時追蹤腦電頻譜。當人體進入高專注或運動狀態時，皮質放電頻率與腦血流量都會同步攀升。」'
  },
  {
    id: 'rt_chang',
    name: '張哲維 治療師',
    role: '重症呼吸治療師',
    location: '二樓胸腔氣體交換廊道',
    linkedOrgan: 'lungs',
    scenarioAction: 'deep_breath',
    outfit: { coat: '#0f766e', scrub: '#14b8a6', hair: '#1c1917', stethoscope: true },
    position: [-2.35, 2.2, -0.45],
    rotationY: 1.45,
    cameraPos: [-3.95, 3.65, 1.15],
    cameraTarget: [-2.1, 3.35, -0.35],
    dialogue:
      '「在二樓觀測台可以清楚看見氣管軟骨環與左右肺葉隨呼吸起伏！注意看左肺內側為心臟預留的心切跡。試著切換『深呼吸訓練』，觀察潮氣量（VT）上升如何提升肺泡血氧交換效率並透過副交感神經穩定心率。」'
  },
  {
    id: 'res_wang',
    name: '王品妤 研究員',
    role: '肝膽胃腸與代謝動力學專家',
    location: '一樓東側消化代謝分析站',
    linkedOrgan: 'stomach',
    scenarioAction: 'digestion',
    outfit: { coat: '#f1f5f9', scrub: '#d97706', hair: '#3f2e21', stethoscope: false },
    position: [2.55, 0.0, 1.95],
    rotationY: -0.78,
    cameraPos: [3.95, 1.85, 3.55],
    cameraTarget: [2.35, 1.32, 1.85],
    dialogue:
      '「消化系統是一條精密協調的生物產線！左上腹的 J 型胃負責強酸殺菌與蠕動研磨，小腸絨毛吸收的養分則經由肝門靜脈直送右上腹的肝臟進行代謝與解毒。開啟『餐後消化』情境，就能看到內臟血流與蠕動波明顯增強！」'
  },
  {
    id: 'dr_wu',
    name: '吳承翰 醫師',
    role: '腎臟與體液恆定專科醫師',
    location: '一樓後側血液過濾與透析儀旁',
    linkedOrgan: 'kidneys',
    scenarioAction: 'renal_diuresis',
    outfit: { coat: '#f8fafc', scrub: '#0369a1', hair: '#18181b', stethoscope: true },
    position: [1.95, 0.0, -2.35],
    rotationY: -2.45,
    cameraPos: [3.25, 1.9, -3.95],
    cameraTarget: [1.75, 1.35, -2.15],
    dialogue:
      '「繞到人體背面，就能清楚觀察後腹腔的雙側蠶豆形腎臟！腎臟雖然不大，卻承接了將近四分之一的心輸出量。當動脈血壓波動時，腎元會即時調整腎絲球過濾率（eGFR）來守護全身水分與電解質平衡。」'
  },
  {
    id: 'eng_chao',
    name: '趙柏宇 組長',
    role: '生醫儀器與巡檢系統工程師',
    location: '一樓環形巡檢軌道區（動態巡視）',
    linkedOrgan: 'liver',
    scenarioAction: 'toggle_scanner',
    outfit: { coat: '#334155', scrub: '#eab308', hair: '#0f172a', stethoscope: false },
    position: [-0.2, 0.0, 3.65],
    rotationY: 3.14,
    patrol: true,
    cameraPos: [0.0, 2.05, 5.65],
    cameraTarget: [0.0, 1.35, 3.45],
    dialogue:
      '「我正在巡檢艙內的環形斷層雷射掃描儀、自主超音波推車與空中生理探測無人機！艙內所有大型曲面顯示器與機械設備都是即時運轉的，你可以點擊任何一台儀器切換運轉速率或啟動斷層掃描。」'
  }
];

export const EQUIPMENT_DATA = [
  {
    id: 'orbital_scanner',
    name: '環形斷層雷射掃描儀',
    category: '大型動態醫學影像設備',
    statusText: '升降掃描運轉中',
    cameraPos: [2.85, 3.85, 3.65],
    cameraTarget: [0.0, 3.2, 0.0],
    summary:
      '沿著中央生物觀測柱垂直升降並高速旋轉內環光學感測陣列，投射非侵入式水平斷層掃描光束，即時重建各器官立體體積與組織灌流數據。',
    controls: [
      { action: 'toggle_run', label: '暫停／啟動升降掃描' },
      { action: 'boost_speed', label: '切換高速螺旋掃描模式' }
    ]
  },
  {
    id: 'perfusion_rig',
    name: '體外循環與心肺灌流模擬機',
    category: '血流動力學實驗設備',
    statusText: '滾輪幫浦運轉中',
    cameraPos: [-4.35, 1.75, 1.65],
    cameraTarget: [-3.15, 1.05, 0.55],
    summary:
      '配置透明氧合儲血槽、旋轉式滾輪血液幫浦與往復式壓力調節活塞，用於同步驗證心輸出量（CO）與周邊血管阻力對動脈血壓波形的影響。',
    controls: [
      { action: 'toggle_run', label: '暫停／啟動灌流幫浦' },
      { action: 'boost_speed', label: '提高體外循環轉速' }
    ]
  },
  {
    id: 'centrifuge_arm',
    name: '自動檢體機械臂與高速離心機',
    category: '生醫檢驗自動化設備',
    statusText: '機械臂取樣與離心中',
    cameraPos: [4.45, 1.85, 1.15],
    cameraTarget: [3.25, 1.15, 0.25],
    summary:
      '多關節精密機械臂自動於檢體架與高速離心轉盤之間移載血液與生化試管，即時分離血漿以測定肝腎代謝指標、血糖與血氣濃度。',
    controls: [
      { action: 'toggle_run', label: '暫停／啟動機械臂與離心' },
      { action: 'boost_speed', label: '啟動 12,000 RPM 加速離心' }
    ]
  },
  {
    id: 'medical_cart',
    name: '自主巡檢超音波醫療推車',
    category: '無人搬運與行動診斷設備',
    statusText: '沿環形軌道巡航中',
    cameraPos: [2.45, 1.75, 4.45],
    cameraTarget: [0.8, 0.85, 2.8],
    summary:
      '搭載床邊彩色杜卜勒超音波顯示器、輸液幫浦與急救藥盒的自主移動推車，沿著一樓防靜電環形導引線自動巡航支援各臨床工作站。',
    controls: [
      { action: 'toggle_run', label: '駐停推車／恢復環艙巡航' },
      { action: 'boost_speed', label: '切換快速支援巡航速度' }
    ]
  },
  {
    id: 'bio_drone',
    name: '光學生物遙測巡航無人機',
    category: '空中多光譜感測器',
    statusText: '環繞飛行偵測中',
    cameraPos: [-2.45, 4.55, 2.95],
    cameraTarget: [-0.6, 3.85, 0.6],
    summary:
      '配備四軸靜音旋翼與紅外線熱成像鏡頭的微型遙測飛行器，在二樓與三樓觀測空域環繞人體飛行，持續回傳體表微循環與器官代謝熱分佈。',
    controls: [
      { action: 'toggle_run', label: '懸停定點／恢復環繞飛行' },
      { action: 'boost_speed', label: '切換高速軌道巡檢' }
    ]
  }
];
