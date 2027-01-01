/* 小地圖與出口引導（照元氣騎士）：特殊圖示、目前位置、出口方向 BFS、鎖門不引導 */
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

// 固定地圖：起點-戰鬥-寶箱 / 戰鬥-雕像 / 出口在東北，驗 BFS 方向與距離
await page.evaluate(()=>{__game.start('normal');
  const m=__game.mapRooms;m.length=0;
  const T={w:11,h:11};
  m.push({gx:0,gy:0,type:'start',cleared:true,visited:true,seed:1,tiles:T},
         {gx:1,gy:0,type:'combat',cleared:false,visited:false,seed:2,tiles:{w:15,h:15}},
         {gx:2,gy:0,type:'chest',cleared:false,visited:false,seed:3,tiles:T},
         {gx:1,gy:-1,type:'statue',cleared:false,visited:false,seed:4,tiles:T},
         {gx:2,gy:-1,type:'portal',cleared:false,visited:false,seed:5,tiles:T},
         {gx:0,gy:1,type:'shop',cleared:false,visited:false,seed:6,tiles:T});
  __game.setCurRoom(0);__game.buildRoom('w');});
await page.waitForTimeout(400);
R.guide=await page.evaluate(()=>__game.exitDir());
assert('exitBfsEast3',R.guide&&R.guide.dir==='e'&&R.guide.dist===3&&R.guide.exitType==='portal',R.guide);
// 小地圖繪製不報錯
R.draw=await page.evaluate(()=>{try{__game.drawMinimap();return true}catch(e){return String(e)}});
assert('minimapDraws',R.draw===true,R.draw);
// 進戰鬥房鎖門：引導膠囊不顯示（doorsUnlocked false），清怪後恢復
await page.evaluate(()=>{__game.setCurRoom(1);__game.buildRoom('w')});
await page.waitForTimeout(1600);
R.locked=await page.evaluate(()=>({unlocked:__game.doorsUnlocked(),foes:__game.enemies.length+__game.warnings.length}));
assert('lockedNoGuide',R.locked.unlocked===false&&R.locked.foes>0,R.locked);
await page.evaluate(()=>{__game.enemies.length=0;__game.warnings.length=0});
R.open=await page.evaluate(()=>({unlocked:__game.doorsUnlocked(),guide:__game.exitDir()}));
assert('clearGuideBack',R.open.unlocked===true&&['e','n'].includes(R.open.guide.dir)&&R.open.guide.dist===2,R.open);
// Boss 關出口型別
await page.evaluate(()=>{__game.mapRooms[4].type='boss';__game.setCurRoom(0)});
R.boss=await page.evaluate(()=>__game.exitDir());
assert('bossExitType',R.boss&&R.boss.exitType==='boss',R.boss);

console.log(JSON.stringify({R,errs},null,1));
await browser.close();
const failed=Object.entries(R).filter(([k,v])=>v&&v.passed===false);
if(errs.length||failed.length){console.log('FAILED',failed.map(f=>f[0]),errs);process.exit(1)}
console.log('minimap-test OK');
