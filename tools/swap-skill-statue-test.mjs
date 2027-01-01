/* 切換武器瞬間按技能＋雕像觸發檢查（2027-01-01 使用者回報）
   換武器不擋技能；技能按壓緩衝 0.3 秒（冷卻歸零/翻滾中/閃電無目標不吃掉這一按）；
   雕像在技能施放成功入口觸發；雕像 HUD 標籤即時刷新。
   用法：node tools/swap-skill-statue-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.tap('#btnEnter');await page.waitForTimeout(400);
const r=await page.evaluate(async()=>{
  const g=__game,out={};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  function setup(skill,statue){
    g.start('normal');
    g.player.weapons=['pistol','shotgun'];g.player.wi=0;g.player.weapon='pistol';
    g.player.skill=skill;g.player.skillCd=0;g.player.dashT=0;g.player.dualT=0;
    g.player.statue=statue;g.player.statueCd=0;g.player.hp=g.player.maxHp-1;
    g.enemies.length=0;g.spawnFoe('chaser',g.player.x+260,g.player.y,false);
    g.bullets.length=0;
  }
  /* 1) 同一瞬間換武器＋按技能：六種技能雕像都要觸發 */
  out.sameTick={};
  for(const sk of ['dual','chain','roll','shadow','poison','turret']){
    setup(sk,'sorcerer');
    const sw=g.swapWeapon();const cast=g.trySkill();
    out.sameTick[sk]={sw,cast,weapon:g.player.weapon,statueCd:g.player.statueCd,bullets:g.bullets.length};
  }
  /* 2) 按鈕實按：換武器手指還按著，另一指按技能 */
  setup('dual','sorcerer');
  const pd=(id,pid)=>document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown',{pointerId:pid,bubbles:true,cancelable:true,pointerType:'touch'}));
  const pu=(id,pid)=>document.getElementById(id).dispatchEvent(new PointerEvent('pointerup',{pointerId:pid,bubbles:true,cancelable:true,pointerType:'touch'}));
  pd('btnSwap',11);pd('btnSkill',12);
  out.btnHeld={weapon:g.player.weapon,statueCd:g.player.statueCd,dualT:g.player.dualT};
  pu('btnSwap',11);pu('btnSkill',12);
  /* 3) 緩衝：切換後技能冷卻剩 0.15 秒就按，能放時自動施放＋雕像 */
  setup('dual','sorcerer');g.swapWeapon();g.player.skillCd=.15;
  out.bufferPress=g.trySkill();
  await sleep(450);
  out.bufferCd={dualT:+g.player.dualT.toFixed(2),statueCd:g.player.statueCd};
  /* 4) 緩衝：翻滾中按技能 */
  setup('dual','paladin');g.swapWeapon();g.player.dashT=.18;
  g.trySkill();await sleep(450);
  out.bufferDash={dualT:+g.player.dualT.toFixed(2),shieldT:g.player.statueShieldT};
  /* 5) 閃電無目標：不進冷卻不吃雕像；敵人走進範圍自動施放＋雕像 */
  setup('chain','sorcerer');g.enemies.length=0;g.swapWeapon();
  out.chainNoTarget=g.trySkill();
  out.chainBefore={skillCd:g.player.skillCd,statueCd:g.player.statueCd};
  await sleep(100);
  g.spawnFoe('chaser',g.player.x+240,g.player.y,false);
  await sleep(400);
  out.chainAfter={skillCd:+g.player.skillCd.toFixed(2),statueCd:g.player.statueCd};
  /* 6) 緩衝過期不亂放：冷卻還剩 2 秒時按，0.5 秒後不該自己施放 */
  setup('dual','sorcerer');g.player.skillCd=2;g.trySkill();
  await sleep(550);
  out.bufferExpire={dualT:g.player.dualT,statueCd:g.player.statueCd,skillCd:+g.player.skillCd.toFixed(2)};
  /* 7) 雕像標籤即時刷新：冷卻歸零立刻顯示技能觸發 */
  setup('dual','sorcerer');g.player.statueCd=.05;
  await sleep(300);
  out.statueTag=document.getElementById('statueTag').textContent;
  return out;
});
const ok=errs.length===0
  &&Object.values(r.sameTick).every(v=>v.sw&&v.cast&&v.weapon==='shotgun'&&v.statueCd===8&&v.bullets>=8)
  &&r.btnHeld.weapon==='shotgun'&&r.btnHeld.statueCd===8&&r.btnHeld.dualT>0
  &&r.bufferPress===false&&r.bufferCd.dualT>0&&r.bufferCd.statueCd>7
  &&r.bufferDash.dualT>0&&r.bufferDash.shieldT>0
  &&r.chainNoTarget===false&&r.chainBefore.skillCd===0&&r.chainBefore.statueCd===0
  &&r.chainAfter.skillCd>0&&r.chainAfter.statueCd>7
  &&r.bufferExpire.dualT===0&&r.bufferExpire.statueCd===0&&r.bufferExpire.skillCd>0
  &&r.statueTag.includes('技能觸發');
console.log(JSON.stringify({r,errs,ok},null,1));
await browser.close();
process.exit(ok?0:1);
