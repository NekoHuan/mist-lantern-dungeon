/* 霧燈地牢模組：天賦池（骨架照元氣騎士天賦/Buff，名稱原創）
   查證（Soul Knight Wiki Buffs/天賦頁）：三選一隨機抽取，不依職業/目前武器加權；
   散射只增加散彈槍類子彈、射速（Rapid Fire）全武器含法杖/弓/近戰揮速、
   法杖類靠法杖加強與元素暴擊、沒有「法杖子彈+1」天賦；已有天賦不重複出現
   （本作少數可疊加天賦以 max 上限控制）。apply 在選天賦時呼叫，player 為主程式全域。
   req 僅標示適用範圍供稽核，抽取不依 req 過濾（照原作純隨機）。
   文案照原作短句直述：不加括號標示、不寫適用職業/武器贅字；數值依本作
   生命/能量尺度映射（原作生命+4→+1心、能量+100→+55、冷卻-2秒、散彈+2）。 */
/* ===== 天賦三選一（每大關 x-1、x-3 小關結束）===== */
const TALENTS=[
  {id:'fireGuard',max:1,icon:'🔥',name:'燼火護符',desc:'降低爆炸傷害並免疫火焰，對敵人火焰傷害提升',apply:()=>{player.immuneFire=true;player.fireDmgMul=(player.fireDmgMul||1)*1.5}},
  {id:'hp',max:1,icon:'❤️',name:'強健體魄',desc:'提升生命值上限',apply:()=>{player.maxHp++}},
  {id:'shield',max:1,icon:'🛡️',name:'厚重護盾',desc:'護盾 +1',apply:()=>{player.maxShield++;player.shield++}},
  {id:'energy',max:1,icon:'🔷',name:'星能擴充',desc:'能量上限 +55',apply:()=>{player.maxEnergy+=55;player.energy+=55}},
  {id:'crit',max:2,icon:'💥',name:'致命一擊',desc:'子彈更容易暴擊',apply:()=>player.crit+=.1},
  {id:'frostGuard',max:1,icon:'❄️',name:'霜雪護符',desc:'免疫冰凍，對敵人的冰凍時間增加',apply:()=>player.immuneFreeze=true},
  {id:'dash',max:1,icon:'⚡',name:'技能精通',desc:'減少技能冷卻時間',apply:()=>{const b=skillBaseCd();player.skillCdMul*=(b>3?Math.max(3,b-2)/b:1);player.skillCdMax=skillBaseCd()*player.skillCdMul}},
  {id:'poisonGuard',max:1,icon:'☠️',name:'毒霧護符',desc:'免疫毒氣及減速，對敵人毒氣傷害提升',apply:()=>{player.immunePoison=true;player.slowImmune=true;player.poisonMul=(player.poisonMul||1)*1.5}},
  {id:'kenergy',max:1,icon:'🔋',name:'星能回收',desc:'擊殺敵人回復能量',apply:()=>player.killEnergy+=2},
  {id:'shieldGuard',max:1,icon:'🔵',name:'霧藍護符',desc:'護盾被破壞時將不受到任何額外傷害',apply:()=>player.armorBlock=true},
  {id:'discount',max:1,icon:'🏷️',name:'熟客折扣',desc:'商店打 5 折',apply:()=>player.discount=.5},
  {id:'firerate',max:2,icon:'🔥',name:'連射精通',desc:'攻擊速度提升',apply:()=>player.fireRateMul*=1.15},
  {id:'multishot',max:1,req:'scatter',icon:'✨',name:'散射星塵',desc:'增加散射武器的子彈數量',apply:()=>player.extraPellets+=2},
  {id:'pierce',max:1,req:'ranged',icon:'🎯',name:'穿透箭心',desc:'子彈暴擊會穿透敵人',apply:()=>player.critPierce=true},
  {id:'bounce',max:2,req:'ranged',icon:'🪃',name:'彈跳星軌',desc:'子彈擁有彈射效果',apply:()=>player.bounce++},
  {id:'vampire',max:3,icon:'🌹',name:'星露汲取',desc:'擊殺敵人機率回復生命',apply:()=>player.lifesteal+=.08},
  {id:'trapGuard',max:1,icon:'🗡️',name:'尖刺護符',desc:'免疫陷阱及碰撞傷害',apply:()=>player.immuneTrap=true},
  {id:'meleeReach',max:1,req:'melee',icon:'🗡️',name:'劍氣縱橫',desc:'提升近戰武器的攻擊範圍',apply:()=>{player.meleeReachMul=(player.meleeReachMul||1)*1.2 /* 照原作近戰範圍+20% */}},
  {id:'magicDmg',max:1,req:'magic',icon:'🪄',name:'星紋共鳴',desc:'加強法杖武器',apply:()=>player.magicDmgMul=(player.magicDmgMul||1)*1.25},
  /* 以下為本批對照元氣騎士天賦池補齊（原作有、本作缺） */
  {id:'potionBoost',max:1,icon:'🧪',name:'藥劑精通',desc:'提升藥水恢復能力',apply:()=>player.potionMul=2},
  {id:'healthOrb',max:1,icon:'🩸',name:'血珠凝結',desc:'擊殺敵人可能掉落愛心',apply:()=>player.healthOrb=.15},
  {id:'energyOrb',max:1,icon:'🔵',name:'能量珠凝結',desc:'擊殺敵人可能掉落能量晶',apply:()=>player.energyOrb=.20},
  {id:'slowBullet',max:1,icon:'🧲',name:'緩彈磁場',desc:'敵人子彈變慢，拾取範圍提升',apply:()=>player.slowBullet=.75},
  {id:'stardustGain',max:1,icon:'✨',name:'星屑豐收',desc:'結算時獲得更多星屑',apply:()=>player.stardustMul=1.3},
  {id:'crateLoot',max:1,icon:'📦',name:'補給木箱',desc:'打破木箱可能掉落恢復藥水',apply:()=>player.crateLoot=true},
  {id:'shieldBlast',max:1,icon:'💫',name:'護盾衝擊',desc:'護盾破壞時釋放衝擊波',apply:()=>player.shieldBlast=true},
  {id:'meleeReflect',max:1,req:'melee',icon:'🪞',name:'近戰反彈',desc:'使用近戰武器反彈子彈',apply:()=>player.meleeReflect=true},
  {id:'charge',max:1,req:'charge',icon:'🏹',name:'蓄力精通',desc:'蓄力速度變為兩倍',apply:()=>player.chargeMul=2},
  {id:'extraWeapon',max:1,icon:'🎒',name:'三武器欄',desc:'能額外攜帶一把武器',apply:()=>{while(player.weapons.length<3)player.weapons.push(null)}},
];
/* 抽取規則（照元氣騎士）：純隨機三選一、不依職業/武器加權或過濾；
   已達上限（max）的天賦不再出現，其餘等機率。 */
function talentPool(){
  const owned={};for(const id of (player.talents||[]))owned[id]=(owned[id]||0)+1;
  return TALENTS.filter(t=>(owned[t.id]||0)<(t.max||1)&&!(t.id==='meleeReflect'&&player.char==='assassin')); /* 刺客被動已有近戰反彈，照原作不再重複抽到 */
}
function drawTalents(n){
  const pool=talentPool().slice(),out=[];
  while(out.length<(n||3)&&pool.length)
    out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  return out;
}

/* 舊自創天賦遷移：舊存檔 id 對應原作天賦，效果旗標補上、舊數值加成保留不遺失 */
const TALENT_MIGRATE={speed:'fireGuard',dmg:'frostGuard',bspd:'poisonGuard',sregen:'shieldGuard',bigbullet:'trapGuard'};
function migrateTalents(list){
  const out=[];for(const id of (list||[])){const m=TALENT_MIGRATE[id]||id;if(!out.includes(m))out.push(m)}return out;
}
function applyTalentFlags(){
  /* 續玩重建：元素倍率=角色被動×天賦，不可只取 max 或漏掉（毒傷/暴擊穿透曾在續玩遺失） */
  const has=id=>(player.talents||[]).includes(id);
  const c=(typeof CHARACTERS!=='undefined'&&CHARACTERS[player.char])||{};
  player.fireDmgMul=(c.fireDmgMul||1)*(has('fireGuard')?1.5:1);
  player.poisonMul=(c.poisonMul||1)*(has('poisonGuard')?1.5:1);
  if(has('pierce'))player.critPierce=true;
  if(has('fireGuard'))player.immuneFire=true;
  if(has('frostGuard'))player.immuneFreeze=true;
  if(has('poisonGuard')){player.immunePoison=true;player.slowImmune=true}
  if(has('shieldGuard'))player.armorBlock=true;
  if(has('trapGuard'))player.immuneTrap=true;
  player.chargeMul=has('charge')?2:1; /* 蓄力精通照原作兩倍，舊存檔1.35自動升級 */
  player.meleeReflect=!!c.meleeReflect||has('meleeReflect'); /* 刺客被動本身就是近戰反彈，不靠天賦才生效 */
}
