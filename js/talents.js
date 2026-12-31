/* 霧燈地牢模組：天賦池（骨架照元氣騎士天賦/Buff，名稱原創）
   查證（Soul Knight Wiki Buffs/天賦頁）：三選一隨機抽取，不依職業/目前武器加權；
   散射只增加散彈槍類子彈、射速（Rapid Fire）全武器含法杖/弓/近戰揮速、
   法杖類靠法杖加強與元素暴擊、沒有「法杖子彈+1」天賦；已有天賦不重複出現
   （本作少數可疊加天賦以 max 上限控制）。apply 在選天賦時呼叫，player 為主程式全域。
   req 僅標示適用範圍供文案/稽核，抽取不依 req 過濾（照原作純隨機）。 */
/* ===== 天賦三選一（每大關 x-1、x-3 小關結束）===== */
const TALENTS=[
  {id:'speed',max:2,icon:'💨',name:'疾風步',desc:'移動速度 +10%（全職業）',apply:()=>player.speedMul*=1.1},
  {id:'hp',max:2,icon:'❤️',name:'強健體魄',desc:'最大生命 +1 並回滿',apply:()=>{player.maxHp++;player.hp=player.maxHp}},
  {id:'shield',max:2,icon:'🛡️',name:'厚重護盾',desc:'護盾上限 +2 並補滿',apply:()=>{player.maxShield+=2;player.shield=player.maxShield}},
  {id:'energy',max:2,icon:'🔷',name:'星能擴充',desc:'能量上限 +30 並補滿',apply:()=>{player.maxEnergy+=30;player.energy=player.maxEnergy}},
  {id:'crit',max:2,icon:'💥',name:'致命一擊',desc:'暴擊率 +10%（所有武器，暴擊 2 倍傷害）',apply:()=>player.crit+=.1},
  {id:'dmg',max:3,icon:'⚔️',name:'武器精通',desc:'所有武器傷害提升，強力武器加更多',apply:()=>player.dmgBonus+=1},
  {id:'dash',max:1,icon:'⚡',name:'技能精通',desc:'技能冷卻 -30%（全職業）',apply:()=>{player.skillCdMul*=.7;player.skillCdMax=skillBaseCd()*player.skillCdMul}},
  {id:'bspd',max:1,req:'ranged',icon:'🚀',name:'疾風彈',desc:'子彈速度 +30%（遠程武器）',apply:()=>player.bulletSpdMul*=1.3},
  {id:'kenergy',max:1,icon:'🔋',name:'星能回收',desc:'擊殺敵人回復 4 能量',apply:()=>player.killEnergy+=4},
  {id:'sregen',max:1,icon:'💠',name:'護盾再生',desc:'護盾更快開始回復、回復加倍',apply:()=>{player.shieldDelay=Math.max(2,player.shieldDelay-2.5);player.shieldRate*=2}},
  {id:'discount',max:1,icon:'🏷️',name:'熟客折扣',desc:'商店全部打 5 折（照元氣騎士減價天賦）',apply:()=>player.discount=.5},
  {id:'firerate',max:2,icon:'🔥',name:'連射精通',desc:'射速 +15%（所有武器含法杖/法球/近戰揮速）',apply:()=>player.fireRateMul*=1.15},
  {id:'multishot',max:2,req:'scatter',icon:'✨',name:'散射星塵',desc:'散射型武器子彈 +1（霰彈/毒霧瓶；法杖不適用）',apply:()=>player.extraPellets++},
  {id:'pierce',max:3,req:'ranged',icon:'🎯',name:'穿透箭心',desc:'子彈穿透 +1 名敵人（遠程武器）',apply:()=>player.pierceBonus++},
  {id:'bounce',max:2,req:'ranged',icon:'🪃',name:'彈跳星軌',desc:'子彈撞牆反彈 1 次（弓/燈炮不反彈）',apply:()=>player.bounce++},
  {id:'vampire',max:3,icon:'🌹',name:'星露汲取',desc:'擊殺 8% 機率回復 1 顆心',apply:()=>player.lifesteal+=.08},
  {id:'bigbullet',max:2,req:'ranged',icon:'🔮',name:'巨星彈頭',desc:'子彈變大 35%，更容易命中（遠程武器）',apply:()=>player.bulletSizeMul*=1.35},
  {id:'meleeReach',max:1,req:'melee',icon:'🗡️',name:'劍氣縱橫',desc:'近戰武器揮擊範圍 +35%、傷害提升',apply:()=>{player.meleeReachMul=(player.meleeReachMul||1)*1.35;player.dmgBonus+=.5}},
  {id:'magicDmg',max:1,req:'magic',icon:'🪄',name:'星紋共鳴',desc:'法杖/法球傷害 +25%（照元氣騎士法杖加強）',apply:()=>player.magicDmgMul=(player.magicDmgMul||1)*1.25},
  /* 以下為本批對照元氣騎士天賦池補齊（原作有、本作缺） */
  {id:'potionBoost',max:1,icon:'🧪',name:'藥劑精通',desc:'藥水回復加倍（回復/能量藥水）',apply:()=>player.potionMul=2},
  {id:'healthOrb',max:1,icon:'🩸',name:'血珠凝結',desc:'擊殺敵人額外機率掉落愛心',apply:()=>player.healthOrb=.12},
  {id:'energyOrb',max:1,icon:'🔵',name:'能量珠凝結',desc:'擊殺敵人額外機率掉落能量晶',apply:()=>player.energyOrb=.25},
  {id:'slowBullet',max:1,icon:'🧲',name:'緩彈磁場',desc:'敵人子彈變慢、拾取吸附範圍變大',apply:()=>player.slowBullet=.75},
  {id:'stardustGain',max:1,icon:'✨',name:'星屑豐收',desc:'本局結算星屑 +30%',apply:()=>player.stardustMul=1.3},
  {id:'crateLoot',max:1,icon:'📦',name:'補給木箱',desc:'打破木箱額外掉落藥水或能量晶',apply:()=>player.crateLoot=true},
  {id:'shieldBlast',max:1,icon:'💫',name:'護盾衝擊',desc:'護盾被打空時釋放衝擊波、清除周圍敵彈',apply:()=>player.shieldBlast=true},
  {id:'meleeReflect',max:1,req:'melee',icon:'🪞',name:'近戰反彈',desc:'近戰揮擊把敵彈反彈回去傷敵',apply:()=>player.meleeReflect=true},
  {id:'charge',max:1,req:'charge',icon:'🏹',name:'蓄力精通',desc:'蓄力武器（冰晶短弓）射速 +35%',apply:()=>player.chargeMul=1.35},
  {id:'extraWeapon',max:1,icon:'🎒',name:'三武器欄',desc:'可額外攜帶一把武器（共 3 把）',apply:()=>{while(player.weapons.length<3)player.weapons.push(null)}},
];
/* 抽取規則（照元氣騎士）：純隨機三選一、不依職業/武器加權或過濾；
   已達上限（max）的天賦不再出現，其餘等機率。 */
function talentPool(){
  const owned={};for(const id of (player.talents||[]))owned[id]=(owned[id]||0)+1;
  return TALENTS.filter(t=>(owned[t.id]||0)<(t.max||1));
}
function drawTalents(n){
  const pool=talentPool().slice(),out=[];
  while(out.length<(n||3)&&pool.length)
    out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  return out;
}
