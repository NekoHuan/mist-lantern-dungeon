/* Boss戰回血/補給稽核（照元氣騎士，2026-12-31）：
   x-5起點保證補給NPC＋保證特殊房、Boss房角落木箱+石掩體、半血掉能量球、
   召喚小怪掉愛心、打贏金箱傳送門分開。用法：node tools/boss-heal-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(300);
const r=await page.evaluate(async()=>{
  const g=window.__game,out={};
  g.start('normal');
  /* x-5 地圖保證特殊房（抽20次） */
  let specialOk=0;
  for(let i=0;i<20;i++){g.goto(1,5,0);g.genMap();g.buildRoom();if(g.mapRooms.some(rm=>['shop','chest','elite','statue'].includes(rm.type)))specialOk++}
  out.specialOk=specialOk;
  out.startNpc=!!g.npc||g.shopItems.length>0; /* x-5 起點保證販賣機或 NPC 其一（照原作） */
  /* 進 Boss 房佈局 */
  const bi=g.mapRooms.findIndex(rm=>rm.type==='boss');g.setCurRoom(bi);g.buildRoom();
  out.obs=g.roomObs.map(o=>o.type);
  out.roomType=g.roomType;
  return out;
});
await page.waitForTimeout(1600); /* Boss 出現 */
const boss=await page.evaluate(()=>{
  const g=window.__game,b=g.enemies.find(e=>e.type.startsWith('boss'));
  return{hasBoss:!!b,bar:document.getElementById('bossBar').classList.contains('on')};
});
console.log(JSON.stringify({r,boss}));await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/175-boss-arena.png'});
/* 半血狂暴掉能量球 */
const enrage=await page.evaluate(async()=>{
  const g=window.__game,b=g.enemies.find(e=>e.type.startsWith('boss'));
  const before=g.drops.filter(d=>d.kind==='crystal').length;
  g.player.x=150;g.player.y=300;g.damageFoe(b,b.maxHp/2+1,0,{noCrit:true});
  await new Promise(r=>setTimeout(r,900));
  return{crystals:g.drops.filter(d=>d.kind==='crystal').length-before};
});
/* 打贏：金箱+傳送門+藥水愛心 */
const win=await page.evaluate(()=>{
  const g=window.__game,b=g.enemies.find(e=>e.type.startsWith('boss'));
  g.damageFoe(b,99999,0,{noCrit:true});
  return{portal:!!g.portal,chest:g.pickups.some(p=>p.chest),
    potion:g.drops.some(d=>d.kind==='potion'),heart:g.drops.some(d=>d.kind==='heart')};
});
await browser.close();
const ok=r.specialOk===20&&r.startNpc&&r.roomType==='boss'
  &&r.obs.filter(t=>t==='crate').length>=2&&r.obs.filter(t=>t==='rock').length>=2
  &&boss.hasBoss&&boss.bar&&enrage.crystals>=5
  &&win.portal&&win.chest&&win.potion&&win.heart&&errs.length===0;
console.log(JSON.stringify({r,boss,enrage,win,errs,ok},null,1));
process.exit(ok?0:1);
