import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const errs=[];
for(const [name,vp] of [['phone',{width:852,height:393}],['desk',{width:1280,height:720}]]){
 const page=await browser.newPage({viewport:vp,hasTouch:true,isMobile:name==='phone'});
 page.on('pageerror',e=>errs.push(name+':'+e));
 await page.goto(new URL('../index.html',import.meta.url).href);
 await page.waitForTimeout(600);await page.click('#btnEnter');await page.waitForTimeout(500);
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
 await page.close();
}
console.log('errs',errs);await browser.close();if(errs.length)process.exit(1);
