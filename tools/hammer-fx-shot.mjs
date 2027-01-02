/* 錘子地面震波連拍驗證（手機橫式）：舉起→砸下→三圈震波擴散 */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(700);await page.click('#btnEnter');await page.waitForTimeout(400);
await page.evaluate(()=>__game.start('normal'));await page.waitForTimeout(700);
await page.evaluate(()=>{const G=__game;G.enemies.length=0;G.setObs([]);
  G.player.weapons=['hammer',null];G.player.wi=0;G.player.weapon='hammer';G.player.fireCd=0;
  G.player.x=520;G.player.y=330;G.player.aim=0;G.player.moveDx=1;G.player.moveDy=0;G.snapCam()});
await page.waitForTimeout(350);
await page.evaluate(()=>__game.shoot());
const shots=[[40,'259-hammer-raise-phone.png'],[90,'260-hammer-impact-phone.png'],
  [90,'261-hammer-wave1-phone.png'],[120,'262-hammer-wave2-phone.png']];
for(const [wait,name] of shots){await page.waitForTimeout(wait);
  await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/'+name})}
const st=await page.evaluate(()=>({groundFx:__game.groundFx.length,shake:__game.shake}));
console.log(JSON.stringify({st,errs}));
await browser.close();
if(errs.length)process.exit(1);
