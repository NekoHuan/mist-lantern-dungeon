/* 霧燈地牢模組：天賦池（照元氣騎士常見天賦：傷害/射速/暴擊/散射/穿透/反彈/子彈變大/護盾/移速/能量/擊殺回復，名稱原創）
   apply 在選天賦時呼叫，player 為主程式全域。 */
/* ===== 天賦三選一（每大關 x-1、x-3 小關結束）===== */
const TALENTS=[
  {id:'speed',icon:'💨',name:'疾風步',desc:'移動速度 +10%',apply:()=>player.speedMul*=1.1},
  {id:'hp',icon:'❤️',name:'強健體魄',desc:'最大生命 +1 並回滿',apply:()=>{player.maxHp++;player.hp=player.maxHp}},
  {id:'shield',icon:'🛡️',name:'厚重護盾',desc:'護盾上限 +2 並補滿',apply:()=>{player.maxShield+=2;player.shield=player.maxShield}},
  {id:'energy',icon:'🔷',name:'星能擴充',desc:'能量上限 +30 並補滿',apply:()=>{player.maxEnergy+=30;player.energy=player.maxEnergy}},
  {id:'crit',icon:'💥',name:'致命一擊',desc:'暴擊率 +10%（暴擊 2 倍傷害）',apply:()=>player.crit+=.1},
  {id:'dmg',icon:'⚔️',name:'武器精通',desc:'所有武器傷害提升，強力武器加更多',apply:()=>player.dmgBonus+=1},
  {id:'dash',icon:'⚡',name:'技能精通',desc:'技能冷卻 -30%',apply:()=>{player.skillCdMul*=.7;player.skillCdMax=skillBaseCd()*player.skillCdMul}},
  {id:'bspd',req:'ranged',icon:'🚀',name:'疾風彈',desc:'子彈速度 +30%',apply:()=>player.bulletSpdMul*=1.3},
  {id:'kenergy',icon:'🔋',name:'星能回收',desc:'擊殺敵人回復 4 能量',apply:()=>player.killEnergy+=4},
  {id:'sregen',icon:'💠',name:'護盾再生',desc:'護盾更快開始回復、回復加倍',apply:()=>{player.shieldDelay=Math.max(2,player.shieldDelay-2.5);player.shieldRate*=2}},
  {id:'discount',icon:'🏷️',name:'熟客折扣',desc:'商店全部打 8 折',apply:()=>player.discount=Math.min(.5,player.discount+.2)},
  {id:'firerate',icon:'🔥',name:'連射精通',desc:'射速 +15%',apply:()=>player.fireRateMul*=1.15},
  {id:'multishot',req:'scatter',icon:'✨',name:'散射星塵',desc:'散射型武器子彈數量 +1',apply:()=>player.extraPellets++},
  {id:'pierce',req:'ranged',icon:'🎯',name:'穿透箭心',desc:'子彈穿透 +1 名敵人',apply:()=>player.pierceBonus++},
  {id:'bounce',req:'ranged',icon:'🪃',name:'彈跳星軌',desc:'子彈撞牆反彈 1 次',apply:()=>player.bounce++},
  {id:'vampire',icon:'🌹',name:'星露汲取',desc:'擊殺 8% 機率回復 1 顆心',apply:()=>player.lifesteal+=.08},
  {id:'bigbullet',req:'ranged',icon:'🔮',name:'巨星彈頭',desc:'子彈變大 35%，更容易命中',apply:()=>player.bulletSizeMul*=1.35},
  {id:'meleeReach',req:'melee',icon:'🗡️',name:'劍氣縱橫',desc:'近戰武器揮擊範圍 +35%、傷害提升',apply:()=>{player.meleeReachMul=(player.meleeReachMul||1)*1.35;player.dmgBonus+=.5}},
  {id:'magicDmg',req:'magic',icon:'🔮',name:'星紋共鳴',desc:'法杖類武器傷害 +25%',apply:()=>player.magicDmgMul=(player.magicDmgMul||1)*1.25},
];
