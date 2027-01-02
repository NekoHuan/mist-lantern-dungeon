/* 雙持總時長上限回歸：無盡連續擊殺不可無限續，冷卻縮短也不可雙持中重放刷新。
   用法：node tools/dual-duration-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.evaluate(()=>{localStorage.clear();localStorage.setItem('mistChar','knight');__game.startEndless()});
await page.waitForTimeout(300);
const out=await page.evaluate(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const G=__game,p=G.player;
  const killMany=n=>{for(let i=0;i<n;i++){const e=G.spawnFoe('chaser',p.x+300,p.y);G.killFoe(e,{})}};
  p.skillUp=false;p.skillCd=0;p.dashT=0;
  const cast=G.trySkill();
  const start={dualT:p.dualT,dualAge:p.dualAge,dualCap:p.dualCap,skillCd:p.skillCd};
  killMany(30);
  const afterKills={dualT:+p.dualT.toFixed(3),dualAge:+p.dualAge.toFixed(3),total:+(p.dualAge+p.dualT).toFixed(3)};
  /* 已接近總上限時再連殺，剩餘時間不可被補回去 */
  p.dualAge=6.4;p.dualT=.1;killMany(30);
  const nearCap={dualT:+p.dualT.toFixed(3),total:+(p.dualAge+p.dualT).toFixed(3)};
  /* 冷卻被天賦縮到 0 也不可在雙持中重放刷新 */
  p.skillCd=0;const recast=G.trySkill();
  const recastState={recast,dualT:+p.dualT.toFixed(3),skillCd:p.skillCd};
  for(let i=0;i<60&&p.dualT>0;i++)await sleep(100);
  const ended={dualT:p.dualT,dualAge:+p.dualAge.toFixed(3)};
  /* 升級版總上限 8 秒，同樣不可靠連殺突破 */
  p.skillUp=true;p.skillCd=0;p.dashT=0;G.trySkill();killMany(30);
  const upgraded={dualT:+p.dualT.toFixed(3),dualAge:+p.dualAge.toFixed(3),dualCap:p.dualCap,
    total:+(p.dualAge+p.dualT).toFixed(3)};
  return{cast,start,afterKills,nearCap,recastState,ended,upgraded,
    desc:G.SKILLS.dual.desc,upDesc:G.SKILLS.dual.upDesc};
});
out.errs=errs;
out.ok=errs.length===0&&out.cast===true
  &&out.start.dualT===4.5&&out.start.dualCap===6.5&&out.start.skillCd===9
  &&out.afterKills.total<=6.501&&out.nearCap.dualT<=.101&&out.nearCap.total<=6.501
  &&out.recastState.recast===false&&out.recastState.dualT<=.101&&out.recastState.skillCd===0
  &&out.ended.dualT===0
  &&out.upgraded.dualCap===8&&out.upgraded.total<=8.001
  &&out.desc.includes('總時長上限 6.5 秒')&&out.upDesc.includes('總時長上限 8 秒')
  &&!out.desc.includes('上限剩餘')&&!out.upDesc.includes('上限剩餘');
console.log(JSON.stringify(out,null,1));
await browser.close();
process.exit(out.ok?0:1);
