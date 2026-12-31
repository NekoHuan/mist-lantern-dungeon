/* 霧燈地牢模組：武器定義與資訊（機制骨架照元氣騎士，名稱美術原創）
   由 index.html 在主程式前載入；改武器數值只改這裡。 */
/* ================= 武器 ================= */
/* 武器照元氣騎士：每把有射程/射速/散布/耗能，自動瞄準範圍=射程，
   子彈壽命=射程/速度；射程內有敵人才鎖定，沒敵人朝移動方向照射、耗能照扣 */
const WEAPONS={ /* 平衡原則（照元氣騎士）：初始手銃傷害最低只當應急（DPS 5.6）；
  耗能武器 DPS 為手銃 2 倍以上，後期吃天賦後仍維持（見 scaledDamage）；慢射速必高單發。耗能照元氣騎士多數 1-4 點、強力燈炮 5 點（2026-12-31 使用者實機：一次 7-8 點太高怪多難打），擊殺掉藍晶+12、清房藥水+40 續航。數值表見 README */
  pistol:{id:'pistol',rarity:0,tags:['gun'],name:'星火手銃',starter:true,rate:.18,dmg:1,cost:0,speed:900,range:820,spread:.04,pellets:1,pierce:0,color:'#ffd97a',sfx:'shoot',kick:2},
  shotgun:{id:'shotgun',rarity:1,tags:['gun','scatter'],name:'散星霰彈',rate:.85,dmg:2,cost:3,speed:780,range:520,spread:.32,pellets:5,pierce:0,color:'#ffb84d',sfx:'shotgun',kick:7},
  staff:{id:'staff',rarity:3,tags:['magic'],name:'霜紋法杖',rate:.75,dmg:10,cost:4,speed:760,range:980,spread:.012,pellets:1,pierce:99,color:'#8fe3ff',sfx:'staff',kick:3},
  sword:{id:'sword',rarity:1,tags:['melee'],name:'月紋長劍',melee:true,rate:.38,dmg:5,cost:0,speed:0,range:195,spread:0,pellets:0,pierce:0,color:'#bfe0ff',sfx:'shoot',kick:0},
  crossbow:{id:'crossbow',rarity:1,tags:['gun'],name:'連星弩',rate:.16,dmg:2,cost:1,speed:980,range:900,spread:.03,pellets:1,pierce:0,color:'#c9ffb0',sfx:'shoot',kick:1},
  cannon:{id:'cannon',rarity:4,tags:['gun','explosive'],name:'爆裂燈炮',rate:1.1,dmg:16,cost:5,speed:540,range:780,spread:.02,pellets:1,pierce:0,color:'#ff9a3c',sfx:'shotgun',kick:8,boom:98},
  bow:{id:'bow',rarity:2,tags:['gun','charge'],name:'冰晶短弓',rate:.26,dmg:3,cost:2,speed:920,range:880,spread:.025,pellets:1,pierce:0,color:'#a8ecff',sfx:'shoot',kick:1,slow:1.4},
  blade:{id:'blade',rarity:3,tags:['melee','thrown'],name:'回旋飛刃',rate:.6,dmg:7,cost:3,speed:720,range:660,spread:0,pellets:1,pierce:99,color:'#ffe9a8',sfx:'staff',kick:2,ret:true},
  smg:{id:'smg',rarity:2,tags:['gun'],name:'星屑衝鋒槍',rate:.09,dmg:1,cost:1,speed:920,range:760,spread:.09,pellets:1,pierce:0,color:'#ffe9a8',sfx:'shoot',kick:1},
  orb:{id:'orb',rarity:2,tags:['magic'],name:'迴聲法球',rate:.5,dmg:5,cost:3,speed:620,range:900,spread:.02,pellets:1,pierce:0,bounce:2,color:'#c9a8ff',sfx:'staff',kick:2},
  radish:{id:'radish',rarity:1,tags:['melee'],name:'霧芽蘿蔔',melee:true,rate:.34,dmg:6,cost:0,speed:0,range:185,spread:0,pellets:0,pierce:0,color:'#ffb8d9',sfx:'shoot',kick:0,meleeReach:132,meleeKnock:58},
  twin:{id:'twin',rarity:1,tags:['gun'],name:'雙星手槍',rate:.24,dmg:2,cost:2,speed:920,range:800,spread:.05,pellets:2,pierce:0,color:'#ffe9a8',sfx:'shoot',kick:3},
  bubble:{id:'bubble',rarity:2,tags:['magic'],name:'泡泡法槍',rate:.34,dmg:4,cost:2,speed:440,range:680,spread:.06,pellets:1,pierce:99,color:'#a8e8ff',sfx:'staff',kick:1,bulletR:13},
  frostshot:{id:'frostshot',rarity:2,tags:['gun','scatter'],name:'霜花霰彈',rate:.8,dmg:2,cost:4,speed:760,range:540,spread:.36,pellets:7,pierce:0,color:'#bffcff',sfx:'shotgun',kick:6,slow:1.1},
  flamethrower:{id:'flamethrower',rarity:2,tags:['gun','scatter'],name:'燼火噴燈',rate:.08,dmg:1,cost:1,speed:560,range:330,spread:.2,pellets:2,pierce:0,color:'#ff9a3c',sfx:'shotgun',kick:1,burn:.25},
  homing:{id:'homing',rarity:3,tags:['gun'],name:'螢火追蹤槍',rate:.42,dmg:4,cost:3,speed:640,range:920,spread:.04,pellets:1,pierce:0,color:'#d8ffb0',sfx:'shoot',kick:2,homing:3.2},
  arc:{id:'arc',rarity:3,tags:['magic'],name:'雷紋電弧槍',rate:.55,dmg:6,cost:4,speed:980,range:900,spread:.01,pellets:1,pierce:0,color:'#ffe97a',sfx:'staff',kick:2,chain:2},
  pumpkin:{id:'pumpkin',rarity:3,tags:['gun','scatter','explosive'],name:'南瓜爆彈',rate:1.05,dmg:7,cost:5,speed:520,range:700,spread:.3,pellets:3,pierce:0,color:'#ff8a3c',sfx:'shotgun',kick:8,boom:72},
  boomerang:{id:'boomerang',rarity:3,tags:['melee','thrown'],name:'月牙回力刃',rate:.72,dmg:10,cost:3,speed:680,range:720,spread:0,pellets:1,pierce:99,color:'#c9e8ff',sfx:'staff',kick:2,ret:true,bulletR:12},
  poisonflask:{id:'poisonflask',rarity:3,tags:['magic','explosive'],name:'毒霧投瓶',rate:.7,dmg:6,cost:3,speed:560,range:760,spread:.03,pellets:1,pierce:0,color:'#8affa8',sfx:'staff',kick:2,boom:84,burn:.8},
  laser:{id:'laser',rarity:4,tags:['gun','laser'],name:'星軌激光槍',rate:.13,dmg:2,cost:2,speed:1700,range:980,spread:0,pellets:1,pierce:99,color:'#ff6b9a',sfx:'staff',kick:1,bulletR:5},
  sniper:{id:'sniper',rarity:4,tags:['gun','charge'],name:'長夜狙擊槍',rate:1.25,dmg:24,cost:5,speed:1550,range:1150,spread:0,pellets:1,pierce:99,color:'#c9d8ff',sfx:'shotgun',kick:9,bulletR:5},
  hammer:{id:'hammer',rarity:4,tags:['melee'],name:'星核重錘',melee:true,rate:.68,dmg:13,cost:0,speed:0,range:205,spread:0,pellets:0,pierce:0,color:'#ffd23c',sfx:'shotgun',kick:0,meleeReach:152,meleeKnock:110},
  stargun:{id:'stargun',rarity:5,tags:['gun'],name:'霧燈神槍',rate:.34,dmg:6,cost:5,speed:860,range:980,spread:.09,pellets:3,pierce:1,color:'#ff5e6e',sfx:'shoot',kick:5,homing:2.2},
  skyblade:{id:'skyblade',rarity:5,tags:['melee'],name:'蒼穹裂空劍',melee:true,rate:.44,dmg:14,cost:0,speed:0,range:220,spread:0,pellets:0,pierce:0,color:'#ff8a9a',sfx:'staff',kick:0,meleeReach:168,meleeKnock:72,wave:true},
};
const WEAPON_POOL=Object.keys(WEAPONS).filter(id=>!WEAPONS[id].starter);

/* 稀有度照元氣騎士：白<綠<藍<紫<橙<紅，名稱顏色/光暈/掉落權重/商店價格隨稀有度 */
const RARITIES=[
  {name:'普通',color:'#e8ecf4',weight:30,price:40},
  {name:'精良',color:'#5ee08a',weight:24,price:55},
  {name:'稀有',color:'#4db8ff',weight:15,price:80},
  {name:'史詩',color:'#c07aff',weight:8,price:120},
  {name:'傳說',color:'#ff9a3c',weight:3.2,price:180},
  {name:'神話',color:'#ff4d5e',weight:1.1,price:280}];
function rarityOf(id){const w=WEAPONS[id];return RARITIES[w&&w.rarity!=null?w.rarity:0]}
function rarityColor(id){return rarityOf(id).color}
function weaponPrice(id){return rarityOf(id).price}
/* 加權抽武器：luck 越高高稀有度權重放大越多（Boss金箱 luck 最高） */
function rollWeapon(pool,luck){
  if(!pool||!pool.length)return null;
  const L=luck||0;let total=0;const ws=pool.map(id=>{const r=WEAPONS[id].rarity||0;
    const w=RARITIES[r].weight*Math.pow(1+L*1.6,r);total+=w;return w});
  let roll=Math.random()*total;
  for(let i=0;i<pool.length;i++){roll-=ws[i];if(roll<=0)return pool[i]}
  return pool[pool.length-1];
}
function costText(w){return w.cost===0?'不耗能':'每發耗能 '+w.cost}
/* 傷害天賦整局全域（player.dmgBonus，存檔保存、可疊加），但按武器強度比例套用：
   固定 +1 每發會讓快射速初始手銃吃滿、追上甚至超過慢速耗能武器（2026-12-31 使用者實機：
   3-3 只用手銃瘋狂加強就順利打）。照元氣騎士初始武器最弱應急：
   手銃每層天賦只 +0.25 且不吃大關武器加成；耗能武器每層 +0.5~1.5（單發越高加越多）。 */
function talentDmgFactor(baseDmg,wid){
  if(wid==='pistol')return .25;
  return Math.min(1.5,Math.max(.5,baseDmg/4));
}
function scaledDamage(baseDmg,wid,actVal,dmgBonus){
  const stageMul=wid==='pistol'?1:1+((actVal||1)-1)*.18; /* 大關武器加成：手銃不吃 */
  const magicMul=(WEAPONS[wid]&&(WEAPONS[wid].tags||[]).includes('magic'))&&typeof player!=='undefined'&&player?(player.magicDmgMul||1):1;
  return (baseDmg*stageMul+(dmgBonus||0)*talentDmgFactor(baseDmg,wid))*magicMul;
}
function weaponDmg(w){
  const v=scaledDamage(w.dmg,w.id,typeof act!=='undefined'?act:1,player?player.dmgBonus||0:0);
  return Math.round(v*10)/10;
}
function weaponInfo(w){return rarityOf(w.id).name+' · '+(w.melee?'每揮傷害 ':'每發傷害 ')+weaponDmg(w)+(w.pellets>1?'×'+w.pellets:'')+' · '+costText(w)+' · 射速 '+(1/w.rate).toFixed(1)+'/秒'}

/* 武器類型標籤（天賦適用性照元氣騎士：散射只散射武器、近戰只近戰、元素只法杖類） */
function weaponHasTag(id,tag){
  const w=WEAPONS[id];if(!w)return false;
  if(tag==='ranged')return !w.melee;
  return (w.tags||[]).includes(tag);
}
