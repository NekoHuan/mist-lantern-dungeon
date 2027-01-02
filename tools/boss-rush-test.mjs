/* Boss 連戰照元氣騎士試煉之地：十字五房/12精英Boss/天賦時機/3-5墓碑/地窖維持面板 */
import {chromium} from 'playwright-core';import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(200);
const R={};const assert=(n,c,i)=>{R[n]={passed:!!c,info:i};if(!c)console.log('FAIL',n,JSON.stringify(i))};
const shotDir=new URL('../../mist-lantern-screenshots/',import.meta.url).pathname;fs.mkdirSync(shotDir,{recursive:true});
const shot=async n=>{await page.waitForTimeout(350);await page.screenshot({path:shotDir+n})};
await page.evaluate(()=>__game.startBossRush('normal'));await page.waitForTimeout(300);
R.cross=await page.evaluate(()=>({rooms:__game.mapRooms.map(r=>[r.gx,r.gy,r.type]),label:__game.rushLevelLabel(),type:__game.roomType,picks:__game.rushPicks.length,buff:__game.RUSH_BUFF_AFTER}));
assert('plusFiveRooms',R.cross.rooms.length===5&&R.cross.rooms[0][2]==='start'&&R.cross.rooms[1][2]==='boss'
 &&['chest','shop','statue'].every(t=>R.cross.rooms.some(r=>r[2]===t)),R.cross);
assert('twelveBossBuffTiming',R.cross.picks===12&&JSON.stringify(R.cross.buff)==='[0,1,3,5,7]',R.cross);
await shot('280-rush-cross-start-phone.png');
// 走進上方 Boss 房，精英 Boss 出現且門鎖
await page.evaluate(()=>{__game.player.x=__game.RW/2;__game.player.y=170});
await page.keyboard.down('w');await page.waitForTimeout(2200);await page.keyboard.up('w');
await page.waitForTimeout(1400);
R.boss=await page.evaluate(()=>({type:__game.roomType,cur:__game.curRoom,
 boss:__game.enemies.filter(e=>e.type.startsWith('boss')).map(e=>({elite:e.elite,hp:e.hp}))}));
assert('eliteBossNorth',R.boss.type==='boss'&&R.boss.boss.length===1&&R.boss.boss[0].elite===true,R.boss);
await shot('281-rush-elite-boss-phone.png');
// 殺 Boss -> 傳送門 -> 天賦三選一 (1-1 後) -> 1-2 十字五房
await page.evaluate(()=>{const b=__game.enemies.find(e=>e.type.startsWith('boss'));__game.damageFoe(b,99999,0,{})});
await page.waitForTimeout(400);
R.portal=await page.evaluate(()=>({portal:!!__game.portal,chest:__game.pickups.some(p=>p.chest)}));
assert('bossPortalChest',R.portal.portal&&R.portal.chest,R.portal);
await page.evaluate(()=>{__game.player.x=__game.portal.x;__game.player.y=__game.portal.y;__game.doPickup()});
await page.waitForTimeout(1000);
await page.evaluate(()=>__game.doPickup());
await page.waitForTimeout(900);
R.buff=await page.evaluate(()=>document.querySelector('#scrTalent').classList.contains('on'));
assert('buffAfter11',R.buff===true,R.buff);
await page.click('.talentCard');await page.waitForTimeout(300);
R.next=await page.evaluate(()=>({label:__game.rushLevelLabel(),rooms:__game.mapRooms.length,type:__game.roomType}));
assert('nextLevel12',R.next.label==='1-2'&&R.next.rooms===5&&R.next.type==='start',R.next);
// 3-5 墓碑房
await page.evaluate(()=>__game.buildRushLevel(12));await page.waitForTimeout(300);
R.tomb=await page.evaluate(()=>({type:__game.roomType,label:__game.rushLevelLabel(),portal:!!__game.portal}));
assert('tomb35',R.tomb.type==='tomb'&&R.tomb.label==='3-5'&&R.tomb.portal,R.tomb);
await shot('282-rush-tomb-phone.png');
// 地窖維持面板（使用者改決定）：小屋地窖入口開面板、無走動地窖
await page.evaluate(()=>__game.enterLobby());await page.waitForTimeout(200);
await page.evaluate(()=>{__game.player.x=185;__game.player.y=575;__game.doPickup()});await page.waitForTimeout(300);
R.cellar=await page.evaluate(()=>({panel:document.querySelector('#scrRecords').classList.contains('on'),type:__game.roomType}));
assert('cellarPanelKept',R.cellar.panel===true&&R.cellar.type==='lobby',R.cellar);
console.log(JSON.stringify({R,errs},null,1));await browser.close();
const failed=Object.entries(R).filter(([k,v])=>v&&v.passed===false);
if(errs.length||failed.length){console.log('FAILED',failed.map(f=>f[0]),errs);process.exit(1)}
console.log('boss-rush-test OK');
