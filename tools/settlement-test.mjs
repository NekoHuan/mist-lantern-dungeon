/* 結算畫面檢查：通關/死亡/連戰/無盡/每日，成就很多時明細捲動、按鈕不被擠出、
   文字不截斷不重疊、按鈕大小適中內容不縮太小（手機橫式＋桌機）
   用法：node tools/settlement-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[];
/* 種子紀錄：讓結算一次領到很多成就（明細最長情境） */
const seed={kills:12000,clears:25,hardClears:6,charClears:{knight:9,ranger:4,mage:4,assassin:3,alchemist:3,engineer:2},
  charHardClears:{knight:2,ranger:1,mage:1,assassin:1,alchemist:1,engineer:1},
  stats:{eliteKills:300,bossKills:80,critKills:900,hardKills:1500,hardBossKills:40,skillUses:600,statueTriggers:200,
    talentsPicked:120,coinsPicked:9000,coinsHeld:1500,shopBuys:80,shopSpent:6000,gachaRolls:60,chestsOpened:90,
    cratesBroken:400,heartsPicked:200,energyPicked:900,npcMet:40,statuesBought:80,dailyClears:9,rushClears:7,endlessBest:25},
  flags:{speed20:1,speed15:1,noHitClear:1,fullHpClear:1,statueClear:1,rushS:1,dailyHardClear:1,rushHardClear:1,hardSpeed23:1,hardNoHitClear:1},
  weaponsSeen:{},statuesSeen:{},typeKills:{gun:3000,scatter:2000,magic:2000,melee:2000}};
for(let i=0;i<39;i++)seed.weaponsSeen['w'+i]=true;
const modes=[
  {id:'win',start:g=>g.start(),win:true},
  {id:'death',start:g=>g.start(),win:false},
  {id:'rush',start:g=>g.startBossRush(),win:true},
  {id:'endless',start:g=>g.startEndless(),win:false},
  {id:'daily',start:g=>g.startDaily(),win:true},
];
async function run(viewport,label,shots){
  const out={};
  for(const m of modes){
    const page=await browser.newPage({viewport,hasTouch:label==='phone',isMobile:label==='phone'});
    page.on('pageerror',e=>errs.push(label+'/'+m.id+':'+String(e)));
    await page.goto(new URL('../index.html',import.meta.url).href);
    await page.waitForTimeout(500);
    await page.evaluate(s=>{localStorage.clear();
      localStorage.setItem('mistLanternRecordsV1',JSON.stringify(s));},seed);
    await page.reload();await page.waitForTimeout(500);
    await page.evaluate(([fn,win])=>{const g=window.__game;
      if(fn==='win'||fn==='death')g.start();
      else if(fn==='rush')g.startBossRush();
      else if(fn==='endless')g.startEndless();
      else g.startDaily();
      g.player.coins=1057;g.endGame(win);},[m.id,m.win]);
    await page.waitForTimeout(1300);
    out[m.id]=await page.evaluate(()=>{
      const R=sel=>{const b=document.querySelector(sel).getBoundingClientRect();
        return {x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom,right:b.right}};
      const panel=R('.endPanel'),scroll=document.querySelector('.endScroll');
      const sr=scroll.getBoundingClientRect();
      const rows=[...document.querySelectorAll('.endRow')];
      const clipped=[...document.querySelectorAll('#scrEnd .endRow,#scrEnd .endStat,#endTitle,#endText')]
        .filter(e=>e.scrollWidth>e.clientWidth+1)
        .map(e=>e.className+':'+e.textContent.slice(0,24)+' '+e.scrollWidth+'/'+e.clientWidth);
      const fonts=[...document.querySelectorAll('.endRow')].map(e=>parseFloat(getComputedStyle(e).fontSize));
      return {on:document.getElementById('scrEnd').classList.contains('on'),
        title:document.getElementById('endTitle').textContent,
        panel,btnAgain:R('#btnAgain'),btnHome:R('#btnEndHome'),
        scrollH:scroll.scrollHeight,clientH:scroll.clientHeight,scrollTop:scroll.scrollTop,
        scrollRect:{top:sr.top,bottom:sr.bottom},
        stats:document.querySelectorAll('.endStat').length,rows:rows.length,
        achRows:document.querySelectorAll('#endAch .endRow').length,
        clipped,minFont:fonts.length?Math.min(...fonts):0,
        vw:innerWidth,vh:innerHeight};
    });
    if(shots)await page.screenshot({path:`/home/hatch/workspace/mist-lantern-screenshots/219-settle-${m.id}-${label}.png`});
    /* 捲到底再截一張，確認明細捲得動、按鈕還在 */
    await page.evaluate(()=>{const s=document.querySelector('.endScroll');s.scrollTop=s.scrollHeight});
    await page.waitForTimeout(250);
    out[m.id].scrolled=await page.evaluate(()=>{const s=document.querySelector('.endScroll');
      const b=document.querySelector('#btnAgain').getBoundingClientRect();
      return {top:s.scrollTop,max:s.scrollHeight-s.clientHeight,btnBottom:b.bottom}});
    if(shots)await page.screenshot({path:`/home/hatch/workspace/mist-lantern-screenshots/220-settle-${m.id}-${label}-scrolled.png`});
    await page.close();
  }
  return out;
}
const phone=await run({width:852,height:393},'phone',true);
const desk=await run({width:1280,height:720},'desk',true);
const checks={};
for(const [name,res] of [['phone',phone],['desk',desk]]){
  for(const m of modes){
    const r=res[m.id],p=name+'_'+m.id;
    checks[p+'_on']=r.on;
    checks[p+'_panelInView']=r.panel.x>=-1&&r.panel.y>=-1&&r.panel.right<=r.vw+1&&r.panel.bottom<=r.vh+1;
    checks[p+'_btnInView']=r.btnAgain.bottom<=r.vh+1&&r.btnHome.bottom<=r.vh+1&&r.btnAgain.y>=0;
    checks[p+'_btnSize']=r.btnAgain.h>=40&&r.btnAgain.h<=64&&r.btnHome.h>=38&&r.btnHome.h<=64;
    checks[p+'_scrolls']=r.scrollH<=r.clientH+1||r.scrolled.top>0;
    checks[p+'_noClipped']=r.clipped.length===0;
    checks[p+'_fontReadable']=r.minFont>=12.5;
    checks[p+'_manyAch']=r.achRows>=8;
  }
}
console.log(JSON.stringify({checks,phone,desk,errs},null,1));
await browser.close();
if(errs.length||Object.values(checks).some(v=>!v))process.exit(1);
