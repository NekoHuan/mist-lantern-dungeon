/* 霧燈地牢模組：武器定義與資訊（機制骨架照元氣騎士，名稱美術原創）
   由 index.html 在主程式前載入；改武器數值只改這裡。 */
/* ================= 武器 ================= */
/* 武器照元氣騎士：每把有射程/射速/散布/耗能，自動瞄準範圍=射程，
   子彈壽命=射程/速度；射程內有敵人才鎖定，沒敵人朝移動方向照射、耗能照扣 */
const WEAPONS={ /* 平衡原則（照元氣騎士）：初始手銃傷害最低只當應急（DPS 5.6）；
  耗能武器 DPS 為手銃 2 倍以上，後期吃天賦後仍維持（見 scaledDamage）；慢射速必高單發。耗能照元氣騎士多數 1-4 點、強力燈炮 5 點（2026-12-31 使用者實機：一次 7-8 點太高怪多難打），擊殺掉藍晶+12、清房藥水+40 續航。數值表見 README */
  pistol:{id:'pistol',rarity:0,tags:['gun'],name:'星火手銃',starter:true,rate:.18,dmg:1,cost:0,speed:900,range:820,spread:.04,pellets:1,pierce:0,color:'#ffd97a',sfx:'pistol',kick:2},
  shotgun:{id:'shotgun',rarity:0,tags:['gun','scatter'],name:'散星霰彈',rate:.85,dmg:2,cost:3,speed:780,range:520,spread:.32,pellets:5,pierce:0,color:'#ffb84d',sfx:'shotgun',kick:7},
  staff:{id:'staff',elem:'ice',rarity:3,tags:['magic'],name:'霜紋法杖',rate:.75,dmg:10,cost:4,speed:760,range:980,spread:.012,pellets:1,pierce:99,color:'#8fe3ff',sfx:'staff',kick:3},
  sword:{id:'sword',meleeType:'blade',rarity:0,tags:['melee'],name:'月紋長劍',melee:true,rate:.38,dmg:5,cost:0,speed:0,range:195,spread:0,pellets:0,pierce:0,color:'#bfe0ff',sfx:'melee',kick:0},
  crossbow:{id:'crossbow',rarity:0,tags:['gun'],name:'連星弩',rate:.16,dmg:2,cost:1,speed:980,range:900,spread:.03,pellets:1,pierce:0,color:'#c9ffb0',sfx:'bow',kick:1},
  cannon:{id:'cannon',elem:'fire',rarity:4,tags:['gun','explosive'],name:'爆裂燈炮',rate:1.1,dmg:16,cost:5,speed:540,range:780,spread:.02,pellets:1,pierce:0,color:'#ff9a3c',sfx:'cannon',kick:8,boom:98},
  bow:{id:'bow',elem:'ice',rarity:2,tags:['gun','charge'],name:'冰晶短弓',rate:.26,dmg:3,cost:2,speed:920,range:880,spread:.025,pellets:1,pierce:0,color:'#a8ecff',sfx:'bow',kick:1,slow:1.4,chargeTime:.85,chargeDmg:[.7,3],chargeCrit:.45,chargeSpread:.07},
  blade:{id:'blade',meleeType:'thrown',rarity:3,tags:['melee','thrown'],name:'回旋飛刃',rate:.5,dmg:9,cost:3,speed:1120,range:620,spread:0,pellets:1,pierce:99,color:'#ffe9a8',sfx:'thrown',kick:2,ret:true,retMul:1.75,critBonus:.15,bulletR:10} /* 紫武：回程最快+暴擊加成（照元氣騎士回力鏢暴擊15），丟出到接住約0.9秒 */,
  smg:{id:'smg',rarity:1,tags:['gun'],name:'星屑衝鋒槍',rate:.09,dmg:1,cost:1,speed:920,range:760,spread:.09,pellets:1,pierce:0,color:'#ffe9a8',sfx:'smg',kick:1},
  orb:{id:'orb',rarity:2,tags:['magic'],name:'迴聲法球',rate:.5,dmg:5,cost:3,speed:620,range:900,spread:.02,pellets:1,pierce:0,bounce:2,color:'#c9a8ff',sfx:'staff',kick:2},
  radish:{id:'radish',meleeType:'blade' /* 原作蘿蔔屬雜物揮砍類、非錘類震波，與星核重錘區分 */,rarity:1,tags:['melee'],name:'霧芽蘿蔔',melee:true,rate:.34,dmg:6,cost:0,speed:0,range:185,spread:0,pellets:0,pierce:0,color:'#ffb8d9',sfx:'melee',kick:0,meleeReach:132,meleeKnock:44},
  twin:{id:'twin',rarity:1,tags:['gun'],name:'雙星手槍',rate:.24,dmg:2,cost:2,speed:920,range:800,spread:.05,pellets:2,pierce:0,color:'#ffe9a8',sfx:'pistol',kick:3},
  bubble:{id:'bubble',rarity:2,tags:['magic'],name:'泡泡法槍',rate:.34,dmg:4,cost:2,speed:440,range:680,spread:.06,pellets:1,pierce:99,color:'#a8e8ff',sfx:'funny',kick:1,bulletR:13},
  frostshot:{id:'frostshot',elem:'ice',rarity:2,tags:['gun','scatter'],name:'霜花霰彈',rate:.8,dmg:2,cost:4,speed:760,range:540,spread:.36,pellets:7,pierce:0,color:'#bffcff',sfx:'shotgun',kick:6,slow:1.1},
  flamethrower:{id:'flamethrower',elem:'fire',rarity:2,tags:['gun','scatter'],name:'燼火噴燈',rate:.08,dmg:1,cost:1,speed:560,range:330,spread:.2,pellets:2,pierce:0,color:'#ff9a3c',sfx:'flame',kick:1,burn:.25},
  homing:{id:'homing',rarity:3,tags:['gun'],name:'螢火追蹤槍',rate:.42,dmg:4,cost:3,speed:640,range:920,spread:.04,pellets:1,pierce:0,color:'#d8ffb0',sfx:'staff',kick:2,homing:3.2},
  arc:{id:'arc',rarity:3,tags:['magic'],name:'雷紋電弧槍',rate:.55,dmg:6,cost:4,speed:980,range:900,spread:.01,pellets:1,pierce:0,color:'#ffe97a',sfx:'staff',kick:2,chain:2},
  pumpkin:{id:'pumpkin',elem:'fire',rarity:3,tags:['gun','scatter','explosive'],name:'南瓜爆彈',rate:1.05,dmg:7,cost:5,speed:520,range:700,spread:.3,pellets:3,pierce:0,color:'#ff8a3c',sfx:'cannon',kick:8,boom:72},
  boomerang:{id:'boomerang',meleeType:'thrown',rarity:3,tags:['melee','thrown'],name:'月牙回力刃',rate:.55,dmg:11,cost:3,speed:1040,range:680,spread:0,pellets:1,pierce:99,color:'#c9e8ff',sfx:'thrown',kick:2,ret:true,retMul:1.55,bulletR:14} /* 紫武：傷害/射程/判定最大，週期約1.1秒 */,
  poisonflask:{id:'poisonflask',elem:'poison',rarity:3,tags:['magic','explosive'],name:'毒霧投瓶',rate:.7,dmg:6,cost:3,speed:560,range:760,spread:.03,pellets:1,pierce:0,color:'#8affa8',sfx:'staff',kick:2,boom:84,poison:2.5},
  laser:{id:'laser',rarity:4,tags:['gun','laser'],name:'星軌激光槍',rate:.13,dmg:2,cost:2,speed:1700,range:980,spread:0,pellets:1,pierce:99,color:'#ff6b9a',sfx:'laser',kick:1,bulletR:5},
  sniper:{id:'sniper',rarity:4,tags:['gun','charge'],name:'長夜狙擊槍',rate:.35,dmg:24,cost:5,speed:1550,range:1150,spread:0,pellets:1,pierce:99,color:'#c9d8ff',sfx:'sniper',kick:9,bulletR:5,chargeTime:1.25,chargeDmg:[.35,1],chargeCrit:.35,chargeSpread:.035},
  hammer:{id:'hammer',meleeType:'smash',rarity:4,tags:['melee'],name:'星核重錘',melee:true,rate:.62,dmg:17,cost:0,speed:0,range:215,spread:0,pellets:0,pierce:0,color:'#ffd23c',sfx:'melee',kick:0,meleeReach:160,meleeKnock:120,critBonus:.2} /* 橙武：DPS約27.4、暴擊暈眩+20%（照原作錘子暴擊加成20），全面高於白木魚 */,
  stargun:{id:'stargun',rarity:5,tags:['gun'],name:'霧燈神槍',rate:.34,dmg:6,cost:5,speed:860,range:980,spread:.09,pellets:3,pierce:1,color:'#ff5e6e',sfx:'pistol',kick:5,homing:2.2},
  skyblade:{id:'skyblade',meleeType:'blade',meleeSpecial:'swordWave',rarity:5,tags:['melee'],name:'蒼穹裂空劍',melee:true,rate:.44,dmg:14,cost:0,speed:0,range:220,spread:0,pellets:0,pierce:0,color:'#ff8a9a',sfx:'melee',kick:0,meleeReach:168,meleeKnock:72},
  woodfish:{id:'woodfish',meleeType:'smash',rarity:0,tags:['melee'],name:'木魚槌',melee:true,rate:.5,dmg:6,cost:0,speed:0,range:180,spread:0,pellets:0,pierce:0,color:'#d9a45e',sfx:'melee',kick:0,meleeReach:126,meleeKnock:64,critBonus:.08} /* 白武：照原作錘類最快約中速2次/秒、木錘暴擊+8；DPS12，不靠超快連發追上橙錘 */,
  paperplane:{id:'paperplane',rarity:0,tags:['gun'],name:'紙飛機槍',rate:.3,dmg:3,cost:1,speed:620,range:760,spread:.05,pellets:1,pierce:0,bounce:1,color:'#ffffff',sfx:'thrown',kick:1,bulletR:9},
  honey:{id:'honey',rarity:1,tags:['gun'],name:'蜂蜜噴槍',rate:.16,dmg:2,cost:1,speed:700,range:620,spread:.08,pellets:1,pierce:0,color:'#ffb62e',sfx:'funny',kick:1,slow:.55,bulletR:8},
  springfist:{id:'springfist',meleeType:'fist',rarity:1,tags:['melee'],name:'彈簧拳套',melee:true,rate:.46,dmg:8,cost:0,speed:0,range:205,spread:0,pellets:0,pierce:0,color:'#ff7a9a',sfx:'melee',kick:0,meleeReach:158,meleeKnock:132},
  candycannon:{id:'candycannon',rarity:1,tags:['gun','scatter'],name:'彩虹糖炮',rate:.62,dmg:2,cost:3,speed:760,range:660,spread:.28,pellets:4,pierce:0,color:'#ff8ad8',sfx:'shotgun',kick:5},
  snowcannon:{id:'snowcannon',elem:'ice',rarity:2,tags:['gun','explosive'],name:'雪球炮',rate:.72,dmg:7,cost:3,speed:620,range:780,spread:.03,pellets:1,pierce:0,color:'#e8fbff',sfx:'cannon',kick:5,boom:76,slow:1.2,bulletR:13},
  magnetgun:{id:'magnetgun',rarity:2,tags:['gun'],name:'吸鐵石槍',rate:.38,dmg:5,cost:3,speed:680,range:900,spread:.12,pellets:1,pierce:0,color:'#ff6b6b',sfx:'staff',kick:2,homing:2.6},
  bobatea:{id:'bobatea',rarity:2,tags:['gun','scatter'],name:'珍珠奶茶炮',rate:.5,dmg:3,cost:3,speed:720,range:720,spread:.18,pellets:3,pierce:0,color:'#c98a4b',sfx:'funny',kick:4,bulletR:9},
  frisbee:{id:'frisbee',meleeType:'thrown',rarity:2,tags:['melee','thrown'],name:'飛盤刃',rate:.45,dmg:7,cost:2,speed:1080,range:560,spread:0,pellets:1,pierce:99,color:'#5ee0c8',sfx:'thrown',kick:2,ret:true,retMul:1.35,bulletR:11} /* 藍武：便宜但傷害/射程/週期都弱於兩把紫武，週期約0.9秒 */,
  dragonlamp:{id:'dragonlamp',elem:'fire',rarity:3,tags:['gun','scatter','explosive'],name:'龍息提燈',rate:.9,dmg:6,cost:5,speed:560,range:620,spread:.24,pellets:3,pierce:0,color:'#ff7a2a',sfx:'flame',kick:7,boom:66,burn:.7},
  clockstaff:{id:'clockstaff',rarity:3,tags:['magic'],name:'時鐘法杖',rate:.66,dmg:9,cost:4,speed:700,range:940,spread:.01,pellets:1,pierce:99,color:'#ffd97a',sfx:'staff',kick:3,slow:1.8,bulletR:11},
  meteorhammer:{id:'meteorhammer',meleeType:'chain',rarity:3,tags:['melee'],name:'流星錘',melee:true,rate:.58,dmg:12,cost:0,speed:0,range:225,spread:0,pellets:0,pierce:0,color:'#c9a8ff',sfx:'melee',kick:0,meleeReach:176,meleeKnock:96},
  comet:{id:'comet',rarity:4,tags:['gun','explosive'],name:'彗星狙擊炮',rate:1.05,dmg:20,cost:5,speed:1250,range:1120,spread:0,pellets:1,pierce:99,color:'#8fe3ff',sfx:'cannon',kick:9,boom:64,bulletR:9},
  rainbowlaser:{id:'rainbowlaser',rarity:4,tags:['gun','laser','scatter'],name:'彩虹激光炮',rate:.2,dmg:2,cost:3,speed:1500,range:940,spread:.14,pellets:3,pierce:99,color:'#ff8ad8',sfx:'laser',kick:3,bulletR:5},
  starcannon:{id:'starcannon',rarity:5,tags:['gun'],name:'星核機關炮',rate:.3,dmg:5,cost:4,speed:900,range:980,spread:.1,pellets:3,pierce:1,color:'#ff4d5e',sfx:'smg',kick:6,homing:1.8,chain:1} /* 紅武機關炮：三發總傷15/耗能4=3.75，照原作加特林傷害耗能比約4；連射仍快速耗能、需切備用武器 */ ,
};
const WEAPON_POOL=Object.keys(WEAPONS).filter(id=>!WEAPONS[id].starter);

/* 稀有度照元氣騎士：只分白<綠<藍<紫<橙<紅六色（白武/綠武/藍武/紫武/橙武/紅武），不用普通/精良/稀有/史詩/傳說/神話名稱；名稱顏色/光暈/掉落權重/商店價格隨稀有度 */
const RARITIES=[
  {name:'白色',color:'#e8ecf4',weight:30,price:40},
  {name:'綠色',color:'#5ee08a',weight:24,price:55},
  {name:'藍色',color:'#4db8ff',weight:15,price:80},
  {name:'紫色',color:'#c07aff',weight:8,price:120},
  {name:'橙色',color:'#ff9a3c',weight:3.2,price:180},
  {name:'紅色',color:'#ff4d5e',weight:1.1,price:280}];
function rarityOf(id){const w=WEAPONS[id];return RARITIES[w&&w.rarity!=null?w.rarity:0]}
function rarityColor(id){return rarityOf(id).color}
function weaponPrice(id){return rarityOf(id).price}
/* 武器稀有度分布表（照元氣騎士查證骨架，配合本作39把掉落池）：
   普通寶箱以綠/藍為主、紫少、橙紅極少；藍箱白~藍；Boss紅/金箱藍色以上必出；
   武器販賣機高機率橙/紅。百分比為白/綠/藍/紫/橙/紅 */
const RARITY_TABLES={
  chest:[18,40,28,11,2.5,.5],      /* 普通寶箱房 */
  shop:[5,30,36,20,7,2],      /* 商店武器機：橙紅機率明顯較高 */
  boss:[0,0,34,36,21,9],          /* Boss金箱：藍色以上 */
  supply:[0,12,36,33,14,5],       /* 連戰補給房 */
  gacha:[15,40,30,12,2.5,.5],         /* 扭蛋武器 */
  rush:[15,40,30,12,2.5,.5]};         /* 連戰開局第二把 */
function rollWeapon(pool,table){
  if(!pool||!pool.length)return null;
  const t=RARITY_TABLES[table]||RARITY_TABLES.chest;
  const avail=[0,1,2,3,4,5].filter(r=>t[r]>0&&pool.some(id=>(WEAPONS[id].rarity||0)===r));
  if(!avail.length)return pool[Math.floor(Math.random()*pool.length)];
  let total=avail.reduce((a,r)=>a+t[r],0),roll=Math.random()*total,tier=avail[avail.length-1];
  for(const r of avail){roll-=t[r];if(roll<=0){tier=r;break}}
  const inTier=pool.filter(id=>(WEAPONS[id].rarity||0)===tier);
  return inTier[Math.floor(Math.random()*inTier.length)];
}
/* 掉落機率（照元氣騎士查證：小怪15-30%掉金幣+能量球、精英/冠軍必掉更多、
   木箱能量球10%、清房白箱固定少量能量+金幣；金額依本作經濟縮放） */
const DROP_RATES={
  foeBundle:.25,        /* 小怪：金幣+藍晶一起掉 */
  foeCoins:[3,6],eliteCoins:[12,20],bossCoins:40,
  foeHeart:.02,eliteHeart:.12,   /* 愛心基礎掉率低，靠天賦/商店/寶箱 */
  crateCrystal:.10,crateCoin:.25,crateHeart:.04,bossCrateHeart:.18,
  chestPotion:.4};      /* 開寶箱額外能量藥水機率 */
function costText(w){return '耗能 '+w.cost}
/* 傷害天賦整局全域（player.dmgBonus，存檔保存、可疊加），但按武器強度比例套用：
   固定 +1 每發會讓快射速初始手銃吃滿、追上甚至超過慢速耗能武器（2026-12-31 使用者實機：
   3-3 只用手銃瘋狂加強就順利打）。照元氣騎士初始武器最弱應急：
   手銃每層天賦只 +0.25 且不吃大關武器加成；耗能武器每層 +0.5~1.5（單發越高加越多）。 */
function talentDmgFactor(baseDmg,wid){
  if(wid==='pistol')return .25;
  return Math.min(1.5,Math.max(.5,baseDmg/4));
}
/* 元素武器（elem）：火焰/冰霜/毒霧。燼火護符與機關師被動的火焰傷害提升、
   毒霧護符與藥劑師被動的毒傷提升，都套在武器直擊（含爆炸範圍/連鎖）上，
   不只燃燒/中毒持續傷害（2027-01-01 使用者實機抓到噴燈直擊沒吃）。
   霜雪護符照文案只延長冰凍時間、不加冰傷，故 ice 直擊倍率為 1。
   天賦/技能/關卡屬性改動時必須檢查武器影響（README 架構約束），
   tools/weapon-audit-test.mjs 逐把把關。 */
function weaponElem(id){const w=WEAPONS[id];return w?w.elem||null:null}
function elemDmgMul(id){
  if(typeof player==='undefined'||!player)return 1;
  const el=weaponElem(id);
  if(el==='fire')return player.fireDmgMul||1;
  if(el==='poison')return player.poisonMul||1;
  return 1;
}
function scaledDamage(baseDmg,wid,actVal,dmgBonus){
  const stageMul=wid==='pistol'?1:1+((actVal||1)-1)*.18; /* 大關武器加成：手銃不吃 */
  const magicMul=(WEAPONS[wid]&&(WEAPONS[wid].tags||[]).includes('magic'))&&typeof player!=='undefined'&&player?(player.magicDmgMul||1):1;
  return (baseDmg*stageMul+(dmgBonus||0)*talentDmgFactor(baseDmg,wid))*magicMul*elemDmgMul(wid);
}
function weaponDmg(w){
  const v=scaledDamage(w.dmg,w.id,typeof act!=='undefined'?act:1,player?player.dmgBonus||0:0);
  return Math.round(v*10)/10;
}
function thrownCycle(w){return w.range/w.speed*(1+1/(w.retMul||1.4))} /* 投擲丟出到接住總時長（去程射程/速度＋回程加速），玩家站定時 */
/* 武器資訊照元氣騎士參數種類：單發威力、單發耗能、暴擊加成、散布程度；
   原作不顯示射速，本作無鍛造材料系統故不硬加材料消耗。散布以實際隨機偏角換算度數。 */
function weaponInfo(w){
  const el=w.elem?({fire:'火焰',ice:'冰霜',poison:'毒霧'}[w.elem]+' · '):'';
  const pel=w.pellets+((w.tags||[]).includes('scatter')&&typeof player!=='undefined'&&player?(player.extraPellets||0):0);
  const dmg=w.chargeTime
    ?Math.round(weaponDmg(w)*w.chargeDmg[0]*10)/10+'～'+Math.round(weaponDmg(w)*w.chargeDmg[1]*10)/10
    :weaponDmg(w)+(pel>1?'×'+pel:'')+(w.ret?'（去回各一次）':'');
  const crit=w.chargeTime
    ?'暴擊 +'+Math.round((w.critBonus||0)*100)+'～'+Math.round(((w.critBonus||0)+(w.chargeCrit||0))*100)+'%'
    :'暴擊 +'+Math.round((w.critBonus||0)*100)+'%';
  const deg=v=>Math.round(v*180/Math.PI);
  const spread=w.chargeTime
    ?'散布 ±'+deg(Math.min(w.spread,w.chargeSpread))+'～'+deg(Math.max(w.spread,w.chargeSpread))+'°'
    :'散布 ±'+deg(w.spread||0)+'°';
  return rarityOf(w.id).name+' · '+el+'威力 '+dmg+' · '+costText(w)+' · '+crit+' · '+spread;
}

/* 武器類型標籤（天賦適用性照元氣騎士：散射只散射武器、近戰只近戰、元素只法杖類） */
function weaponHasTag(id,tag){
  const w=WEAPONS[id];if(!w)return false;
  if(tag==='ranged')return !w.melee;
  return (w.tags||[]).includes(tag);
}
