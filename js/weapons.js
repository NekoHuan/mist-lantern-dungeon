/* 霧燈地牢模組：武器定義與資訊（機制骨架照元氣騎士，名稱美術原創）
   由 index.html 在主程式前載入；改武器數值只改這裡。 */
/* ================= 武器 ================= */
/* 武器照元氣騎士：每把有射程/射速/散布/耗能，自動瞄準範圍=射程，
   子彈壽命=射程/速度；射程內有敵人才鎖定，沒敵人朝移動方向照射、耗能照扣 */
const WEAPONS={ /* 平衡原則（照元氣騎士）：初始手銃傷害最低只當應急（DPS 5.6）；
  耗能武器 DPS 為手銃 2 倍以上，後期吃天賦後仍維持（見 scaledDamage）；慢射速必高單發。耗能照元氣騎士多數 1-4 點、強力燈炮 5 點（2026-12-31 使用者實機：一次 7-8 點太高怪多難打），擊殺掉藍晶+12、清房藥水+40 續航。數值表見 README */
  pistol:{id:'pistol',tags:['gun'],name:'星火手銃',starter:true,rate:.18,dmg:1,cost:0,speed:900,range:820,spread:.04,pellets:1,pierce:0,color:'#ffd97a',sfx:'shoot',kick:2},
  shotgun:{id:'shotgun',tags:['gun','scatter'],name:'散星霰彈',rate:.85,dmg:2,cost:3,speed:780,range:520,spread:.32,pellets:5,pierce:0,color:'#ffb84d',sfx:'shotgun',kick:7},
  staff:{id:'staff',tags:['magic'],name:'霜紋法杖',rate:.75,dmg:10,cost:4,speed:760,range:980,spread:.012,pellets:1,pierce:99,color:'#8fe3ff',sfx:'staff',kick:3},
  sword:{id:'sword',tags:['melee'],name:'月紋長劍',melee:true,rate:.38,dmg:5,cost:0,speed:0,range:195,spread:0,pellets:0,pierce:0,color:'#bfe0ff',sfx:'shoot',kick:0},
  crossbow:{id:'crossbow',tags:['gun'],name:'連星弩',rate:.16,dmg:2,cost:1,speed:980,range:900,spread:.03,pellets:1,pierce:0,color:'#c9ffb0',sfx:'shoot',kick:1},
  cannon:{id:'cannon',tags:['gun','explosive'],name:'爆裂燈炮',rate:1.1,dmg:16,cost:5,speed:540,range:780,spread:.02,pellets:1,pierce:0,color:'#ff9a3c',sfx:'shotgun',kick:8,boom:98},
  bow:{id:'bow',tags:['gun','charge'],name:'冰晶短弓',rate:.26,dmg:3,cost:2,speed:920,range:880,spread:.025,pellets:1,pierce:0,color:'#a8ecff',sfx:'shoot',kick:1,slow:1.4},
  blade:{id:'blade',tags:['melee','thrown'],name:'回旋飛刃',rate:.6,dmg:7,cost:3,speed:720,range:660,spread:0,pellets:1,pierce:99,color:'#ffe9a8',sfx:'staff',kick:2,ret:true},
  smg:{id:'smg',tags:['gun'],name:'星屑衝鋒槍',rate:.09,dmg:1,cost:1,speed:920,range:760,spread:.09,pellets:1,pierce:0,color:'#ffe9a8',sfx:'shoot',kick:1},
  orb:{id:'orb',tags:['magic'],name:'迴聲法球',rate:.5,dmg:5,cost:3,speed:620,range:900,spread:.02,pellets:1,pierce:0,bounce:2,color:'#c9a8ff',sfx:'staff',kick:2},
};
const WEAPON_POOL=['shotgun','staff','sword','crossbow','cannon','bow','blade','smg','orb'];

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
  const magicMul=(wid==='staff'||wid==='orb')&&typeof player!=='undefined'&&player?(player.magicDmgMul||1):1;
  return (baseDmg*stageMul+(dmgBonus||0)*talentDmgFactor(baseDmg,wid))*magicMul;
}
function weaponDmg(w){
  const v=scaledDamage(w.dmg,w.id,typeof act!=='undefined'?act:1,player?player.dmgBonus||0:0);
  return Math.round(v*10)/10;
}
function weaponInfo(w){return (w.melee?'每揮傷害 ':'每發傷害 ')+weaponDmg(w)+(w.pellets>1?'×'+w.pellets:'')+' · '+costText(w)+' · 射速 '+(1/w.rate).toFixed(1)+'/秒'}

/* 武器類型標籤（天賦適用性照元氣騎士：散射只散射武器、近戰只近戰、元素只法杖類） */
function weaponHasTag(id,tag){
  const w=WEAPONS[id];if(!w)return false;
  if(tag==='ranged')return !w.melee;
  return (w.tags||[]).includes(tag);
}
