import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const br=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const pg=await br.newPage({viewport:{width:1280,height:600}});
const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
await pg.goto(new URL('../index.html',import.meta.url).href);
await pg.waitForTimeout(500);await pg.click('#btnEnter');await pg.waitForTimeout(300);
console.log('has game',await pg.evaluate(()=>typeof window.__game),'errs',errs);await pg.evaluate(()=>{__game.start('normal')});await pg.waitForTimeout(300);
const setup=await pg.evaluate(()=>{const G=__game,p=G.player;
 p.dualT=99;p.weapon='pistol';p.energy=999;p.fireCd=0;G.enemies.length=0;
 return {W:G.W,H:G.H,WALL:G.WALL,weapon:p.weapon}});
console.log('world',setup);
async function shoot(label,x,y,ang,obs){
 const r=await pg.evaluate(([x,y,ang,obs])=>{const G=__game,p=G.player;
  if(obs!==null)G.setObs(obs);
  p.x=x;p.y=y;p.aim=ang;p.face=Math.cos(ang)>=0?1:-1;p.fireCd=0;p.energy=999;p.dualT=99;G.bullets.length=0;G.shoot();
  return G.bullets.map(b=>({x:Math.round(b.x),y:Math.round(b.y)}))},[x,y,ang,obs]);
 console.log(label,r.length,r);return r;
}
const {W,H,WALL}=setup;
await shoot('空房中央向右',W/2,H/2,0,[]);
await shoot('左上角斜射',WALL+24,WALL+24,Math.PI/4,null);
await shoot('右上角斜射',W-WALL-24,WALL+24,Math.PI*3/4,null);
await shoot('左下角斜射',WALL+24,H-WALL-24,-Math.PI/4,null);
await shoot('右下角斜射',W-WALL-24,H-WALL-24,-Math.PI*3/4,null);
await shoot('貼上牆沿牆向右',W/2,WALL+24,0,null);
await shoot('貼下牆沿牆向右',W/2,H-WALL-24,0,null);
// 有掩體房連射截圖：兩條彈道 + 可見掩體
await pg.evaluate(()=>{const G=__game,p=G.player;
 G.setObs([{x:G.W/2+240,y:G.H/2-32,w:64,h:64,type:'rock',hp:999,maxHp:999,flash:0},
           {x:G.W/2+240,y:G.H/2+110,w:64,h:64,type:'crate',hp:30,maxHp:30,flash:0}]);
 p.x=G.W/2-220;p.y=G.H/2;p.aim=0;p.face=1;p.fireCd=0;p.energy=999;p.dualT=99;G.bullets.length=0;G.enemies.length=0});
await pg.evaluate(()=>__game.setAtk(true));await pg.waitForTimeout(700);
await pg.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/163-dual-two-streams-obs.png'});
await pg.evaluate(()=>__game.setAtk(false));
console.log('errors',errs);
await br.close();
