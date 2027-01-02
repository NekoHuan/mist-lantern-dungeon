/* 刀劍揮砍刀光連拍（手機橫式）：霧芽蘿蔔瞄右邊木樁，起手→中段→落點，
   刀光只跟刀身已掃過軌跡，第一瞬間頭上不先冒完整弧 */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(700);await page.click('#btnEnter');await page.waitForTimeout(400);
await page.evaluate(()=>__game.start('normal'));await page.waitForTimeout(700);
await page.evaluate(()=>{const G=__game;G.enemies.length=0;G.bullets.length=0;G.setObs([]);
  G.shopItems.length=0;G.drops.length=0;G.pickups.length=0;if(G.npc){G.npc.x=-9999;G.npc.y=-9999}
  G.player.weapons=['radish',null];G.player.wi=0;G.player.weapon='radish';
  G.player.fireCd=0;G.player.dualT=0;G.player.x=430;G.player.y=330;
  document.getElementById('weaponName').textContent='霧芽蘿蔔';
  const f=G.spawnFoe('chaser',G.player.x+170,G.player.y);f.hp=9999;f.maxHp=9999;f.speed=0;
  G.snapCam();G.shoot()});
await page.waitForTimeout(120);
const frames=[.97,.78,.5,.22];
for(let i=0;i<frames.length;i++){
  await page.evaluate(fr=>{const G=__game;
    clearInterval(window.__holdShot);
    window.__holdShot=setInterval(()=>{G.player.meleeT=G.player.meleeDur*fr},5)},frames[i]);
  await page.waitForTimeout(60);
  await page.screenshot({path:`/tmp/blade-arc-${i}.png`,
    clip:{x:226,y:36,width:400,height:320}});
}
await page.evaluate(()=>clearInterval(window.__holdShot));
console.log(JSON.stringify({errs}));
await browser.close();if(errs.length)process.exit(1);
