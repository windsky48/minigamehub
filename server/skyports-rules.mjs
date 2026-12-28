import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

// Run the same rules the browser uses, with all drawing and audio disabled.
const html = readFileSync(new URL('../public/games/skyports/index.html', import.meta.url), 'utf8');
const browserRules = html.match(/<script>\s*(const \$=id=>[\s\S]*?)<\/script>/)[1];
const seatRules = readFileSync(new URL('../public/games/skyports/rules.js', import.meta.url), 'utf8');
const engine = new Script(browserRules + '\n' + seatRules + '\n' + `
const room = true;
const flash = () => {};
function replay() {
  const {state, config, actions: commands, seat} = JSON.parse(input);
  if (config) {
    mode=2;
    choice=config.tribe;
    difficulty=config.difficulty;
    Object.assign(custom,{turns:0,enemies:1,crystals:config.crystals,fog:config.fog});
    Object.assign(mapSettings,{size:config.size,seed:config.seed});
    start();
    game.mode=1;
    game.money[1]=game.crystals;
    return game;
  }

  game=state;
  setup();
  for (const command of commands) {
    if (game.over || !Array.isArray(command)) throw Error('操作无效');
    const [kind, first, second] = command;
    const tile = Number.isInteger(first) ? game.tiles[first] : undefined;
    if (kind==='move') {
      const target = Number.isInteger(second) ? game.tiles[second] : undefined;
      if (!target || tile?.ship?.side!==0 || !options(tile).has(target)) throw Error('无法移动');
      game.message=act(tile,target);
    } else if (kind==='buy') {
      if (!tile?.known || !Number.isInteger(second)) throw Error('地块无效');
      actions(tile);
      const offer=offers[second];
      if (!offer || game.money[0]<offer.cost) throw Error('无法购买');
      pay(offer,tile);
      game.message='已完成：'+offer.label;
    } else if (kind==='study') {
      if (typeof first!=='string' || !Object.hasOwn(tech,first) || has(first) ||
          !has(tech[first][0]) || game.money[0]<price(first)) throw Error('无法研究');
      researchTopic(first);
    } else if (kind==='treaty') {
      if (first!==1 || !alive(1) || allied(0,1) ||
          (game.proposal!==undefined && game.proposal!=='received')) throw Error('无法缔结同盟');
      applyTreaty(1);
    } else throw Error('未知操作');
    updateBoard();
  }
  game.peace=game.attacked?0:game.peace+1;
  game.attacked=false;
  thaw();
  swapSeat(1);
  if(game.proposal==='received')delete game.proposal;
  else if(game.proposal==='sent')game.proposal='received';
  if(seat===1)nextRound();
  game.message='轮到你了。'+(game.proposal?'收到同盟提议，请打开外交。':'');
  return game;
}
JSON.stringify(replay())
`);

export function resolveSkyportsTurn(input) {
  const element = {getContext: () => ({})};
  const context = createContext({
    input: JSON.stringify(input),
    window: {skyportsHeadless:true},
    document: {getElementById: () => element, querySelector: () => element},
    Image: class {},
  });
  return JSON.parse(engine.runInContext(context,{timeout:2000}));
}
