/* 霧燈地牢模組：敵人基礎數值表（血量/速度/體型；大關成長倍率在 index spawnFoe） */
/* 比例（邏輯高600，參考元氣騎士）：玩家圖69x69=11.5%畫面高；
   小怪圖高54-61=9-10.2%、寬收窄至65-80（與玩家同級，不再橫向大球）；
   精英圖放大ELITE_SCALE約1.24倍（高約11.2-12.7%）；Boss圖高210-225=35-37.5%、約玩家3-3.25倍。
   sc=高度繪圖倍率；ws=寬度倍率（小怪非等比收窄）；r=判定半徑（Boss視覺放大、判定刻意小於圖面，玩家繞得過去）。 */
const ELITE_SCALE=1.24;
const FOE={
  chaser:{hp:9,r:28,speed:140,dmg:1,spr:'chaser',sc:2.15,ws:.82},
  spitter:{hp:8,r:28,speed:92,dmg:1,spr:'spitter',sc:2.0,ws:.86},
  dasher:{hp:11,r:29,speed:120,dmg:1,spr:'dasher',sc:2.25,ws:.74},
  boss:{hp:230,r:72,speed:82,dmg:1,spr:'boss',sc:2.47,ws:1},
  shield:{hp:20,r:32,speed:64,dmg:1,spr:'shield',sc:1.7,ws:.95},
  splitter:{hp:14,r:29,speed:128,dmg:1,spr:'splitter',sc:2.0,ws:.86},
  mini:{hp:4,r:19,speed:190,dmg:1,spr:'chaser',sc:1.35,ws:.9},
  sniper:{hp:12,r:28,speed:98,dmg:1,spr:'sniper',sc:1.65,ws:.95},
  boss2:{hp:340,r:74,speed:76,dmg:1,spr:'boss2',sc:2.47,ws:1},
  boss3:{hp:540,r:76,speed:66,dmg:1,spr:'boss3',sc:2.5,ws:1},
  boss1b:{hp:250,r:74,speed:58,dmg:1,spr:'boss1b',sc:2.47,ws:1},
  boss2b:{hp:320,r:68,speed:104,dmg:1,spr:'boss2b',sc:2.4,ws:1},
  boss3b:{hp:520,r:72,speed:72,dmg:1,spr:'boss3b',sc:2.47,ws:1},
};

/* Boss 招式表（照元氣騎士：每隻至少 4 招輪替不重複，半血狂暴加速＋新招；實作在 index updateBoss*） */
const BOSS_MOVES={
  boss:{moves:['ring','dash','aimed','summon'],enrage:['spiral']},       /* 霧團君主 */
  boss1b:{moves:['rocks','ring','boulders','slam','summon'],enrage:['rockrain']}, /* 苔蘚巨像 */
  boss2:{moves:['fan','ember','aimed','summon'],enrage:['nova']},        /* 燼心守衛 */
  boss2b:{moves:['teleport','fan','circles','aimed','summon'],enrage:['nova']}, /* 灰燼女巫 */
  boss3:{moves:['fan','ring','ice','aimed','summon'],enrage:['spiral']}, /* 星霜女王 */
  boss3b:{moves:['ring','laser','aimed','summon','teleport'],enrage:['duallaser']}, /* 虛空眼魔 */
};

/* 精英詞綴（照元氣騎士精英怪：不只是血厚，帶一種明顯特性＋顏色光圈辨識） */
const ELITE_TRAITS=[
  {id:'barrage',name:'彈幕精英',icon:'✦',color:'#ff8a3c'}, /* 週期環形彈幕 */
  {id:'swift',name:'疾行精英',icon:'»',color:'#8fe3ff'},   /* 移速大增 */
  {id:'armored',name:'厚甲精英',icon:'⬢',color:'#ffd23c'}, /* 週期護甲回血 */
];
