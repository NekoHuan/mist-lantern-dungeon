import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const br=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const pg=await br.newPage({viewport:{width:852,height:393}});
const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
await pg.goto(new URL('../index.html',import.meta.url).href);
await pg.waitForTimeout(500);await pg.click('#btnEnter');await pg.waitForTimeout(300);
await pg.evaluate(()=>__game.start('normal'));await pg.waitForTimeout(300);
// 進戰鬥房清怪，遠處放金幣/能量/藥水/愛心（滿血）
const before=await pg.evaluate(()=>{const G=__game;
 const idx=G.mapRooms.findIndex(r=>r.type==='combat');G.mapRooms.forEach(r=>r.cleared=true);
 // 直接切到戰鬥房
 return {idx,types:G.mapRooms.map(r=>r.type)}});
console.log(before);
await pg.evaluate(()=>{const G=__game;const i=G.mapRooms.findIndex(r=>r.type==='combat');G.setCurRoom(i);G.buildRoom()});await pg.waitForTimeout(200);
console.log('roomType',await pg.evaluate(()=>__game.roomType));
const r=await pg.evaluate(async()=>{const G=__game,p=G.player;
 G.enemies.length=0;p.x=120;p.y=120;p.hp=p.maxHp;p.energy=0;const coins0=p.coins;
 G.drops.length=0;
 G.drops.push({x:G.W-120,y:G.H-120,kind:'coin',val:7,bob:0});
 G.drops.push({x:G.W-120,y:120,kind:'crystal',bob:0});
 G.drops.push({x:G.W/2,y:G.H-100,kind:'potion',bob:0});
 G.drops.push({x:G.W/2,y:100,kind:'heart',bob:0});
 await new Promise(res=>setTimeout(res,1600));
 return {coinsGain:p.coins-coins0,energy:p.energy,left:G.drops.map(d=>d.kind),hp:p.hp,maxHp:p.maxHp}});
console.log('cleared absorb',r,'errs',errs);
await pg.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/164-clear-absorb.png'});
await br.close();
