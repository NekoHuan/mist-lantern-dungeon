/* 主線三隻 Boss 掉落（照元氣騎士）：金箱藍色以上、金幣隨大關、半血/死亡能量、
   藥水愛心；第三隻打完就結束、不掉武器金箱 */
import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(200);
const R={};
const assert=(name,cond,info)=>{R[name]={passed:!!cond,info};if(!cond)console.log('FAIL',name,JSON.stringify(info))};

async function killBoss(act){
  return page.evaluate((act)=>{
    __game.start('normal');__game.setAct(act);
    const m=__game.mapRooms;m.length=0;
    m.push({gx:0,gy:0,type:'boss',cleared:false,visited:true,seed:9,tiles:{w:21,h:21}});
    __game.setCurRoom(0);__game.buildRoom('w');
    __game.enemies.length=0;__game.warnings.length=0;
    const boss=__game.spawnFoe(__game.bossOf(act).type,__game.RW/2,__game.RH/2);
    const before={drops:__game.drops.length,pickups:__game.pickups.length};
    __game.killFoe(boss,{});
    const nd=__game.drops.slice(before.drops),np=__game.pickups.slice(before.pickups);
    return {coins:nd.filter(d=>d.kind==='coin').reduce((a,d)=>a+d.val,0),
      crystals:nd.filter(d=>d.kind==='crystal').length,
      potion:nd.some(d=>d.kind==='potion'),heart:nd.some(d=>d.kind==='heart'),
      chest:np.filter(p=>p.chest).map(p=>({weapon:p.weapon,rarity:__game.WEAPONS[p.weapon].rarity})),
      portal:!!__game.portal};
  },act);
}
for(const act of [1,2,3]){
  R['act'+act]=await killBoss(act);
  const r=R['act'+act];
  assert('boss'+act+'Coins',r.coins===40+(act-1)*15,r);
  assert('boss'+act+'Crystals5',r.crystals===5,r);
  assert('boss'+act+'PotionHeartPortal',r.potion&&r.heart&&r.portal,r);
  if(act<3)assert('boss'+act+'GoldChestBluePlus',r.chest.length===1&&r.chest[0].rarity>=2,r);
  else assert('finalBossNoChest',r.chest.length===0,r);
}
// 金箱稀有度分布：藍34/紫36/橙21/紅9，白綠不出
R.table=await page.evaluate(()=>__game.RARITY_TABLES.boss);
assert('bossTable',JSON.stringify(R.table)==='[0,0,34,36,21,9]',R.table);
R.roll=await page.evaluate(()=>{
  const counts=[0,0,0,0,0,0];
  for(let i=0;i<4000;i++){const w=__game.rollWeapon(__game.WEAPON_POOL,'boss');counts[__game.WEAPONS[w].rarity]++}
  return counts.map(c=>Math.round(c/40));
});
assert('bossRollBluePlus',R.roll[0]===0&&R.roll[1]===0&&R.roll[5]>=4&&R.roll[5]<=15,R.roll);

console.log(JSON.stringify({R,errs},null,1));
await browser.close();
const failed=Object.entries(R).filter(([k,v])=>v&&v.passed===false);
if(errs.length||failed.length){console.log('FAILED',failed.map(f=>f[0]),errs);process.exit(1)}
console.log('boss-drop-test OK');
