/* 貼身手刀＋木箱攻擊方式（照元氣騎士）：
   貼近敵人（含Boss）新點攻擊→手刀取代遠程武器、不耗能、無冷卻連點幾下揮幾下、
   傷害依角色（騎士4）；按住連射敵人貼上來不切手刀；空房貼木箱按攻擊仍是射擊（耗能照扣），
   近戰武器揮砍打木箱；雙持手刀第二下跟上。
   用法：npm i playwright-core 後 node tools/crate-melee-test.mjs */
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
  p.weapon=w;p.weapons=[w];p.wi=0;p.crit=0;p.energy=100;p.dualT=0;p.fireCd=0;p.meleeT=0;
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

/* 5 貼身Boss新點：手刀不射子彈、不耗能、騎士傷害4；冷卻中連點第二下照揮（無冷卻） */
await setup('pistol');
const boss=await page.evaluate(()=>{const g=window.__game,p=g.player;
  const b=g.spawnFoe('boss',p.x+90,p.y);b.hp=b.maxHp=500;b.harmless=99;p.target=b;
  const e0=p.energy;g.shoot();const hp1=b.hp;
  p.fireCd=.2;g.shoot(); /* 武器冷卻中連點：手刀無冷卻照揮 */
  return{bullets:g.bullets.length,energy:p.energy,e0,hp1,hp2:b.hp,meleeT:p.meleeT}});
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/296-basic-melee-boss-phone.png'});
/* 6 蓄力弓貼身新點：手刀優先、不進蓄力 */
await setup('bow');
const charge=await page.evaluate(()=>{const g=window.__game,p=g.player;
  const e=g.spawnFoe('chaser',p.x+52,p.y);e.hp=e.maxHp=500;e.harmless=99;p.target=e;
  g.shoot();return{bullets:g.bullets.length,charging:p.charging,meleeT:p.meleeT,hp:e.hp}});
/* 7 雙持貼身：第二下0.1秒後跟上，總傷害2下 */
await setup('pistol');
await page.evaluate(()=>{const g=window.__game,p=g.player;p.dualT=4;
  const e=g.spawnFoe('chaser',p.x+52,p.y);e.hp=e.maxHp=500;e.harmless=99;p.target=e;g.shoot()});
await page.waitForTimeout(350);
const dual=await page.evaluate(()=>({hp:window.__game.enemies[0].hp,bullets:window.__game.bullets.length}));
/* 8 按住連射、敵人貼上來：繼續射子彈不切手刀 */
await setup('pistol');
await page.evaluate(()=>{const g=window.__game,p=g.player;
  const e=g.spawnFoe('chaser',p.x+300,p.y);e.hp=e.maxHp=5000;e.harmless=99;e.speed=0;p.target=e;g.setAtk(true)});
await page.waitForTimeout(500);
await page.evaluate(()=>{const g=window.__game,p=g.player;g.enemies[0].x=p.x+52;g.enemies[0].y=p.y});
await page.waitForTimeout(700);
const heldClose=await page.evaluate(()=>{const g=window.__game;g.setAtk(false);
  return{meleeT:g.player.meleeT,hp:g.enemies[0].hp}});

/* 9 精英貼身同小怪/Boss：手刀；岩石障礙物單獨貼近：射擊不揮砍 */
await setup('pistol');
const elite=await page.evaluate(()=>{const g=window.__game,p=g.player;
  const e=g.spawnFoe('chaser',p.x+52,p.y,true);e.hp=e.maxHp=500;e.harmless=99;p.target=e;g.shoot();
  return{bullets:g.bullets.length,hp:e.hp,meleeT:p.meleeT}});
await setup('staff');
await page.evaluate(()=>{const g=window.__game;g.setObs([{x:452,y:268,w:64,h:64,type:'rock',hp:Infinity,dead:false,flash:0}]);g.shoot()});
const rock=await snap();
await browser.close();
const ok=fresh.bullets===1&&fresh.energy===96&&fresh.meleeT===0
  &&held.energy<=92&&held.meleeT===0 /* 連射耗能證明持續出彈（彈打碎木箱後飛出房間會消失，不數在飛彈數） */
  &&sword.bullets===0&&sword.energy===100&&sword.meleeT>0&&sword.crateHp<6
  &&foe.bullets===0&&foe.meleeT>0
  &&boss.bullets===0&&boss.energy===boss.e0&&boss.hp1===496&&boss.hp2===492
  &&charge.bullets===0&&!charge.charging&&charge.meleeT>0&&charge.hp===496
  &&dual.hp===492&&dual.bullets===0
  &&heldClose.meleeT===0&&heldClose.hp<5000
  &&elite.bullets===0&&elite.hp===496&&elite.meleeT>0
  &&rock.bullets===1&&rock.energy===96&&rock.meleeT===0&&errs.length===0;
console.log(JSON.stringify({fresh,held,sword,foe,boss,charge,dual,heldClose,elite,rock,errs,ok},null,1));
process.exit(ok?0:1);
