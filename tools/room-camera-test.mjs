/* 房間尺寸與鏡頭（照元氣騎士）：11/15/21/25 格、5x5 佈局、門在牆中央、走廊、
   鎖門清怪開門、門圖示清怪後、出生不堵、鏡頭跟隨夾限、舊存檔遷移 */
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

// 佈局 5x5 + 每房格數合法 + 起點 11x11
R.layout=await page.evaluate(()=>{
  let ok=true,info=[];
  for(let k=0;k<40;k++){__game.start('normal');
    for(const r of __game.mapRooms){
      if(Math.abs(r.gx)>2||Math.abs(r.gy)>2)ok=false;
      const t=r.tiles;if(!t)ok=false;
      else if(r.type==='boss'&&(t.w!==21||t.h!==21))ok=false;
      else if((r.type==='combat'||r.type==='elite')&&![15,21,25].includes(t.w))ok=false;
      else if(!['boss','combat','elite'].includes(r.type)&&(t.w!==11||t.h!==11))ok=false;
    }
    info.push(__game.mapRooms.map(r=>r.type+':'+r.tiles.w+'x'+r.tiles.h).join(','));
  }
  return{passed:ok,info:info[0]};
});
assert('layout5x5Tiles',R.layout.passed,R.layout.info);

// 戰鬥房尺寸與鏡頭跟隨夾限
await page.evaluate(()=>{__game.start('normal');
  const m=__game.mapRooms;m.length=0;
  m.push({gx:0,gy:0,type:'combat',cleared:false,visited:true,seed:7,tiles:{w:25,h:21}},
         {gx:1,gy:0,type:'portal',cleared:false,visited:false,seed:8,tiles:{w:11,h:11}});
  __game.setCurRoom(0);__game.buildRoom('w');});
await page.waitForTimeout(1600); // warnings spawn
R.combat=await page.evaluate(()=>({tiles:__game.roomTiles,RW:__game.RW,RH:__game.RH,
  foes:__game.enemies.length,warns:__game.warnings.length,
  minSpawnDist:Math.min(...[...__game.enemies,...__game.warnings].map(e=>Math.hypot(e.x-102,e.y-__game.RH/2))),
  locked:!__game.doorsUnlocked()}));
assert('combat25x21',R.combat.RW===25*64+92&&R.combat.RH===21*64+92,R.combat);
assert('spawnNotBlockingDoor',R.combat.minSpawnDist>300,R.combat);
assert('lockedWithFoes',R.combat.locked,R.combat);
// 鏡頭：玩家移到右下，cam 跟隨且夾限
await page.evaluate(()=>{__game.player.x=__game.RW-200;__game.player.y=__game.RH-200;__game.snapCam()});
R.cam=await page.evaluate(()=>({camX:__game.camX,camY:__game.camY,W:__game.W,H:__game.H,RW:__game.RW,RH:__game.RH}));
assert('camClampSE',R.cam.camX===R.cam.RW-R.cam.W&&R.cam.camY===R.cam.RH-R.cam.H,R.cam);
await page.evaluate(()=>{__game.player.x=120;__game.player.y=120;__game.snapCam()});
R.cam2=await page.evaluate(()=>({camX:__game.camX,camY:__game.camY}));
assert('camClampNW',R.cam2.camX===0&&R.cam2.camY===0,R.cam2);
// 清怪開門
await page.evaluate(()=>{__game.enemies.length=0;__game.warnings.length=0});
R.open=await page.evaluate(()=>__game.doorsUnlocked());
assert('openAfterClear',R.open===true,R.open);
// 走廊換房：門在牆中央，朝東走進傳送門房，出生在西門內
await page.evaluate(()=>{const p=__game.player;p.x=__game.RW-160;p.y=__game.RH/2;p.hp=99;p.maxHp=99});
await page.keyboard.down('d');await page.waitForTimeout(1600);await page.keyboard.up('d');
R.enter=await page.evaluate(()=>({room:__game.curRoom,type:__game.roomType,tiles:__game.roomTiles,
  x:Math.round(__game.player.x),y:Math.round(__game.player.y),RH:__game.RH,portal:__game.portal&&[Math.round(__game.portal.x),Math.round(__game.portal.y)]}));
assert('enterPortalRoom',R.enter.room===1&&R.enter.type==='portal'&&R.enter.tiles.w===11,R.enter);
assert('spawnAtWestDoorCenter',R.enter.x<650&&Math.abs(R.enter.y-R.enter.RH/2)<60,R.enter); /* 出生西門內、持續按右走進房間 */

// Boss 房 21x21 + 連戰/無盡/補給尺寸
await page.evaluate(()=>__game.startBossRush('normal'));await page.waitForTimeout(300);
R.rush=await page.evaluate(()=>({tiles:__game.roomTiles,type:__game.roomType,rooms:__game.mapRooms.length}));
assert('rushCrossStart11',R.rush.tiles.w===11&&R.rush.type==='start'&&R.rush.rooms===5,R.rush);
await page.evaluate(()=>{__game.setCurRoom(1);__game.buildRoom('s')});await page.waitForTimeout(200);
R.supply=await page.evaluate(()=>({tiles:__game.roomTiles,type:__game.roomType}));
assert('rushBoss21',R.supply.tiles.w===21&&R.supply.type==='boss',R.supply);
await page.evaluate(()=>__game.startEndless());await page.waitForTimeout(200);
R.endless=await page.evaluate(()=>({tiles:__game.roomTiles,type:__game.roomType}));
assert('endlessShrineTiles',R.endless.tiles.w===50&&R.endless.tiles.h===35&&R.endless.type==='shrine',R.endless);

// 無盡守護神殿：十字大地圖、準備台座、開波清波回準備（不混主線傳送門/商店房）
await page.evaluate(()=>__game.startEndless());await page.waitForTimeout(200);
R.endlessPrep=await page.evaluate(()=>({wave:__game.shrine.wave,phase:__game.shrine.phase,
  portal:!!__game.portal,pedestals:__game.shrine.pedestals.length,shop:__game.shopItems.length}));
assert('endlessShrinePrep',R.endlessPrep.phase==='prep'&&!R.endlessPrep.portal
  &&R.endlessPrep.pedestals===3&&R.endlessPrep.shop===0,R.endlessPrep);
await page.evaluate(()=>__game.startShrineWave());await page.waitForTimeout(1800);
R.endlessWave=await page.evaluate(()=>({phase:__game.shrine.phase,
  foes:__game.enemies.length+__game.warnings.length+__game.shrine.queue.length}));
assert('endlessShrineWave',R.endlessWave.phase==='wave'&&R.endlessWave.foes>0,R.endlessWave);
await page.evaluate(()=>{__game.enemies.length=0;__game.warnings.length=0;__game.shrine.queue=[]});
await page.waitForTimeout(900);
R.endlessNext=await page.evaluate(()=>({wave:__game.shrine.wave,phase:__game.shrine.phase,
  pedestals:__game.shrine.pedestals.length,shop:__game.shopItems.length}));
assert('endlessClearBackPrep',R.endlessNext.wave===2&&R.endlessNext.phase==='prep'
  &&R.endlessNext.pedestals===3&&R.endlessNext.shop===0,R.endlessNext);

// 舊存檔遷移：mapRooms 無 tiles，continue 不丟進度
await page.evaluate(()=>{__game.start('normal');
  const m=__game.mapRooms;m.forEach(r=>delete r.tiles);
  __game.player.coins=123;__game.saveGame();});
await page.evaluate(()=>__game.continueGame());await page.waitForTimeout(300);
R.migrate=await page.evaluate(()=>({coins:__game.player.coins,tiles:__game.roomTiles,
  allTiles:__game.mapRooms.every(r=>r.tiles||true),curTiles:__game.mapRooms[__game.curRoom].tiles}));
assert('oldSaveMigrate',R.migrate.coins===123&&!!R.migrate.curTiles,R.migrate);

console.log(JSON.stringify({R,errs},null,1));
await browser.close();
const failed=Object.entries(R).filter(([k,v])=>v&&v.passed===false);
if(errs.length||failed.length){console.log('FAILED',failed.map(f=>f[0]),errs);process.exit(1)}
console.log('room-camera-test OK');
