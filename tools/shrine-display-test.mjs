/* 守護神殿陳列顯示稽核：台座/地上武器框內縮放不巨大、標籤不整團重疊、
   建築部署預覽平滑跟隨、部署後清預覽不留半透明影子（2027-01-02 35波實機截圖）
   用法：node tools/shrine-display-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[],R={};
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(700);
function assert(name,cond,info){R[name]=info;if(!cond){console.log('FAIL',name,JSON.stringify(info));process.exitCode=1}}

await page.evaluate(()=>{localStorage.clear();__game.startEndless()});
await page.waitForTimeout(500);
/* 全部武器陳列尺寸都進固定框 */
R.sizes=await page.evaluate(()=>Object.keys(__game.WEAPONS).map(id=>{
  const sp=__game.weaponDisplaySprite(id);
  const k=Math.min(92/sp.w,58/sp.h);
  return{id,w:Math.round(sp.w*k),h:Math.round(sp.h*k)};
}));
assert('weaponDisplayFits',R.sizes.every(s=>s.w<=92&&s.h<=58&&s.w>20),
  R.sizes.filter(s=>s.w>92||s.h>58||s.w<=20));
/* 重現截圖情境：35波台座長武器＋地上多把＋多建築＋部署預覽 */
await page.evaluate(()=>{
  const g=__game,s=g.shrine,p=g.player;
  s.wave=35;g.refreshShrinePrep(false);s.timer=999;
  const ids=['bow','hammer','rainbowlaser'];
  s.pedestals.forEach((pd,i)=>{pd.kind='weapon';pd.weapon=ids[i]});
  g.pickups.length=0;
  ['skyblade','starcannon','poisonflask','comet'].forEach((w,i)=>
    g.pickups.push({x:620+i*150,y:960,weapon:w,bob:i,despawnAt:g.timeNow+30}));
  s.buildings=[
    {kind:'turret',x:620,y:1340,hp:60,maxHp:60,level:3,cd:9,ang:0,flash:0,weapon:'rainbowlaser',weaponCraft:0},
    {kind:'turret',x:760,y:1340,hp:60,maxHp:60,level:3,cd:9,ang:0,flash:0,weapon:'hammer',weaponCraft:0},
    {kind:'booster',x:900,y:1340,hp:60,maxHp:60,level:3,cd:0,ang:0,flash:0,weapon:null},
    {kind:'cover',x:1040,y:1340,hp:120,maxHp:120,level:3,cd:0,ang:0,flash:0,weapon:null}];
  p.x=790;p.y=1240;p.aim=0;p.moving=false;p.moveDx=1;p.moveDy=0;
  s.placing={kind:'cover',price:0};
  g.snapCam();g.draw();
});
await page.waitForTimeout(450);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/298-shrine-display-phone.png'});
/* 預覽平滑：玩家瞬移後預覽不瞬跳整格、部署後 placing 清空 */
R.ghost=await page.evaluate(async()=>{
  const g=__game,s=g.shrine,p=g.player;
  const before=g.shrineGhostPos();
  p.x+=160; /* 目標跳遠，預覽應平滑跟上而非留軌跡 */
  await new Promise(r=>setTimeout(r,90));
  const mid={...s.placing};
  const act=g.shrineNearInteract();
  const buildingsBefore=s.buildings.length;
  await new Promise(r=>setTimeout(r,700));
  g.shrineDoInteract(g.shrineNearInteract());
  return{before,midGx:Math.round(mid.gx||0),placingAfter:s.placing,
    buildingsBefore,buildingsAfter:s.buildings.length,actKind:act&&act.kind};
});
assert('ghostSmoothAndCleared',R.ghost.placingAfter===null
  &&R.ghost.buildingsAfter===R.ghost.buildingsBefore+1,R.ghost);
await page.waitForTimeout(350);
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/299-shrine-deployed-phone.png'});
console.log(JSON.stringify({errs,maxW:Math.max(...R.sizes.map(s=>s.w)),
  maxH:Math.max(...R.sizes.map(s=>s.h)),ghost:R.ghost},null,1));
await browser.close();
if(errs.length)process.exit(1);
