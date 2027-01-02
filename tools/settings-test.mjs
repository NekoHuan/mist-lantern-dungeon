import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const errs=[];
for(const [name,vp] of [['phone',{width:852,height:393}],['desk',{width:1280,height:720}]]){
 const page=await browser.newPage({viewport:vp,hasTouch:true,isMobile:name==='phone'});
 page.on('pageerror',e=>errs.push(name+':'+e));
 await page.goto(new URL('../index.html',import.meta.url).href);
 await page.waitForTimeout(600);
 /* 照元氣騎士：齒輪主畫面左下（沒搖桿）；小屋改右上不跟左下搖桿打架；無常駐喇叭鈕 */
 const titleGear=await page.evaluate(()=>{const r=document.getElementById('btnSettings').getBoundingClientRect();
   return {left:r.left<90,bottom:innerHeight-r.bottom<90,noMute:!document.getElementById('btnMute')}});
 console.log(name,'titleGear',JSON.stringify(titleGear));
 if(!titleGear.left||!titleGear.bottom||!titleGear.noMute)errs.push(name+':title gear/mute');
 await page.click('#btnEnter');await page.waitForTimeout(500);
 const lobbyGear=await page.evaluate(()=>{const r=document.getElementById('btnSettings').getBoundingClientRect();
   return {top:r.top<90,right:innerWidth-r.right<120,pauseHidden:document.getElementById('btnPause').style.display==='none'}});
 console.log(name,'lobbyGear',JSON.stringify(lobbyGear));
 if(!lobbyGear.top||!lobbyGear.right||!lobbyGear.pauseHidden)errs.push(name+':lobby gear');
 await page.screenshot({path:`/home/hatch/workspace/mist-lantern-screenshots/232-lobby-gear-${name}.png`});
 await page.click('#btnSettings');await page.waitForTimeout(300);
 await page.screenshot({path:`/home/hatch/workspace/mist-lantern-screenshots/229-settings-${name}.png`});
 const r=await page.evaluate(()=>{
   const p=document.querySelector('.settingsPanel').getBoundingClientRect();
   return {panelIn:p.top>=0&&p.bottom<=innerHeight,rows:document.querySelectorAll('.setRow').length,
     secs:document.querySelectorAll('.setSec').length,settings:__game.settings}});
 console.log(name,JSON.stringify(r));
 if(name==='phone'){
   await page.click('#swMusic');await page.click('#segShake button[data-v="0"]');
   await page.evaluate(()=>{const r=document.getElementById('rngSfx');r.value=40;r.dispatchEvent(new Event('input',{bubbles:true}))});
   const after=await page.evaluate(()=>({s:__game.settings,saved:localStorage.getItem('mistSettings'),
     val:document.getElementById('valSfx').textContent}));
   console.log('after',JSON.stringify(after));
   await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/229-settings-phone-changed.png'});
 }
 if(name==='phone'){
   await page.click('#scrSettings .closeX');await page.waitForTimeout(300);
   await page.evaluate(()=>__game.start());await page.waitForTimeout(600);
   const inDungeon=await page.evaluate(()=>({gear:document.getElementById('btnSettings').style.display,
     pause:document.getElementById('btnPause').style.display}));
   await page.click('#btnPause');await page.waitForTimeout(300);
   await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/233-pause-settings-phone.png'});
   await page.click('#btnPauseSettings');await page.waitForTimeout(300);
   const fromPause=await page.evaluate(()=>({settings:document.getElementById('scrSettings').classList.contains('on'),
     pauseScr:document.getElementById('scrPause').classList.contains('on')}));
   await page.click('#scrSettings .closeX');await page.waitForTimeout(300);
   const backPause=await page.evaluate(()=>({settings:document.getElementById('scrSettings').classList.contains('on'),
     pauseScr:document.getElementById('scrPause').classList.contains('on'),state:__game.state}));
   console.log('dungeon',JSON.stringify({inDungeon,fromPause,backPause}));
   if(inDungeon.gear!=='none'||!fromPause.settings||fromPause.pauseScr||backPause.settings||!backPause.pauseScr||backPause.state!=='pause')
     errs.push('pause settings flow');
   await page.click('#btnResume');await page.waitForTimeout(300);
 }
 await page.close();
}
console.log('errs',errs);await browser.close();if(errs.length)process.exit(1);
