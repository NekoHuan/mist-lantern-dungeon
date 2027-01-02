/* 紀錄地窖固定面板檢查：三頁籤面板/標題/頁籤/統計列/按鈕同位置同尺寸
   用法：node tools/records-panel-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[];
async function run(viewport,label,shots){
  const page=await browser.newPage({viewport,hasTouch:label==='phone',isMobile:label==='phone'});
  page.on('pageerror',e=>errs.push(label+':'+String(e)));
  await page.goto(new URL('../index.html',import.meta.url).href);
  await page.waitForTimeout(600);
  await page.evaluate(()=>{
    localStorage.setItem('mistLanternRecordsV1',JSON.stringify({kills:707,clears:1,charClears:{knight:1},weaponsSeen:{shotgun:true,staff:true,stargun:true}}));
  });
  await page.reload();await page.waitForTimeout(600);
  await page.click('#btnEnter');await page.waitForTimeout(400);
  await page.evaluate(()=>{const s=__game.lobbySpots().find(s=>s.kind==='lobbyRecords');
    __game.player.x=s.x;__game.player.y=s.y+60;__game.snapCam();});
  await page.waitForTimeout(400);
  await page.evaluate(()=>__game.doPickup());
  await page.waitForTimeout(500);
  const out={};
  for(const tab of ['ach','chars','weapons','stats']){
    await page.click(`#recTabs .recTab[data-tab="${tab}"]`);
    await page.waitForTimeout(300);
    out[tab]=await page.evaluate(()=>{
      const r=sel=>{const b=document.querySelector(sel).getBoundingClientRect();
        return [b.x,b.y,b.width,b.height].map(v=>Math.round(v*10)/10)};
      const cards=[...document.querySelectorAll('#recordsBody .recCard,#recordsBody .recChar,#recordsBody .recStat,#recordsBody .recWep')]
        .map(c=>{const b=c.getBoundingClientRect();return [Math.round(b.width),Math.round(b.height)]});
      const grid=document.querySelector('#recordsBody .recWepGroups,#recordsBody .recGrid,#recordsBody .recChars,#recordsBody .recStats');
      const gr=grid.getBoundingClientRect();
      const cardEls=[...document.querySelectorAll('#recordsBody .recCard,#recordsBody .recChar,#recordsBody .recStat,#recordsBody .recWep')];
      const visible=cardEls.filter(c=>{const b=c.getBoundingClientRect();
        return b.top>=gr.top-1&&b.bottom<=gr.bottom+1}).length;
      const firstRowY=cardEls.length?Math.min(...cardEls.map(c=>c.getBoundingClientRect().top)):0;
      const inFirstRow=cardEls.filter(c=>Math.abs(c.getBoundingClientRect().top-firstRowY)<2).length;
      const clipped=[...document.querySelectorAll('#recordsBody .recCard,#recordsBody .recChar,#recordsBody .recStat,#recordsBody .recWep')]
        .flatMap(c=>[c,...c.querySelectorAll('b,span,.recNum,.recReward')])
        .filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)
        .map(e=>e.className+':'+e.textContent+' '+e.scrollWidth+'x'+e.scrollHeight+'/'+e.clientWidth+'x'+e.clientHeight);
      return {checks:document.querySelectorAll('.recCheck').length,frameTags:document.querySelectorAll('.frameTag').length,doneCards:document.querySelectorAll('.recCard.done').length,clipped,title:r('#scrRecords .screenTitle'),tabs:r('#recTabs'),panel:r('#recordsBody'),
        head:r('.recHead'),cards,visible,inFirstRow,
        on:document.getElementById('scrRecords').classList.contains('on')};
    });
    if(shots)await page.screenshot({path:`/home/hatch/workspace/mist-lantern-screenshots/${label==='phone'?'195':'198'}-records-${tab}-${label}.png`});
  }
  await page.close();
  return out;
}
const phone=await run({width:852,height:393},'phone',true);
const desk=await run({width:1280,height:720},'desk',true);
function same(a,b){return JSON.stringify(a)===JSON.stringify(b)}
const checks={};
for(const [name,res] of [['phone',phone],['desk',desk]]){
  for(const k of ['title','tabs','panel','head'])
    checks[name+'_'+k]=same(res.ach[k],res.chars[k])&&same(res.ach[k],res.weapons[k])&&same(res.ach[k],res.stats[k]);
  checks[name+'_on']=res.ach.on&&res.chars.on&&res.weapons.on&&res.stats.on;
  checks[name+'_cardH']=Object.values(res).every(t=>new Set(t.cards.map(c=>c[1])).size===1);
  checks[name+'_achVisible12']=res.ach.visible>=12;
  checks[name+'_chars6row']=res.chars.inFirstRow===6&&res.chars.visible===6;
  checks[name+'_stats6row']=res.stats.inFirstRow===6;
  checks[name+'_weapons39']=res.weapons.cards.length===39&&res.weapons.visible>=6; /* 分組標題佔高，首屏至少一整排 */
  checks[name+'_noRedundantMarks']=res.ach.checks===0&&res.ach.doneCards>0&&res.chars.frameTags===0; /* 金框表示達成，不再疊打勾/金框文字 */
  checks[name+'_noClippedText']=Object.values(res).every(t=>t.clipped.length===0);
}
console.log(JSON.stringify({checks,phone,desk,errs},null,1));
await browser.close();
if(errs.length||Object.values(checks).some(v=>!v))process.exit(1);
