/* 自動瞄準照元氣騎士：遠程有效射程決定鎖定，射程外不鎖、子彈不超射程 */
import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);await page.click('#btnEnter');await page.waitForTimeout(300);
await page.evaluate(()=>__game.startEndless());await page.waitForTimeout(500);
const r=await page.evaluate(()=>{
  const G=__game,P=G.player,out={};
  const setup=(id,x,y)=>{G.enemies.length=0;G.bullets.length=0;P.x=x;P.y=y;P.energy=999;P.maxEnergy=999;
    P.weapons=[id,null];P.wi=0;P.weapon=id;P.fireCd=0;P.dualT=0;P.moveDx=1;P.moveDy=0;P.aim=0;P.target=null};
  const foe=(x,y)=>{const e=G.spawnFoe('chaser',x,y);e.hp=9999;e.maxHp=9999;e.speed=0;return e};
  /* 守護神殿交會中央(1600,1120)：北門約869、東門約1334 */
  setup('pistol',1600,1120);foe(1420,270);G.updateAim();out.pistolNorth=!!P.target; /* 射程820<869不鎖 */
  setup('staff',1600,1120);foe(1420,270);G.updateAim();out.staffNorth=!!P.target; /* 射程980>869鎖 */
  setup('sniper',1600,1120);foe(2920,930);G.updateAim();out.sniperEast=!!P.target; /* 射程1150<1334不鎖 */
  setup('pistol',1600,1120);foe(1600+819,1120);G.updateAim();out.inside=!!P.target;
  setup('pistol',1600,1120);foe(1600+821,1120);G.updateAim();out.outside=!!P.target;
  setup('pistol',1600,1120);G.shoot();const b=G.bullets[0];
  out.bulletLife=b&&b.life,out.rangeLife=b&&b.rangeLife;
  out.ranges=Object.values(G.WEAPONS).filter(w=>!w.melee).map(w=>[w.id,w.range]);
  return out;
});
console.log(JSON.stringify(r,null,1));
if(r.pistolNorth||!r.staffNorth||r.sniperEast||!r.inside||r.outside)errs.push('aim range lock');
if(Math.abs(r.bulletLife-r.rangeLife)>1e-9)errs.push('bullet exceeds range');
await browser.close();
if(errs.length){console.log('FAILED',errs);process.exit(1)}
console.log('aim-range-test OK');
