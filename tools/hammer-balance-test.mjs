/* 錘類稀有度平衡常駐檢查（2027-01-02 使用者實機：白木魚連發太快、DPS逼近橙錘）。
   照元氣騎士錘類：最快約中速2次/秒、暴擊暈眩不加倍；高稀有傷害/DPS/範圍/擊退/暴擊全面更高，
   且疊大關加成與傷害天賦後低稀有不可反超。 */
import {readFileSync} from 'fs';
import vm from 'vm';
const src=readFileSync(new URL('../js/weapons.js',import.meta.url),'utf8');
const ctx={console};vm.createContext(ctx);vm.runInContext(src+'\nthis.WEAPONS=WEAPONS;this.scaledDamage=scaledDamage;',ctx);
const W=ctx.WEAPONS,scaled=ctx.scaledDamage;
const fails=[],ok=(n,c,x)=>{if(!c)fails.push(n+(x?' '+JSON.stringify(x):''))};
const smash=Object.values(W).filter(w=>w.meleeType==='smash').sort((a,b)=>a.rarity-b.rarity);
ok('錘類只有木魚與星核重錘',smash.map(w=>w.id).join(',')==='woodfish,hammer',smash.map(w=>w.id));
const [wood,hammer]=smash,meteor=W.meteorhammer;
const dps=w=>w.dmg/w.rate;
const scaledDps=(w,act,bonus)=>scaled(w.dmg,w.id,act,bonus)/w.rate;
ok('白木魚攻速不超過原作錘類中速2次/秒',1/wood.rate<=2.01,1/wood.rate);
ok('橙錘DPS至少白木魚1.8倍',dps(hammer)>=dps(wood)*1.8,{wood:dps(wood),hammer:dps(hammer)});
ok('橙錘DPS高於紫流星錘',dps(hammer)>dps(meteor),{meteor:dps(meteor),hammer:dps(hammer)});
for(const act of [1,2,3])for(const bonus of [0,3,6])
  ok(`疊加後橙錘仍勝白木魚 act${act} bonus${bonus}`,
    scaledDps(hammer,act,bonus)>=scaledDps(wood,act,bonus)*1.35,
    {wood:scaledDps(wood,act,bonus),hammer:scaledDps(hammer,act,bonus)});
ok('橙錘單發/範圍/擊退/暴擊全面高於白木魚',
  hammer.dmg>wood.dmg&&hammer.meleeReach>wood.meleeReach&&hammer.meleeKnock>wood.meleeKnock&&hammer.critBonus>wood.critBonus,
  {wood,hammer});
ok('暴擊加成照原作分級木錘8/錘20',wood.critBonus===.08&&hammer.critBonus===.2,
  {wood:wood.critBonus,hammer:hammer.critBonus});
const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
ok('近戰暴擊加成有傳入傷害判定',index.includes('critBonus:w.critBonus||0')&&index.includes('critBonus:(opt&&opt.critBonus)||0'));
if(fails.length){console.error('❌ hammer-balance\n'+fails.join('\n'));process.exit(1)}
console.log('✅ hammer-balance 木魚DPS '+dps(wood).toFixed(1)+'／流星錘 '+dps(meteor).toFixed(1)+'／星核重錘 '+dps(hammer).toFixed(1));
