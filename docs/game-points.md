# 给游戏接入网站积分兑换

积分兑换只向登录账号开放。游戏页读取商品清单并显示按钮，站点积分 API 校验账号、余额和订单，扣分成功后由游戏发放奖励。

## 注册商品和发放奖励

1. 在 [商品清单](../shared/exchange.mjs) 加入游戏 slug 和 `points`（单笔积分）、`amount`（发放数量）、`currency`（按钮显示的单位）。《星石消消乐》使用 `star-match`，5 积分兑换 5 步；游戏页按 slug 自动展示。
2. 在游戏主脚本之前加载 `<script src="/sdk/benefits.js" data-game="star-match"></script>`。在游戏初始化后注册相同的商品标识和发放数量，参考 [星石消消乐的实现](../public/games/star-match/game.js)。
3. `registerBenefit(id, amount, available, apply, delivered?)` 的 `available()` 返回 `true` 表示当前可发放，也可返回一条原因。棋盘动画进行中、已经通关、联机房间等不适用状态应在这里拦截。此检查会在扣分前和发放时各执行一次。
4. `apply(amount, orderId)` 同步更新状态与界面；需要持久化的奖励，将余额和订单 ID 一起写入游戏存档，用 `delivered(orderId)` 判断是否已发放。同页面重复消息由 SDK 去重，持久档中的订单 ID 让重载后的重试也能识别旧订单。异步云档应另行验证同步失败后的重试和恢复，因为当前 SDK 在同步回调返回后即确认发放。

扣分和订单记录由积分 API 一起处理，游戏代码沿用站点兑换流程。[兑换按钮](../src/components/Exchange.tsx) · [积分 API](../cloud-functions/api/points.js) · [游戏 SDK](../public/sdk/benefits.js)

## 复活兑换

现有复活商品用 `游戏slug/revive` 标识，10 积分兑换 1 次。将游戏加入商品清单里的复活列表，在加载兑换 SDK 的标签上添加 `data-revive`。需要限制可购买场景时设置 `window.canBuyRevive`，例如只允许正在进行的单人对局。

在确认玩家受到致命伤后、进入结算前调用 `window.useBonusLife?.()`。返回真时消耗一次并执行游戏自身的复活逻辑。次数保存在当前页面内存，刷新或离开后失效。联机游戏应同时核对购买条件和复活触发条件。[贪吃蛇示例](../public/games/snake/game.js) · [浮空航纪示例](../public/games/skyports/sync.js)

## 验收

- 游客看不到兑换按钮。登录后积分不足时，奖励和余额都不变。
- 兑换成功后核对扣分、到账数量和游戏界面。模拟响应超时，用同一订单重试，核对只扣一次、只发一次；永久奖励还要刷新后再试。
- 暂停、动效进行中、通关、离开联机房间等状态下，检查购买入口与发放条件是否符合玩法。复活应只在致命失败时消耗一次。
- 区分本局奖励与永久奖励。后者检查存档恢复，前者检查重开或刷新后的行为与按钮提示一致。
