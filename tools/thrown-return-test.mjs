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
    const t0=performance.now();
    __game.shoot();await sleep(120);
    const airborne1=__game.bullets.filter(b=>b.wid===id&&b.t>0).length;
    const e1=__game.player.energy;
    __game.shoot();__game.shoot();await sleep(120); /* 冷卻已過但還沒飛回：不可丟第二把 */
    const airborne2=__game.bullets.filter(b=>b.wid===id&&b.t>0).length;
    out[id]={airborne1,airborne2,energySame:__game.player.energy===e1};
    await pageShot(id);
    /* 等飛回接住（最長 4 秒）後可再丟 */
    let waited=0;while(__game.bullets.some(b=>b.wid===id&&b.t>0)&&waited<4000){await sleep(20);waited+=20}
    out[id].returnedMs=waited;
    out[id].totalMs=Math.round(performance.now()-t0); /* 丟出到接住總時長 */
    const w=__game.WEAPONS[id];
    out[id].spec={rarity:w.rarity,dmg:w.dmg,cost:w.cost,speed:w.speed,range:w.range,retMul:w.retMul,critBonus:w.critBonus||0,bulletR:w.bulletR||6,cycle:+__game.thrownCycle(w).toFixed(2)};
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
  if(v.airborne1!==1||v.airborne2!==1||!v.energySame||v.rethrow!==1)errs.push(id+' '+JSON.stringify(v));
  if(v.totalMs>1400)errs.push(id+' 飛回太久 totalMs='+v.totalMs); /* 照元氣騎士回力鏢幾乎無後搖：週期須在1.4秒內（headless含誤差） */}
/* 稀有度差別：紫武須明顯強於藍武（傷害/射程/週期/特殊），不只差傷害 */
const F=r.frisbee.spec,B=r.blade.spec,M=r.boomerang.spec;
if(!(F.rarity===2&&B.rarity===3&&M.rarity===3))errs.push('rarity '+JSON.stringify({F,B,M}));
if(!(B.dmg>F.dmg&&M.dmg>B.dmg))errs.push('紫武傷害未高於藍武');
if(!(B.range>F.range&&M.range>B.range))errs.push('紫武射程未高於藍武');
if(!(B.cycle<F.cycle&&M.cycle<1.2))errs.push('飛回週期不合理 '+JSON.stringify({F,B,M}));
if(!(B.critBonus>0&&M.bulletR>B.bulletR&&B.retMul>M.retMul&&M.retMul>F.retMul))errs.push('特殊效果未分級');
if(!(2*B.dmg/B.cycle>2*F.dmg/F.cycle&&2*M.dmg/M.cycle>2*F.dmg/F.cycle))errs.push('紫武DPS未高於藍武');
/* 截圖：月牙回力刃丟出後手上空著、武器在空中 */
await page.evaluate(()=>{__game.equipTestWeapon('boomerang');__game.player.x=430;__game.player.y=__game.RH/2;__game.shoot()});
await page.waitForTimeout(450);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/254-thrown-away-phone.png'});
await page.waitForTimeout(1500);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/255-thrown-caught-phone.png'});
/* 飛行大小與手持一致：飛刃/回力刃同形狀同縮放1.3，飛盤圓盤直徑約74 */
{const fs=await import('node:fs');const src=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 if(!src.includes("drawWeaponShape('blade',0,0,timeNow*22,1.3)"))errs.push('回旋飛刃飛行縮放非手持1.3');
 if(!src.includes("drawWeaponShape('boomerang',0,0,timeNow*18,1.3)"))errs.push('月牙回力刃飛行縮放非手持1.3');
 if(!src.includes("ctx.arc(0,0,33,0,TAU)"))errs.push('飛盤刃飛行圓盤太小');}
console.log('errs',errs);await browser.close();if(errs.length)process.exit(1);
