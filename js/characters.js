/* 霧燈地牢模組：三角色職業定義（數值/技能/初始武器，照元氣騎士骨架，名稱原創） */
/* ===== 三角色（小屋站台選角，技能綁角色） ===== */
const CHARACTERS={
  knight:{name:'提燈騎士',hp:7,shield:5,energy:100,speedMul:1,crit:0,skill:'dual',weapon:'pistol',spr:'player',desc:'生命7・雙持連射・星火手銃'},
  ranger:{name:'霧原遊俠',hp:5,shield:4,energy:110,speedMul:1.12,crit:.10,skill:'roll',weapon:'crossbow',spr:'ranger',desc:'速度+12%暴擊+10%・翻滾暴擊・連星弩'},
  mage:{name:'星紋法師',hp:4,shield:5,energy:160,speedMul:1,crit:0,skill:'chain',weapon:'staff',spr:'mage',desc:'能量160・連鎖閃電・霜紋法杖'},
};
function normalizeChar(k){return CHARACTERS[k]?k:'knight'}
