const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {runInNewContext} = require("node:vm");
const config = require("../public/games/star-dodge/game.json");

// Exercise the same shop handlers as the game with deterministic drops and no browser.
const canvas = new Proxy({}, {get: () => () => canvas});
let buttons;
const element = {
  style: {}, focus() {}, addEventListener() {}, getContext: () => canvas,
  querySelector() { return this; },
  querySelectorAll() {
    buttons = this.innerHTML.match(/<button/g).map(() => ({}));
    return buttons;
  }
};
const context = {
  document: {...element, getElementById: () => element, createElement: () => element},
  window: element, requestAnimationFrame() {}, config
};
const source = readFileSync(require.resolve("../public/games/star-dodge/game.js"), "utf8");
runInNewContext("Math.random=()=>0;" + source.replace("boot();", "start(config);")
  .replace("reset(true);", "globalThis.game={reset,complete,reward,step,showShop,survive,get state(){return s}};"), context);
const game = context.game;
game.reset();
let s = game.state;
game.reward("meteor",s);
game.reward("enemy",s);
game.complete();
game.complete();
assert.equal(s.coins,58); // 1 + 8 + 2 combo + 35 clear + 12 perfect
assert(buttons[0].disabled);
assert(buttons[3].disabled);

const checks = {
  damage: s => s.damage === 40,
  speed: s => s.ms === 280,
  life: s => s.max === 2 && s.hp === 2,
  spread: s => s.width === 1.1,
  shield: s => s.shield,
  supply: s => Math.abs(s.rate - .11) < 1e-9,
  repair: s => s.armor === 120,
  full: s => s.armor === 200,
  armor: s => s.armorMax === 250 && s.armor === 70,
  revive: s => s.revive
};
for (const [id,check] of Object.entries(checks)) {
  game.reset();
  s = game.state;
  s.armor = 70;
  s.coins = 1000;
  game.complete();
  const balance = s.coins;
  s.shop.stock = [id];
  game.showShop();
  buttons[0].onclick();
  assert(check(s),id);
  assert.equal(s.coins,balance-config.economy.prices[id]);
  assert(buttons[0].disabled);
}
s.hp = 0;
assert(game.survive());
assert(!s.revive);
s.armor = 0;
assert(!game.survive());
buttons[0].onclick();
s = game.state;
assert.equal(s.coins,0);
s.level = 5;
s.coins = 500;
s.ms = 60;
s.armor = 50;
game.complete();
const before = s.coins;
buttons[1].onclick();
buttons[1].onclick(); // cancel high fire rate
assert.equal(s.coins,before);
assert.equal(s.ms,60);
buttons[0].onclick();
assert.equal(s.coins,before-90);
buttons[5].onclick();
assert.equal(s.coins,before-120);
assert(buttons[5].disabled);
assert.equal(new Set(s.shop.stock).size,5);
buttons[6].onclick();
assert.equal(s.armor,50);
assert.equal(s.damage,40);
assert.equal(s.coins,before-120);
console.log("Star Dodge economy OK");

