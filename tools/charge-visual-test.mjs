/* 蓄力視覺分級：冰晶短弓/長夜狙擊槍輕點普通、滿蓄明顯不同（光暈拖尾命中爆發），傷害不變 */
import {chromium} from 'playwright-core';
import {readFileSync} from 'fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const fails=[];
for(const m of ['蓄力箭視覺分級','狙擊蓄力分級','滿蓄拖尾粒子','滿蓄命中爆發','單一箭身羽化拖尾'])
  if(!src.includes(m))fails.push('缺少 '+m);
if(src.includes('(ti-1)*(4+5*ck)'))fails.push('冰弓拖尾仍三條分叉');
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.click('#btnEnter');await page.waitForTimeout(400);
await page.evaluate(()=>__game.start('normal'));
await page.waitForTimeout(600);
const R=await page.evaluate(async()=>{
  const G=__game,P=G.player,out={},wait=ms=>new Promise(r=>setTimeout(r,ms));
  const setup=id=>{G.enemies.length=0;G.bullets.length=0;G.eBullets.length=0;G.setObs([]);
    P.x=320;P.y=360;P.hp=99;P.maxHp=99;P.energy=999;P.maxEnergy=999;P.invuln=99;
    P.weapons=[id,null];P.wi=0;P.weapon=id;P.fireCd=0;P.chargeMul=1;P.charging=false;P.chargeT=0;
    P.moveDx=1;P.moveDy=0;P.aim=0;P.target=null;G.setAtk(false)};
  for(const id of ['bow','sniper']){
    setup(id);G.shoot();await wait(30);
    const light=G.bullets[0];out[id+'Light']={ck:light&&light.chargeK,size:light&&light.sizeMul,dmg:light&&light.dmg};
    setup(id);P.charging=true;P.chargeT=G.WEAPONS[id].chargeTime;G.shoot();await wait(30);
    const full=G.bullets[0];out[id+'Full']={ck:full&&full.chargeK,size:full&&full.sizeMul,dmg:full&&full.dmg};
    const p0=G.parts.length;await wait(350);out[id+'TrailParts']=G.parts.length-p0;
  }
  /* 連續蓄力：滿蓄放開瞬間再按（冷卻中）必須立刻開始蓄；冷卻中放開緩衝射出 */
  for(const id of ['bow','sniper']){
    setup(id);P.charging=true;P.chargeT=G.WEAPONS[id].chargeTime;
    G.setAtk(false);G.tryShoot(0); /* 滿蓄放開射出，進入冷卻 */
    const cd=P.fireCd,b0=G.bullets.length;
    G.setAtk(true);G.tryShoot(.016); /* 瞬間再按 */
    const started=P.charging;
    for(let i=0;i<10;i++)G.tryShoot(.05); /* 按住累積 */
    out[id+'Recharge']={cd,started,chargeT:P.chargeT,bullets:b0};
    G.setAtk(false);G.tryShoot(0); /* 可能仍在冷卻或已可射 */
    for(let i=0;i<20;i++)G.tryShoot(.05);
    out[id+'Recharge'].totalBullets=G.bullets.length;
    G.setAtk(false);
  }
  return out;
});
console.log(JSON.stringify(R));
const ok=(n,c)=>{if(!c)fails.push(n)};
ok('弓輕點ck0',R.bowLight.ck===0);ok('弓滿蓄ck1',R.bowFull.ck>=.99);
ok('弓滿蓄放大',R.bowFull.size>R.bowLight.size*1.4);
ok('弓傷害不變',Math.abs(R.bowLight.dmg-2.1)<1e-9&&Math.abs(R.bowFull.dmg-9)<1e-9);
ok('狙擊輕點ck0',R.sniperLight.ck===0);ok('狙擊滿蓄ck1',R.sniperFull.ck>=.99);
ok('狙擊傷害不變',Math.abs(R.sniperLight.dmg-8.4)<1e-9&&Math.abs(R.sniperFull.dmg-24)<1e-9);
ok('滿蓄拖尾粒子',R.bowTrailParts>0||R.sniperTrailParts>0);
ok('弓瞬間再按開始蓄力',R.bowRecharge.started&&R.bowRecharge.chargeT>0);
ok('狙擊瞬間再按開始蓄力',R.sniperRecharge.started&&R.sniperRecharge.chargeT>0);
ok('弓連續蓄力第二發射出',R.bowRecharge.totalBullets>=2);
ok('狙擊連續蓄力第二發射出',R.sniperRecharge.totalBullets>=2);
if(errs.length)fails.push('pageerror '+errs.join(';'));
await browser.close();
if(fails.length){console.error('FAIL',fails);process.exit(1)}
console.log('charge-visual OK');
