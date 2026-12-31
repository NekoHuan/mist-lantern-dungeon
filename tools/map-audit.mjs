import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const br=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const pg=await br.newPage({viewport:{width:852,height:393}});
const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
await pg.goto(new URL('../index.html',import.meta.url).href);
await pg.waitForTimeout(500);await pg.click('#btnEnter');await pg.waitForTimeout(300);
await pg.evaluate(()=>__game.start('normal'));await pg.waitForTimeout(300);
// 進戰鬥房
await pg.evaluate(()=>{const G=__game;const i=G.mapRooms.findIndex(r=>r.type==='combat');G.setCurRoom(i);G.buildRoom()});
await pg.waitForTimeout(200);
// 角落射擊矩陣：四角 x 八方向 x 單/雙持，量測子彈最遠飛行（朝房內方向須接近射程或打到對牆）
const shoot=await pg.evaluate(async()=>{const G=__game,p=G.player;
 const out=[];
 const corners=[[G.WALL+p.r,G.WALL+p.r],[G.W-G.WALL-p.r,G.WALL+p.r],[G.WALL+p.r,G.H-G.WALL-p.r],[G.W-G.WALL-p.r,G.H-G.WALL-p.r]];
 for(const dual of [false,true])for(let ci=0;ci<4;ci++)for(let di=0;di<8;di++){
   G.enemies.length=0;G.setObs([]);G.bullets.length=0;
   p.x=corners[ci][0];p.y=corners[ci][1];p.weapon='bow';p.energy=999;p.dualT=dual?99:0;
   const ang=di*Math.PI/4;p.aim=ang;p.face=Math.cos(ang)>=0?1:-1;
   const sx=p.x,sy=p.y;G.shoot();
   let maxD=0,n0=G.bullets.length;
   for(let t=0;t<40;t++){await new Promise(r=>setTimeout(r,50));
     for(const b of G.bullets)maxD=Math.max(maxD,Math.hypot(b.x-sx,b.y-sy));
     if(!G.bullets.length)break}
   out.push({dual,corner:ci,dir:di,n0,maxD:Math.round(maxD)});
 }
 return out});
const inward={0:[0,1,2],1:[2,3,4],2:[0,6,7],3:[4,5,6]}; // 朝房內（含沿牆）方向
let bad=0;
for(const r of shoot){
  const isIn=inward[r.corner].includes(r.dir);
  const expectN=r.dual?2:1;
  if(r.n0!==expectN){console.log('BAD count',r);bad++}
  if(isIn&&r.maxD<300){console.log('BAD short inward',r);bad++}
}
console.log('shoot matrix',shoot.length,'bad',bad);
console.log('sample TL dual',shoot.filter(r=>r.dual&&r.corner===0));
// 敵人四角可達：玩家躲角落，追擊怪從中央來，5秒內接觸到（距離<e.r+p.r）
for(let ci=0;ci<4;ci++){
 const r=await pg.evaluate(async(ci)=>{const G=__game,p=G.player;
  G.setObs([]);G.enemies.length=0;G.bullets.length=0;
  const corners=[[G.WALL+p.r,G.WALL+p.r],[G.W-G.WALL-p.r,G.WALL+p.r],[G.WALL+p.r,G.H-G.WALL-p.r],[G.W-G.WALL-p.r,G.H-G.WALL-p.r]];
  p.x=corners[ci][0];p.y=corners[ci][1];p.hp=p.maxHp;p.shield=p.maxShield;p.invuln=0;
  G.spawnFoe('chaser',G.W/2,G.H/2,false);
  const e=G.enemies[G.enemies.length-1];e.harmless=0;e.hp=9999;e.maxHp=9999;
  let minD=1e9;const hp0=p.hp+p.shield;
  for(let t=0;t<100;t++){await new Promise(r=>setTimeout(r,50));
    minD=Math.min(minD,Math.hypot(e.x-p.x,e.y-p.y));
    if(p.hp+p.shield<hp0)break}
  return {minD:Math.round(minD),need:e.r+p.r-4,hurt:p.hp+p.shield<hp0,ex:Math.round(e.x),ey:Math.round(e.y)}} ,ci);
 console.log('corner reach',ci,r);
}
// 角落旁有掩體：玩家躲掩體與牆之間，敵人可達？
const obs=await pg.evaluate(async()=>{const G=__game,p=G.player;
 G.enemies.length=0;
 G.setObs([{x:G.WALL+70,y:G.WALL+70,w:64,h:64,type:'rock',hp:999,maxHp:999,flash:0}]);
 p.x=G.WALL+p.r;p.y=G.WALL+p.r;p.hp=p.maxHp;p.shield=p.maxShield;p.invuln=0;
 G.spawnFoe('chaser',G.W/2,G.H/2,false);
 const e=G.enemies[G.enemies.length-1];e.harmless=0;e.hp=9999;e.maxHp=9999;
 let minD=1e9;const hp0=p.hp+p.shield;
 for(let t=0;t<120;t++){await new Promise(r=>setTimeout(r,50));
   minD=Math.min(minD,Math.hypot(e.x-p.x,e.y-p.y));
   if(p.hp+p.shield<hp0)break}
 return {minD:Math.round(minD),hurt:p.hp+p.shield<hp0,ex:Math.round(e.x),ey:Math.round(e.y)}});
console.log('corner+obs reach',obs,'errs',errs);

// 精英角落可達（通道餘裕縮小）
const elite=await pg.evaluate(async()=>{const G=__game,p=G.player;
 G.setObs([]);G.enemies.length=0;p.x=G.WALL+p.r;p.y=G.WALL+p.r;p.hp=p.maxHp;p.shield=p.maxShield;p.invuln=0;
 G.spawnFoe('chaser',G.W/2,G.H/2,true);
 const e=G.enemies[G.enemies.length-1];e.harmless=0;e.hp=9999;e.maxHp=9999;
 let minD=1e9;const hp0=p.hp+p.shield;
 for(let t=0;t<120;t++){await new Promise(r=>setTimeout(r,50));
   minD=Math.min(minD,Math.hypot(e.x-p.x,e.y-p.y));if(p.hp+p.shield<hp0)break}
 return {minD:Math.round(minD),hurt:p.hp+p.shield<hp0,elite:e.elite}});
console.log('elite corner reach',elite);
// 遠程怪打角落玩家
const ranged=await pg.evaluate(async()=>{const G=__game,p=G.player;
 G.setObs([]);G.enemies.length=0;p.x=G.WALL+p.r;p.y=G.WALL+p.r;p.hp=p.maxHp;p.shield=p.maxShield;p.invuln=0;
 G.spawnFoe('spitter',G.W/2,G.H/2,false);
 const e=G.enemies[G.enemies.length-1];e.harmless=0;e.hp=9999;e.maxHp=9999;
 const hp0=p.hp+p.shield;let shots=0;
 for(let t=0;t<160;t++){await new Promise(r=>setTimeout(r,50));
   shots=Math.max(shots,G.eBullets.length);if(p.hp+p.shield<hp0)break}
 return {hurt:p.hp+p.shield<hp0,shots}});
console.log('ranged corner',ranged);
// 擦掩體上緣射擊（左上角沿牆向右，掩體在彈道下緣）
const graze=await pg.evaluate(async()=>{const G=__game,p=G.player;
 G.enemies.length=0;G.bullets.length=0;
 G.setObs([{x:322,y:92,w:64,h:64,type:'rock',hp:Infinity,maxHp:Infinity,flash:0}]);
 p.x=G.WALL+p.r;p.y=G.WALL+p.r;p.weapon='bow';p.energy=999;p.dualT=99;p.aim=0;p.face=1;G.shoot();
 let maxD=0;for(let t=0;t<30;t++){await new Promise(r=>setTimeout(r,50));
   for(const b of G.bullets)maxD=Math.max(maxD,b.x-p.x);if(!G.bullets.length)break}
 return {maxD:Math.round(maxD)}});
console.log('obs graze dual bow',graze);
await br.close();
