/* 刀劍揮砍與劍氣同方向截圖（手機橫式）：敵人在右上，刀身中段與劍氣同往右上 */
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
  G.player.weapons=['skyblade',null];G.player.wi=0;G.player.weapon='skyblade';
  G.player.fireCd=0;G.player.dualT=0;G.player.x=430;G.player.y=330;
  G.player.aim=Math.PI;G.player.moveDx=-1;G.player.moveDy=0;
  document.getElementById('weaponName').textContent='蒼穹裂空劍';
  const f=G.spawnFoe('chaser',G.player.x+240,G.player.y-240);f.hp=9999;f.maxHp=9999;f.speed=0;
  G.snapCam()});
await page.waitForTimeout(300);
await page.evaluate(()=>{const G=__game;G.shoot();
  G.player.meleeT=G.player.meleeDur/2; /* 固定揮砍中段截圖：刀身正對右上敵人 */
  const w=G.bullets.find(b=>b.wid==='skyblade');
  if(w){w.x=G.player.x+92;w.y=G.player.y-92}
  window.__holdShot=setInterval(()=>{G.player.meleeT=G.player.meleeDur/2;
    if(w){w.x=G.player.x+92;w.y=G.player.y-92}},5)});
await page.waitForTimeout(16);
const info=await page.evaluate(()=>{const G=__game,w=G.bullets.find(b=>b.wid==='skyblade');
  return{meleeAng:G.player.meleeAng,waveAng:w?Math.atan2(w.vy,w.vx):null}});
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/283-sword-wave-aim-phone.png'});
console.log(JSON.stringify({info,errs}));
await browser.close();if(errs.length)process.exit(1);
