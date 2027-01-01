/* 無盡模式全面稽核（照原作古代傳送門）：模式不混主線
   進場/每波怪/戰鬥中無商店無假門無出口引導/清波獎勵台+商店安全區/傳送門確認/下一波
   用法：node tools/endless-mode-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[],R={};
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(700);
function assert(name,cond,info){R[name]=info;if(!cond){console.log('FAIL',name,JSON.stringify(info));process.exitCode=1}}
await page.evaluate(()=>__game.startEndless());
await page.waitForTimeout(1600); /* 等警告怪生成 */
R.combat=await page.evaluate(()=>({mode:__game.mode,wave:__game.endlessWave,
  rules:__game.modeRules(),shop:__game.shopItems.length,statue:!!__game.statueObj,
  foes:__game.enemies.length+__game.warnings.length,portal:!!__game.portal,
  exit:__game.exitDir()}));
assert('endlessRulesNoMain',R.combat.rules.doors===false&&R.combat.rules.minimap===false
  &&R.combat.rules.exitGuide===false&&R.combat.rules.shopOnClear===true,R.combat);
assert('combatNoShopNoPortal',R.combat.shop===0&&!R.combat.portal&&R.combat.foes>0,R.combat);
R.foeZone=await page.evaluate(()=>{const z=__game.endlessZones().combat;
  return{allIn:[...__game.enemies,...__game.warnings].every(e=>e.x>=z.x0-60&&e.x<=z.x1+60&&e.y>=z.y0-60&&e.y<=z.y1+60),z}});
assert('foesOnlyCombatZone',R.foeZone.allIn,R.foeZone);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/222-endless-combat-phone.png'});
/* 清波：獎勵台+商店+傳送門出現，不自動跳 */
await page.evaluate(()=>{__game.enemies.length=0;__game.warnings.length=0});
await page.waitForTimeout(1200);
R.clear=await page.evaluate(()=>({wave:__game.endlessWave,portal:__game.portal&&[Math.round(__game.portal.x),Math.round(__game.portal.y)],
  shop:__game.shopItems.map(i=>[Math.round(i.x),Math.round(i.y)]),
  pedestals:__game.pickups.filter(p=>p.group==='endlessReward').length,RW:__game.RW,RH:__game.RH}));
assert('clearShopPortal',R.clear.wave===1&&!!R.clear.portal&&R.clear.shop.length===3&&R.clear.pedestals===2,R.clear);
assert('shopAbovePortal',R.clear.shop.every(p=>p[1]<R.clear.portal[1]-150),R.clear);
assert('zonesSeparated',R.clear.shop[1][1]<400&&R.clear.portal[1]>R.clear.RH-260,R.clear);
await page.evaluate(()=>{const p=__game.player,z=__game.endlessZones();p.x=z.reward.x;p.y=z.reward.y+120;__game.snapCam()});
await page.waitForTimeout(500);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/223-endless-clear-shop-phone.png'});
/* 傳送門確認才進下一波，下一波戰鬥中商店消失 */
await page.evaluate(()=>{const p=__game.player;p.x=__game.portal.x;p.y=__game.portal.y;__game.doPickup()});
await page.waitForTimeout(900);
await page.evaluate(()=>__game.doPickup());
await page.waitForTimeout(1600);
R.next=await page.evaluate(()=>({wave:__game.endlessWave,shop:__game.shopItems.length,portal:!!__game.portal}));
assert('nextWaveClean',R.next.wave===2&&R.next.shop===0&&!R.next.portal,R.next);
/* 主線引導不受影響 */
await page.evaluate(()=>__game.start('normal'));
await page.waitForTimeout(500);
R.main=await page.evaluate(()=>({rules:__game.modeRules(),rooms:__game.mapRooms.length}));
assert('mainRulesIntact',R.main.rules.doors&&R.main.rules.minimap&&R.main.rules.exitGuide&&R.main.rooms>=5,R.main);
/* 主線商店房：地面小商品（無大面板，商品間距小範圍） */
R.shopRoom=await page.evaluate(()=>{let i=__game.mapRooms.findIndex(r=>r.type==='shop');
  if(i<0){i=1;__game.mapRooms[i].type='shop'}__game.setCurRoom(i);__game.buildRoom();
  return{shop:__game.shopItems.map(x=>[Math.round(x.x),Math.round(x.y)]),RW:__game.RW}});
if(!R.shopRoom.skip)assert('mainShopGround',R.shopRoom.shop.length===3
  &&(R.shopRoom.shop[2][0]-R.shopRoom.shop[0][0])<=320,R.shopRoom);
await page.evaluate(()=>{const p=__game.player;p.x=__game.RW/2;p.y=__game.RH/2+170;__game.snapCam()});
await page.waitForTimeout(500);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/224-main-shop-phone.png'});
console.log(JSON.stringify({R,errs},null,1));
await browser.close();
if(errs.length)process.exit(1);
