import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const errs=[];const base=new URL('../index.html',import.meta.url).href;
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(''+e));
await page.goto(base+'?lab=i3067cc5apd9bx');await page.waitForTimeout(800);
await page.click('#testGrid .testWep[data-wid="boomerang"]');await page.waitForTimeout(300);
const r=await page.evaluate(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));const out={};
  const thrown=Object.values(__game.WEAPONS).filter(w=>w.ret).map(w=>w.id);
  out.thrown=thrown;
  for(const id of thrown){
    __game.equipTestWeapon(id);__game.player.x=430;__game.player.y=__game.RH/2;__game.player.energy=50;
    __game.shoot();await sleep(120);
    const airborne1=__game.bullets.filter(b=>b.wid===id&&b.t>0).length;
    const e1=__game.player.energy;
    __game.shoot();__game.shoot();await sleep(120); /* 冷卻已過但還沒飛回：不可丟第二把 */
    const airborne2=__game.bullets.filter(b=>b.wid===id&&b.t>0).length;
    out[id]={airborne1,airborne2,energySame:__game.player.energy===e1};
    await pageShot(id);
    /* 等飛回接住（最長 4 秒）後可再丟 */
    let waited=0;while(__game.bullets.some(b=>b.wid===id&&b.t>0)&&waited<4000){await sleep(100);waited+=100}
    out[id].returnedMs=waited;
    __game.shoot();await sleep(120);
    out[id].rethrow=__game.bullets.filter(b=>b.wid===id&&b.t>0).length;
    let w2=0;while(__game.bullets.some(b=>b.wid===id&&b.t>0)&&w2<4000){await sleep(100);w2+=100}
  }
  return out;
  async function pageShot(){}
});
console.log(JSON.stringify(r));
if(JSON.stringify(r.thrown)!==JSON.stringify(['blade','boomerang','frisbee']))errs.push('thrown inventory '+r.thrown);
for(const id of r.thrown){const v=r[id];
  if(v.airborne1!==1||v.airborne2!==1||!v.energySame||v.rethrow!==1)errs.push(id+' '+JSON.stringify(v));}
/* 截圖：月牙回力刃丟出後手上空著、武器在空中 */
await page.evaluate(()=>{__game.equipTestWeapon('boomerang');__game.player.x=430;__game.player.y=__game.RH/2;__game.shoot()});
await page.waitForTimeout(450);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/254-thrown-away-phone.png'});
await page.waitForTimeout(2600);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/255-thrown-caught-phone.png'});
console.log('errs',errs);await browser.close();if(errs.length)process.exit(1);
