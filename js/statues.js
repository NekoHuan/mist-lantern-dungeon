/* 霧燈地牢模組：雕像（照元氣騎士骨架，名稱原創）
   查證：雕像在特殊房（小地圖黃色驚嘆號）、花金幣拜（起價15、越深越貴）、
   一次只能有一個效果（拜新的取代舊的）、施放技能時觸發、各自冷卻。 */
const STATUES={
  thief:{name:'影手雕像',icon:'🖐️',color:'#c9a8ff',cd:3,desc:'技能觸發：把附近敵人拉向你並造成傷害'},
  elf:{name:'風語雕像',icon:'🍃',color:'#9fe870',cd:8,desc:'技能觸發：擊退周圍敵人並清除附近敵彈'},
  sorcerer:{name:'星火雕像',icon:'🔮',color:'#ff9a3c',cd:8,desc:'技能觸發：向八方射出追蹤火彈'},
  priest:{name:'回能雕像',icon:'✨',color:'#8fe3ff',cd:10,desc:'技能觸發：腳下法陣回復能量'},
  assassin:{name:'影刃雕像',icon:'🗡️',color:'#b48cff',cd:1,desc:'技能觸發：向前射出三把穿透飛刀'},
  knight:{name:'守燈雕像',icon:'🏮',color:'#ffd97a',cd:12,desc:'技能觸發：召喚提燈守衛一起戰鬥'},
  paladin:{name:'聖盾雕像',icon:'🛡️',color:'#fff3c4',cd:8.5,desc:'技能觸發：獲得力場，擋下一次傷害'},
  engineer:{name:'爆破雕像',icon:'🧨',color:'#ff7a2a',cd:10,desc:'技能觸發：在周圍放下四顆爆裂桶'},
  berserker:{name:'狂戰雕像',icon:'🔥',color:'#ff5a6e',cd:11,desc:'技能觸發：武器強化 5 秒'},
  werewolf:{name:'月狼雕像',icon:'🌙',color:'#a8ecff',cd:60,desc:'技能觸發：回復 1 顆心'},
};
const STATUE_IDS=Object.keys(STATUES);
function rollStatue(){return STATUE_IDS[Math.floor(Math.random()*STATUE_IDS.length)]}
function statuePrice(act,stage,discount){
  const depth=(act-1)*5+(stage-1); /* 起價15，越深越貴（照元氣騎士） */
  return Math.round((15+depth*3)*(1-(discount||0)));
}
