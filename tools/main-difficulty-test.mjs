/* 普通主線難度模擬：敵血/Boss血/護盾/受傷無敵/挑戰不變
   用法：node tools/main-difficulty-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(300);
const out=await page.evaluate(()=>{
  __game.start('normal');
  const rows=[];
  const bossTypes=['boss','boss2','boss3'],dps=[13,20,28],hitRate=.65;
  for(let act=1;act<=3;act++){
    __game.setAct(act);__game.enemies.length=0;
    const foe=__game.spawnFoe('chaser',400,300);
    const boss=__game.spawnFoe(bossTypes[act-1],700,300);
    rows.push({act,foeHp:foe.maxHp,bossHp:boss.maxHp,
      bossTtkPerfect:+(boss.maxHp/dps[act-1]).toFixed(1),
      bossTtkNovice:+(boss.maxHp/(dps[act-1]*hitRate)).toFixed(1)});
  }
  const p=__game.player;p.invuln=0;p.dashT=0;p.shield=p.maxShield;
  __game.hurtPlayer(1,p.x-50,p.y);
  const normal={shieldDelay:p.shieldDelay,shieldRate:p.shieldRate,invuln:p.invuln,tuning:__game.MAIN_NORMAL_TUNING};
  __game.start('hard');__game.setAct(3);__game.enemies.length=0;
  const hardBoss=__game.spawnFoe('boss3',700,300);
  return{rows,normal,hardBossHp:hardBoss.maxHp,hardElite:hardBoss.elite};
});
out.errs=errs;
out.ok=errs.length===0
  &&out.rows[0].bossHp===357&&out.rows[1].bossHp===605&&out.rows[2].bossHp===1069
  &&out.rows.every(r=>r.bossTtkNovice>=35&&r.bossTtkNovice<=65)
  &&out.rows[2].foeHp>out.rows[0].foeHp*1.6
  &&out.normal.shieldDelay===3&&out.normal.shieldRate===1&&out.normal.invuln===.7
  &&out.normal.tuning.actHeal===2
  &&out.hardBossHp===1134&&out.hardElite===true;
console.log(JSON.stringify(out,null,1));
await browser.close();process.exit(out.ok?0:1);
