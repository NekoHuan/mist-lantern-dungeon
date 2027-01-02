/* 地上武器持續時間（照元氣騎士）：
   主線/連戰不計時、留在該房間回來還在；守護神殿超過12秒消失、波次結束不額外清。
   用法：node tools/ground-weapon-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[],R={};
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(700);
function assert(name,cond,info){R[name]=info;if(!cond){console.log('FAIL',name,JSON.stringify(info));process.exitCode=1}}

/* 守護神殿：台座換武器，舊武器丟地上12秒起算；到期消失；未到期跨波次不被清 */
await page.evaluate(()=>{localStorage.clear();__game.startEndless()});
await page.waitForTimeout(400);
R.shrineDrop=await page.evaluate(()=>{
  const p=__game.player,s=__game.shrine;
  p.weapons=['pistol','sword'];p.weaponCraft=[2,0];p.wi=0;p.weapon='pistol';
  const t=s.pedestals.find(x=>x.kind==='weapon');p.x=t.x;p.y=t.y+70;
  const before=__game.timeNow;__game.doPickup();
  const g=__game.pickups.find(q=>!q.chest);
  return{ttl:__game.modeRules().groundWeaponTtl,ground:g&&g.weapon,craft:g&&g.craftLv,
    left:g?Math.round((g.despawnAt-before)*10)/10:null,pedestals:s.pedestals.length}});
assert('shrineSwapDropsOld12s',R.shrineDrop.ttl===12&&R.shrineDrop.ground==='pistol'
  &&R.shrineDrop.craft===2&&R.shrineDrop.left>=11.9&&R.shrineDrop.left<=12.1
  &&R.shrineDrop.pedestals===0,R.shrineDrop);

/* 剩3秒還在、到期消失（直接撥 despawnAt 驗清理入口，不等真12秒） */
R.shrineExpire=await page.evaluate(()=>{
  const g=__game.pickups.find(q=>!q.chest);
  g.despawnAt=__game.timeNow+3;__game.updateGroundWeapons();
  const aliveAt3=__game.pickups.includes(g);
  g.despawnAt=__game.timeNow-0.01;__game.updateGroundWeapons();
  return{aliveAt3,gone:!__game.pickups.includes(g)}});
assert('shrineGroundExpires',R.shrineExpire.aliveAt3&&R.shrineExpire.gone,R.shrineExpire);

/* 波次結束刷新不額外清地上武器（只看12秒計時） */
R.shrineWaveKeep=await page.evaluate(()=>{
  __game.pickups.push({x:900,y:1120,weapon:'bow',craftLv:1,bob:0});
  __game.updateGroundWeapons();
  const g=__game.pickups.find(q=>q.weapon==='bow');
  const stamped=g&&g.despawnAt!==undefined;
  __game.refreshShrinePrep(false);
  return{stamped,kept:__game.pickups.includes(g),wave:__game.shrine.wave}});
assert('shrineWaveEndKeepsGround',R.shrineWaveKeep.stamped&&R.shrineWaveKeep.kept,R.shrineWaveKeep);

/* 主線：地上武器不計時，離開房間存回該房、回來還在；起點散彈不重刷 */
await page.evaluate(()=>{localStorage.clear();__game.start()});
await page.waitForTimeout(400);
R.mainKeep=await page.evaluate(()=>{
  const startRoom=__game.curRoom;
  const shot0=__game.pickups.filter(q=>q.weapon==='shotgun').length;
  __game.pickups.push({x:500,y:300,weapon:'bow',craftLv:0,bob:0});
  __game.updateGroundWeapons();
  const noTimer=__game.pickups.every(q=>q.despawnAt===undefined);
  __game.stashGroundWeapons();
  const other=__game.mapRooms.findIndex((r,i)=>i!==startRoom);
  __game.setCurRoom(other);__game.buildRoom();
  const goneInOther=!__game.pickups.some(q=>q.weapon==='bow');
  __game.setCurRoom(startRoom);__game.buildRoom();
  const back=__game.pickups.filter(q=>q.weapon==='bow').length;
  const shotBack=__game.pickups.filter(q=>q.weapon==='shotgun').length;
  return{ttl:String(__game.modeRules().groundWeaponTtl),shot0,noTimer,goneInOther,back,shotBack}});
assert('mainGroundPersistsRoom',R.mainKeep.ttl==='Infinity'&&R.mainKeep.shot0===1
  &&R.mainKeep.noTimer&&R.mainKeep.goneInOther&&R.mainKeep.back===1&&R.mainKeep.shotBack===1,R.mainKeep);

assert('noPageError',errs.length===0,errs);
console.log(JSON.stringify(R,null,1));
await browser.close();
