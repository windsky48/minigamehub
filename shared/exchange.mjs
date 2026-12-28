export const offers = {
  'pixel-nightwatch': {points:10, amount:100, currency:'永久金币'},
  'star-dodge': {points:10, amount:40, currency:'本局星币'},
  'dawn-route': {points:10, amount:30, currency:'零件'},
  'skyports': {points:10, amount:20, currency:'单人晶矿'},
  'slot-machine': {points:10, amount:20, currency:'虚拟金币'},
  'color-pairs': {points:5, amount:30, currency:'秒续时'},
  'star-match': {points:5, amount:5, currency:'步续关'},
  'optical-illusion': {points:5, amount:15, currency:'秒答题时间'},
  'cat-closet': {points:5, amount:1, currency:'套金边相框'}
};

for (const game of ['skyports','snake','midnight-verdict','star-dodge','pixel-nightwatch','dawn-route']) {
  offers[game+'/revive']={points:10, amount:1, currency:'次本页自动复活'};
}
