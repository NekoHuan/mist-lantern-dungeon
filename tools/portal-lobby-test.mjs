import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
mkdirSync('/home/hatch/workspace/mist-lantern-screenshots',{recursive:true});
const b=await chromium.launch({executablePath:'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',args:['--no-sandbox']});
const page=await b.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(600);
// 小屋截圖：出生(大門+客廳)、左上懸賞榜、右上櫃台、左牆地窖、南側傳送門區
const shots=[['157-lobby-gate-living',950,402],['158-lobby-taskboard',430,300],
  ['159-lobby-desk',1500,320],['160-lobby-cellar',420,575],['161-lobby-portals',950,820]];
for(const [name,x,y] of shots){
  await page.evaluate(([x,y])=>{__game.player.x=x;__game.player.y=y;__game.snapCam()},[x,y]);
  await page.waitForTimeout(350);
  await page.screenshot({path:`/home/hatch/workspace/mist-lantern-screenshots/${name}.png`});
}
const spots=await page.evaluate(()=>__game.lobbySpots().map(s=>s.kind+':'+s.x+','+s.y));
// 傳送門：進主線，跳到傳送門房，站上傳送門不應被送走
await page.evaluate(()=>__game.start('normal'));await page.waitForTimeout(300);
await page.evaluate(()=>{__game.enterSeq(4)});await page.waitForTimeout(300);
const before=await page.evaluate(()=>({stage:__game.stage||null,room:__game.curRoom}));
await page.evaluate(()=>{const p=__game.player;p.x=__game.W/2;p.y=__game.H/2});
await page.waitForTimeout(1200);
const touchNoSend=await page.evaluate(()=>__game.curRoom);
// 放獎勵：未開寶箱在旁邊，點「！」(E鍵)第一次應警告不離開，第二次離開
await page.evaluate(()=>{__game.pickups.push({x:__game.W/2,y:__game.H/2+158,weapon:'staff',chest:true,bob:0,opened:false})});
await page.waitForTimeout(200);
const hint=await page.evaluate(()=>document.getElementById('interactHint').textContent);
await page.keyboard.press('e');await page.waitForTimeout(400);
const afterFirst=await page.evaluate(()=>({room:__game.curRoom,toast:document.getElementById('toast').textContent}));
await page.waitForTimeout(700);
await page.keyboard.press('e');await page.waitForTimeout(900);
await page.waitForTimeout(1200);
const afterSecond=await page.evaluate(()=>({room:__game.curRoom,stage:__game.stage,talent:document.querySelector('#scrTalent')?.className}));
console.log(JSON.stringify({spots,before,touchNoSend,hint,afterFirst,afterSecond,errs},null,1));
await b.close();
