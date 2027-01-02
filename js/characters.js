/* 霧燈地牢模組：六角色職業定義（數值/技能/初始武器/被動參數）
   平衡架構照元氣騎士對應職業（騎士/遊俠/法師/刺客/煉金術士/工程師）映射：
   生存總量（生命+護盾）與原作相同：騎士13、遊俠/法師/刺客10、藥劑師/機關師12；
   能量原作多數200、法師260，本作尺度約×0.55（110/法師145）；
   暴擊原作騎士/煉金/工程5、遊俠/刺客10、法師0，照此映射；
   貼身手刀傷害照原作騎士4、遊俠/刺客5、法師/工程3、藥劑師4。
   被動照原作定位：遊俠暴擊穿透、法師元素暴擊更痛、刺客近戰反彈範圍大、
   藥劑師毒傷提高＋免疫減速、騎士護盾溢傷不扣血、機關師免疫火焰爆炸＋炮台強化。
   名稱美術原創；改職業數值只改這裡，index newPlayer 只讀參數。 */
const CHARACTERS={
  knight:{name:'提燈騎士',unlockCost:0,meleeDmg:4,hp:7,shield:6,energy:110,speedMul:1,crit:.05,skill:'dual',weapon:'pistol',spr:'player',
    shieldDelay:2.5,shieldRate:1.8,armorBlock:true,passive:'護盾溢傷不扣血',desc:'生命7護盾6・雙持（兩手各拿一把）・被動：護盾溢傷不扣血'},
  ranger:{name:'霧原遊俠',unlockCost:120,meleeDmg:5,hp:6,shield:4,energy:110,speedMul:1.08,crit:.10,skill:'roll',weapon:'crossbow',spr:'ranger',
    critPierce:true,passive:'暴擊子彈穿透',desc:'速度+8%暴擊+10%・翻滾暴擊・被動：暴擊子彈穿透'},
  mage:{name:'星紋法師',unlockCost:180,meleeDmg:3,hp:4,shield:6,energy:145,speedMul:1,crit:0,skill:'chain',weapon:'staff',spr:'mage',
    magicCritDmg:2.6,passive:'法杖類暴擊更痛',desc:'能量145・連鎖閃電・被動：法杖類暴擊更痛'},
  assassin:{name:'霧影刺客',unlockCost:240,meleeDmg:5,hp:5,shield:5,energy:105,speedMul:1.12,crit:.10,skill:'shadow',weapon:'blade',spr:'assassin',
    meleeReflect:true,passive:'近戰反彈子彈',desc:'速度+12%暴擊+10%・暗影突進・被動：近戰反彈子彈'},
  alchemist:{name:'藥劑師',unlockCost:300,meleeDmg:4,hp:6,shield:6,energy:120,speedMul:1,crit:.05,skill:'poison',weapon:'orb',spr:'alchemist',
    poisonMul:1.5,slowImmune:true,passive:'毒傷+50%、免疫減速',desc:'生命6護盾6・毒霧瓶・被動：毒傷+50%、免疫減速'},
  engineer:{name:'機關師',unlockCost:360,meleeDmg:3,hp:6,shield:6,energy:110,speedMul:.97,crit:.05,skill:'turret',weapon:'smg',spr:'engineer',
    fireImmune:true,fireDmgMul:1.5,passive:'火焰傷害提高、免疫火焰/爆炸',desc:'護盾6・放置炮台・被動：免疫火焰爆炸'},
};
function normalizeChar(k){return CHARACTERS[k]?k:'knight'}
