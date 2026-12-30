/* 霧燈地牢模組：武器定義與資訊（機制骨架照元氣騎士，名稱美術原創）
   由 index.html 在主程式前載入；改武器數值只改這裡。 */
/* ================= 武器 ================= */
/* 武器照元氣騎士：每把有射程/射速/散布/耗能，自動瞄準範圍=射程，
   子彈壽命=射程/速度；射程內有敵人才鎖定，沒敵人朝移動方向照射、耗能照扣 */
const WEAPONS={ /* 平衡原則（照元氣騎士）：初始手銃傷害最低只當應急（DPS 5.6）；
  耗能武器 DPS 為手銃 1.9-2.4 倍；慢射速必高單發。數值表見 README */
  pistol:{id:'pistol',name:'星火手銃',rate:.18,dmg:1,cost:0,speed:900,range:820,spread:.04,pellets:1,pierce:0,color:'#ffd97a',sfx:'shoot',kick:2},
  shotgun:{id:'shotgun',name:'散星霰彈',rate:.85,dmg:2,cost:4,speed:780,range:520,spread:.32,pellets:5,pierce:0,color:'#ffb84d',sfx:'shotgun',kick:7},
  staff:{id:'staff',name:'霜紋法杖',rate:.75,dmg:9,cost:6,speed:760,range:980,spread:.012,pellets:1,pierce:99,color:'#8fe3ff',sfx:'staff',kick:3},
  sword:{id:'sword',name:'月紋長劍',melee:true,rate:.38,dmg:5,cost:0,speed:0,range:195,spread:0,pellets:0,pierce:0,color:'#bfe0ff',sfx:'shoot',kick:0},
  crossbow:{id:'crossbow',name:'連星弩',rate:.16,dmg:2,cost:2,speed:980,range:900,spread:.03,pellets:1,pierce:0,color:'#c9ffb0',sfx:'shoot',kick:1},
  cannon:{id:'cannon',name:'爆裂燈炮',rate:1.1,dmg:14,cost:8,speed:540,range:780,spread:.02,pellets:1,pierce:0,color:'#ff9a3c',sfx:'shotgun',kick:8,boom:98},
  bow:{id:'bow',name:'冰晶短弓',rate:.28,dmg:3,cost:3,speed:920,range:880,spread:.025,pellets:1,pierce:0,color:'#a8ecff',sfx:'shoot',kick:1,slow:1.4},
  blade:{id:'blade',name:'回旋飛刃',rate:.6,dmg:6,cost:4,speed:720,range:660,spread:0,pellets:1,pierce:99,color:'#ffe9a8',sfx:'staff',kick:2,ret:true},
};
const WEAPON_POOL=['shotgun','staff','sword','crossbow','cannon','bow','blade'];

function costText(w){return w.cost===0?'不耗能':'每發耗能 '+w.cost}
/* 傷害天賦是整局全域加成（player.dmgBonus，存檔保存、可疊加）：
   所有武器（含之後撿到/買到的、雙欄兩把、近戰揮擊與長劍）都套用，顯示含加成後傷害 */
function weaponDmg(w){return w.dmg+(player?player.dmgBonus||0:0)}
function weaponInfo(w){return (w.melee?'每揮傷害 ':'每發傷害 ')+weaponDmg(w)+(w.pellets>1?'×'+w.pellets:'')+' · '+costText(w)+' · 射速 '+(1/w.rate).toFixed(1)+'/秒'}
