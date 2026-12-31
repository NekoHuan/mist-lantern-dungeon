/* 掉落/稀有度分布模擬：照元氣騎士骨架（小怪25%金幣+藍晶、精英必掉、Boss箱藍以上） */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.click('#btnEnter');await page.waitForTimeout(400);
const r=await page.evaluate(()=>{
  const G=__game;
  const dist=t=>{const d=[0,0,0,0,0,0];for(let i=0;i<40000;i++)d[G.WEAPONS[G.rollWeapon(G.WEAPON_POOL,t)].rarity]++;return d.map(v=>+(v/400).toFixed(1))};
  const tables={};for(const t of Object.keys(G.RARITY_TABLES))tables[t]=dist(t);
  G.start('normal');
  const killSim=(elite,n)=>{
    let bundle=0,hearts=0,crystals=0,coinVal=0;
    for(let i=0;i<n;i++){
      G.drops.length=0;G.enemies.length=0;
      const e=G.spawnFoe('chaser',600,300,elite);e.harmless=0;
      G.killFoe(e);
      const kinds=G.drops.map(d=>d.kind);
      if(kinds.includes('coin')&&kinds.includes('crystal'))bundle++;
      if(kinds.includes('heart'))hearts++;
      crystals+=kinds.filter(k=>k==='crystal').length;
      coinVal+=G.drops.filter(d=>d.kind==='coin').reduce((a,d)=>a+(d.val||1),0);
    }
    return{bundlePct:+(bundle/n*100).toFixed(1),heartPct:+(hearts/n*100).toFixed(1),
      crystalsPerKill:+(crystals/n).toFixed(2),coinsPerKill:+(coinVal/n).toFixed(2)};
  };
  return{tables,foe:killSim(false,2000),elite:killSim(true,500),rates:G.DROP_RATES};
});
await browser.close();
const near=(a,b,tol)=>Math.abs(a-b)<=tol;
const ok=near(r.foe.bundlePct,25,4)&&near(r.foe.heartPct,2,1.6)
  &&r.elite.bundlePct===100&&near(r.elite.heartPct,12,5)
  &&r.tables.boss[0]===0&&r.tables.boss[1]===0&&r.tables.boss[5]>5
  &&r.tables.chest[5]<1.5&&r.tables.shop[4]+r.tables.shop[5]>r.tables.chest[4]+r.tables.chest[5]
  &&errs.length===0;
console.log(JSON.stringify({...r,errs,ok},null,1));
process.exit(ok?0:1);
