/* 錘子落點截圖（手機橫式）：有敵人落點在敵人腳下／沒敵人砸前方地面 */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(700);await page.click('#btnEnter');await page.waitForTimeout(400);
await page.evaluate(()=>__game.start('normal'));await page.waitForTimeout(700);
async function setup(withFoe){await page.evaluate(wf=>{const G=__game;G.enemies.length=0;G.setObs([]);
  G.player.weapons=['hammer',null];G.player.wi=0;G.player.weapon='hammer';G.player.fireCd=0;
  G.player.x=430;G.player.y=330;G.player.aim=0;G.player.moveDx=1;G.player.moveDy=0;
  if(wf){const f=G.spawnFoe('chaser',G.player.x+135,G.player.y);f.hp=9999;f.maxHp=9999;f.speed=0}
  G.snapCam()},withFoe);await page.waitForTimeout(300);
  await page.evaluate(()=>__game.shoot());await page.waitForTimeout(230)}
await setup(true);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/264-hammer-impact-foe-phone.png'});
const a=await page.evaluate(()=>({impactDx:__game.player.meleeImpactX-__game.player.x}));
await setup(false);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/265-hammer-impact-empty-phone.png'});
const b=await page.evaluate(()=>({impactDx:__game.player.meleeImpactX-__game.player.x}));
console.log(JSON.stringify({withFoe:a,noFoe:b,errs}));
await browser.close();if(errs.length)process.exit(1);
