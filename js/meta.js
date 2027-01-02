/* 霧燈地牢模組：局外資源「星屑」（骨架照元氣騎士寶石/扭蛋機/保險箱，名稱美術原創）
   星屑每局結算（死亡/通關）帶回小屋本機保存；扭蛋花星屑抽下一局開局獎勵；
   保險箱花星屑升級、每局開局帶初始金幣；成就里程碑給星屑。
   金幣/武器/天賦維持局內資源、每局重置（照元氣騎士）。主程式只呼叫本模組入口。 */
const META_KEY='mistLanternMetaV1';
const GACHA_COST=50;
const SKILL_UP_COST=300; /* 對照原作技能升級 2500 寶石，映射本作結算量（通關約150-190星屑）：約兩局通關買一個角色 */ /* 對照原作扭蛋 200 藍幣，映射本作結算量：通關約 150 星屑≈3 抽 */
const SAFE_COSTS=[40,80,140,220,320];        /* 保險箱升級費（星屑），共 5 級 */
const SAFE_COINS=[0,10,20,35,55,80];         /* 各級開局初始金幣 */
const MILESTONE_REWARDS={
  kills100:30,
  kills1000:120,
  kills10000:600,
  elite50:80,
  elite250:250,
  boss10:100,
  boss50:350,
  critKills100:80,
  meleeKills300:100,
  scatterKills300:100,
  magicKills300:100,
  gunKills1000:150,
  clear1:50,
  clear5:200,
  clear10:400,
  clear20:700,
  allChars:300,
  runs25:80,
  speed20:200,
  speed15:350,
  noHitClear:500,
  statueClear:100,
  fullHpClear:150,
  hardNoHitClear:900,
  lowHpClear:300,
  noShopClear:250,
  noSkillClear:300,
  pistolOnlyClear:500,
  meleeOnlyClear:400,
  bossNoHit:200,
  deaths10:50,
  hardClear:300,
  hardClear5:600,
  hardCharsAll:800,
  hardKills1000:250,
  hardBoss10:300,
  hardSpeed23:500,
  dailyClear:80,
  daily7:250,
  dailyHardClear:300,
  rushClear:150,
  rush5:400,
  rushHardClear:500,
  rushS:350,
  endless10:150,
  endless20:350,
  endless30:700,
  skill100:60,
  skill500:180,
  skill1000:350,
  statueTrigger50:80,
  statueTrigger200:220,
  talents50:100,
  talentsAll:400,
  skillUpsAll:500,
  coinsEarned5000:150,
  coinsHeld300:100,
  coinsHeld500:250,
  shopBuys10:60,
  shopBuys30:150,
  shopSpent2000:150,
  gacha10:60,
  gacha30:180,
  safeMax:250,
  weapons10:60,
  weapons25:180,
  weaponsAll:600,
  rarityPurple:40,
  rarityOrange:100,
  rarityRed:250,
  rarityAll:200,
  statue1:30,
  statue5:120,
  statueAll:400,
  chars3:120,
  charsAll:400,
  chests25:100,
  crates100:80,
  hearts50:80,
  crystals500:120,
  npc20:80};
let _meta=null;
function loadMeta(){
  if(_meta)return _meta;
  let m=null;
  try{m=JSON.parse(localStorage.getItem(META_KEY)||'null')}catch(e){}
  _meta={stardust:0,safeLv:0,claimed:[],pending:null,skillUps:{},unlockedChars:{knight:true}};
  if(m&&typeof m==='object'){
    _meta.stardust=Math.max(0,Math.floor(m.stardust)||0);
    _meta.safeLv=Math.min(SAFE_COSTS.length,Math.max(0,Math.floor(m.safeLv)||0));
    if(Array.isArray(m.claimed))_meta.claimed=m.claimed.filter(x=>typeof x==='string');
    if(m.skillUps&&typeof m.skillUps==='object')
      for(const k of Object.keys(m.skillUps))if(m.skillUps[k])_meta.skillUps[k]=true;
    if(m.unlockedChars&&typeof m.unlockedChars==='object')
      for(const k of Object.keys(m.unlockedChars))if(m.unlockedChars[k])_meta.unlockedChars[k]=true;
    if(m.pending&&typeof m.pending==='object')
      _meta.pending={weapon:typeof m.pending.weapon==='string'?m.pending.weapon:null,
        coins:Math.max(0,Math.floor(m.pending.coins)||0),potion:!!m.pending.potion};
  }
  return _meta;
}
function saveMeta(){try{localStorage.setItem(META_KEY,JSON.stringify(loadMeta()))}catch(e){}}
function metaStardust(){return loadMeta().stardust}
function addStardust(n){const m=loadMeta();m.stardust=Math.max(0,m.stardust+Math.floor(n||0));saveMeta();return m.stardust}
function spendStardust(n){
  const m=loadMeta();if(m.stardust<n)return false;
  m.stardust-=n;saveMeta();return true;
}
/* 結算星屑：擊殺/進度/Boss/通關，挑戰 x1.5。回傳明細，主程式負責只發一次 */
function settleStardust(o){
  const parts=[];
  const add=(label,v)=>{if(v>0)parts.push({label,v})};
  if(o.mode==='endless'){ /* 守護神殿照原作結算結構映射星屑：守住波次＋剩餘金幣10%＋擊殺20% */
    add('守住波次',(o.wave||0)*3);add('剩餘金幣',Math.floor((o.coins||0)*.1));
    add('擊殺',Math.floor((o.kills||0)*.2));add('擊敗 Boss',(o.bossKills||0)*8)}
  else add('擊殺',Math.floor((o.kills||0)/4));
  if(o.mode==='bossrush'){add('擊敗 Boss',(o.bossKills||0)*15);if(o.win)add('連戰通關',30)}
  else if(o.mode!=='endless'){
    add('到達關卡',((o.act-1)*5+o.stage)*4);
    add('擊敗 Boss',(o.bossKills||0)*12);
    if(o.win)add('通關',40);
    if(o.win&&o.daily)add('每日挑戰',20);
  }
  let gain=parts.reduce((s,p)=>s+p.v,0);
  if(o.hard&&gain>0){const bonus=Math.round(gain*.5);parts.push({label:'挑戰加成',v:bonus});gain+=bonus}
  if(o.mul&&o.mul>1&&gain>0){const bonus=Math.round(gain*(o.mul-1));parts.push({label:'星屑豐收',v:bonus});gain+=bonus}
  const total=addStardust(gain);
  return{gain,total,parts};
}
/* 成就里程碑領星屑（只領一次，claimed 保存） */
function claimMilestones(records,milestones){
  const m=loadMeta(),got=[];
  for(const ms of milestones){
    const reward=MILESTONE_REWARDS[ms.id]||0;
    if(reward&&!m.claimed.includes(ms.id)&&ms.get(records)>=ms.goal){
      m.claimed.push(ms.id);m.stardust+=reward;
      got.push({name:ms.name,reward});
    }
  }
  if(got.length)saveMeta();
  return got;
}
function milestoneReward(id){return MILESTONE_REWARDS[id]||0}
function milestoneClaimed(id){return loadMeta().claimed.includes(id)}
/* 扭蛋：花星屑抽下一局開局獎勵（武器 40%/金幣 25%/星能藥水 15%/星屑返還 20%） */
function rollGacha(weaponPool,weaponNames,pickFn){
  if(!spendStardust(GACHA_COST))return null;
  if(typeof recordStat==='function')recordStat('gachaRolls');
  const m=loadMeta();
  if(!m.pending)m.pending={weapon:null,coins:0,potion:false};
  const roll=Math.random();
  let r;
  if(roll<.40&&weaponPool&&weaponPool.length&&!m.pending.weapon){
    const w=pickFn?pickFn(weaponPool):weaponPool[Math.floor(Math.random()*weaponPool.length)];
    m.pending.weapon=w;
    r={kind:'weapon',icon:'⚔️',title:'抽到武器！',
       desc:'下一局開局帶「'+(weaponNames[w]||w)+'」進地牢'};
  }else if(roll<.65||m.pending.weapon){
    const coins=30+Math.floor(Math.random()*31);
    m.pending.coins+=coins;
    r={kind:'coins',icon:'🪙',title:'抽到金幣！',desc:'下一局開局金幣 +'+coins};
  }else if(roll<.80){
    m.pending.potion=true;
    r={kind:'potion',icon:'🧪',title:'抽到星能藥水！',desc:'下一局能量上限 +40'};
  }else{
    const back=20+Math.floor(Math.random()*21);
    m.stardust+=back;
    r={kind:'refund',icon:'✨',title:'星屑返還',desc:'返還 '+back+' 星屑'};
  }
  saveMeta();
  return r;
}
function pendingText(weaponNames){
  const p=loadMeta().pending;if(!p)return'';
  const bits=[];
  if(p.weapon)bits.push('武器「'+(weaponNames[p.weapon]||p.weapon)+'」');
  if(p.coins)bits.push('金幣 +'+p.coins);
  if(p.potion)bits.push('能量上限 +40');
  return bits.join('・');
}
/* 保險箱升級：花星屑，每局開局初始金幣遞增（照元氣騎士保險箱） */
function safeInfo(){
  const m=loadMeta();
  return{lv:m.safeLv,maxLv:SAFE_COSTS.length,coins:SAFE_COINS[m.safeLv],
    nextCost:m.safeLv<SAFE_COSTS.length?SAFE_COSTS[m.safeLv]:null,
    nextCoins:m.safeLv<SAFE_COSTS.length?SAFE_COINS[m.safeLv+1]:null};
}
function upgradeSafe(){
  const info=safeInfo();
  if(info.nextCost===null)return{ok:false,msg:'保險箱已滿級（開局金幣 '+info.coins+'）'};
  if(!spendStardust(info.nextCost))
    return{ok:false,msg:'星屑不足：升級需要 '+info.nextCost+'，你有 '+metaStardust()};
  loadMeta().safeLv++;saveMeta();
  const now=safeInfo();
  return{ok:true,msg:'保險箱升到 Lv.'+now.lv+'！每局開局金幣 '+now.coins};
}
/* 開局套用：保險箱初始金幣＋扭蛋待領獎勵（只套一次，套完清空 pending） */
function applyRunStart(player,weaponNames){
  const m=loadMeta(),notes=[];
  const safeCoins=SAFE_COINS[m.safeLv];
  if(safeCoins>0){player.coins+=safeCoins;notes.push('保險箱金幣 +'+safeCoins)}
  const p=m.pending;
  if(p){
    if(p.weapon&&weaponNames[p.weapon]&&!player.weapons.includes(p.weapon)){
      const empty=player.weapons.indexOf(null);
      if(empty>=0)player.weapons[empty]=p.weapon;
      else player.weapons[1-player.wi]=p.weapon;
      notes.push('扭蛋武器「'+weaponNames[p.weapon]+'」');if(typeof recordWeapon==='function'&&typeof WEAPONS!=='undefined')recordWeapon(p.weapon,WEAPONS[p.weapon].rarity);
    }
    if(p.coins>0){player.coins+=p.coins;notes.push('扭蛋金幣 +'+p.coins)}
    if(p.potion){player.maxEnergy+=40;player.energy=player.maxEnergy;notes.push('星能藥水：能量上限 +40')}
    m.pending=null;saveMeta();
  }
  return notes;
}

/* 角色技能升級（照元氣騎士角色升級第 5 級技能升級骨架）：每角色獨立、花星屑、永久保存 */
function skillUpOwned(charId){return !!loadMeta().skillUps[charId]}
function skillUpCount(){return Object.keys(loadMeta().skillUps).length}
function buySkillUp(charId,charName){
  const m=loadMeta();
  if(m.skillUps[charId])return{ok:false,msg:charName+'的技能已經升級過了'};
  if(!charUnlocked(charId))return{ok:false,msg:'🔒 先解鎖'+charName+'（'+charUnlockCost(charId)+' 星屑）才能升級技能'};
  if(!spendStardust(SKILL_UP_COST))
    return{ok:false,msg:'星屑不足：技能升級需要 '+SKILL_UP_COST+'，你有 '+metaStardust()+'，打完一局結算帶回星屑'};
  m.skillUps[charId]=true;saveMeta();
  return{ok:true,msg:'⚡ '+charName+'技能升級完成！（剩 '+metaStardust()+' 星屑）'};
}

/* 角色解鎖（照元氣騎士花寶石解鎖角色骨架）：騎士預設，其餘花星屑；
   既有玩家有通關或技能升級紀錄自動解鎖，不遺失 */
function charUnlockCost(cid){const c=(typeof CHARACTERS!=='undefined')?CHARACTERS[cid]:null;return c?(c.unlockCost||0):0}
function charUnlocked(cid){
  if(cid==='knight')return true;
  const m=loadMeta();
  if(m.unlockedChars[cid]||m.skillUps[cid])return true;
  try{if(typeof loadRecords==='function'&&(loadRecords().charClears[cid]||0)>0)return true}catch(e){}
  return false;
}
function unlockedCharCount(){return Object.keys(CHARACTERS).filter(c=>charUnlocked(c)).length}
function grantCharUnlock(cid){const m=loadMeta();if(!m.unlockedChars[cid]){m.unlockedChars[cid]=true;saveMeta()}}
function buyCharUnlock(cid,charName){
  if(charUnlocked(cid))return{ok:false,msg:charName+'已經解鎖了'};
  const cost=charUnlockCost(cid);
  if(!spendStardust(cost))
    return{ok:false,msg:'🔒 '+charName+'需 '+cost+' 星屑解鎖，你有 '+metaStardust()+'，打完一局結算帶回星屑'};
  grantCharUnlock(cid);
  return{ok:true,msg:'🔓 解鎖「'+charName+'」！（剩 '+metaStardust()+' 星屑）'};
}
