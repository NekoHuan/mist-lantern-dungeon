/* 霧燈地牢模組：三角色職業定義（數值/技能/初始武器，照元氣騎士骨架，名稱原創） */
/* ===== 三角色（小屋站台選角，技能綁角色） ===== */
const CHARACTERS={
  knight:{name:'提燈騎士',hp:7,shield:5,energy:100,speedMul:1,crit:0,skill:'dual',weapon:'pistol',spr:'player',passive:'護盾回復快',desc:'生命7・雙持連射・被動：護盾回復快'},
  ranger:{name:'霧原遊俠',hp:5,shield:4,energy:110,speedMul:1.12,crit:.10,skill:'roll',weapon:'crossbow',spr:'ranger',passive:'暴擊傷害 2.5 倍',desc:'速度+12%暴擊+10%・翻滾暴擊・被動：暴傷2.5倍'},
  mage:{name:'星紋法師',hp:4,shield:5,energy:160,speedMul:1,crit:0,skill:'chain',weapon:'staff',spr:'mage',passive:'擊殺回能量',desc:'能量160・連鎖閃電・被動：擊殺回能量'},
  assassin:{name:'霧影刺客',hp:4,shield:3,energy:90,speedMul:1.18,crit:.15,skill:'shadow',weapon:'blade',spr:'assassin',passive:'技能擊殺刷新（上限4次）',desc:'速度+18%暴擊+15%・暗影突進・被動：技能擊殺刷新'},
  alchemist:{name:'藥劑師',hp:5,shield:4,energy:130,speedMul:1,crit:.05,skill:'poison',weapon:'orb',spr:'alchemist',passive:'藥水回復+1',desc:'能量130・毒霧瓶・被動：藥水回復+1'},
  engineer:{name:'機關師',hp:6,shield:6,energy:110,speedMul:.95,crit:0,skill:'turret',weapon:'smg',spr:'engineer',passive:'炮台強化',desc:'護盾6・放置炮台・被動：炮台強化'},
};
function normalizeChar(k){return CHARACTERS[k]?k:'knight'}
