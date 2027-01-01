/* 木箱攻擊方式（照元氣騎士，2026-12-31 查證）：
   手刀只在貼近敵人時取代遠程武器；空房貼木箱按攻擊仍是射擊（耗能照扣），
   近戰武器揮砍打木箱。用法：npm i playwright-core 後 node tools/crate-melee-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(300);
const setup=async weapon=>page.evaluate(w=>{
  const g=window.__game;g.start('normal');
  g.enemies.length=0;g.eBullets.length=0;g.bullets.length=0;
  const p=g.player;p.x=400;p.y=300;p.moveDx=1;p.moveDy=0;p.aim=0;p.target=null;
  p.weapon=w;p.weapons=[w];p.wi=0;p.energy=100;p.dualT=0;p.fireCd=0;p.meleeT=0;
  g.setObs([{x:452,y:268,w:64,h:64,type:'crate',hp:6,dead:false,flash:0}]);
},weapon);
const snap=()=>page.evaluate(()=>{const g=window.__game,p=g.player;
  return{bullets:g.bullets.length,energy:p.energy,meleeT:p.meleeT,crateHp:g.roomObs[0].hp,crateDead:g.roomObs[0].dead}});
/* 1 空房遠程（法杖）貼木箱新按：射擊不揮砍、耗能 */
await setup('staff');await page.evaluate(()=>window.__game.shoot());
const fresh=await snap();
await page.waitForTimeout(60);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/174-crate-shoot-empty.png'});
/* 2 按住連射：持續出彈、不切揮砍 */
await setup('staff');
await page.evaluate(()=>window.__game.setAtk(true));await page.waitForTimeout(1700);
await page.evaluate(()=>window.__game.setAtk(false));
const held=await snap();
/* 3 近戰長劍貼木箱：揮砍打掉木箱、不出彈不耗能 */
await setup('sword');await page.evaluate(()=>window.__game.shoot());
const sword=await snap();
/* 4 回歸：貼敵人新按仍手刀揮擊 */
await setup('staff');
await page.evaluate(()=>{const g=window.__game;g.spawnFoe('chaser',452,300);g.player.target=g.enemies[0];g.shoot()});
const foe=await snap();
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/174-crate-melee.png'});
await browser.close();
const ok=fresh.bullets===1&&fresh.energy===96&&fresh.meleeT===0
  &&held.energy<=92&&held.meleeT===0 /* 連射耗能證明持續出彈（彈打碎木箱後飛出房間會消失，不數在飛彈數） */
  &&sword.bullets===0&&sword.energy===100&&sword.meleeT>0&&sword.crateHp<6
  &&foe.bullets===0&&foe.meleeT>0&&errs.length===0;
console.log(JSON.stringify({fresh,held,sword,foe,errs,ok},null,1));
process.exit(ok?0:1);
