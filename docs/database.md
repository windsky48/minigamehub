# Supabase PostgreSQL 接入教程

需要关联查询、唯一约束或多表事务的新功能，使用项目统一的 PostgreSQL 入口。浏览器通过站内 API 请求数据；数据库连接在 EdgeOne Makers 的 Node 云函数中建立。现有玩家云存档使用 EdgeOne Blob，见[存档接入教程](cloud-saves.md)。

## 1. 取得连接地址

进入 Supabase 项目，点击 **Connect**，选择 **Transaction pooler**，复制 PostgreSQL URI（端口通常为 6543）。保留面板给出的地区主机、数据库名和含项目标识的用户名。把密码占位符替换为该数据库角色的密码；密码中的特殊字符需要 URL 编码一次。生产业务可使用仅具备所需表权限的角色。连接地址格式见[变量模板](../.env.example)。

## 2. 配置环境变量

| 名称 | 填写内容 |
| --- | --- |
| `SUPABASE_DB_URL` | 必填。填写完整连接 URI，去掉问号及其后的参数。连接模块会启用 TLS 并验证服务器证书。 |
| `SUPABASE_DB_CA` | 可选。若运行环境无法验证证书链，从 Supabase 项目获取对应根证书，面板限制空格和换行时，填写证书首尾标记之间的 Base64 正文并拼成一行；也可填写完整 PEM。支持换行或字面量 `\n`。 |

部署面板单项限 1000 字符时，将证书正文分两段填写。每个代码块只复制内容一行。

`SUPABASE_DB_CA`

```text
MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQELBQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1owazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2UgUm9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXWQyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1QDmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUicvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkX
```

`SUPABASE_DB_CA_2`

```text
XRP3LqQL2ijJ6F4yMfh+Gyb4O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32UcltNaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjXuXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUtaUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VUtVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2bVW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/QxCea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5Po/bKiIz+Fq8=
```

**线上**：在 EdgeOne Makers 对应项目的环境变量设置中添加变量，选择需要使用的部署环境，保存后重新部署。预览环境可填写独立测试数据库地址。两个变量都属于服务端配置，不要加 `NEXT_PUBLIC_` 前缀。

**本地**：将变量填入仓库根目录的 `.env.local`。若已有文件，只追加缺少的变量。`.env.example` 提供可提交的占位符；真实密码仅放在本机配置和部署平台的环境变量中。

## 3. 执行一次只读验证

在项目根目录安装依赖后运行以下命令（Node 版本遵循项目的 package.json）。成功时打印 `数据库连接成功`，不会创建或修改表。

```powershell
node --env-file=.env.local --input-type=module -e "import {withDatabase} from './server/database.mjs'; const r=await withDatabase(process.env,db=>db.query('select 1 as ok')); if(r.rows[0].ok!==1)process.exit(1); console.log('数据库连接成功')"
```

如果连接超时，核对 pooler 主机、端口和数据库网络访问限制。若认证失败，核对用户名中的项目标识、角色密码及编码。若证书验证失败，检查根证书配置。静态站点构建成功只能说明前端可构建；上线后还应通过实际使用数据库的云函数验证部署环境。

## 4. 在云函数中查询

下面是位于 `cloud-functions/api/` 下的只读示例。请求经项目现有登录模块验证，查询参数使用绑定值。实际查询玩家数据时，应使用服务端会话中的玩家编号限定行范围。

```js
import { withDatabase } from '../../server/database.mjs';
import { read, json } from '../../server/account.mjs';

export async function onRequest(context) {
  const player = await read(context, 'player');
  if (!player) return json(null, 401);
  const { rows } = await withDatabase(context.env, db =>
    db.query('select $1::text as player_id', [player.sub])
  );
  return json(rows[0]);
}
```

一次回调使用同一连接，结束后自动释放。多表写入在同一回调内执行 `BEGIN`、业务 SQL、`COMMIT`，异常时执行 `ROLLBACK` 并抛出错误。使用事务池时避免依赖跨事务的会话状态。新增表时把对应的建表或升级 SQL 随功能提交，先在测试库执行，再对生产库应用。

## 浮空航纪访问码存档与双人房间

在目标 PostgreSQL 数据库执行 [schema.sql](../game-projects/skyports/schema.sql)。云函数直接通过 `SUPABASE_DB_URL` 连接，运行角色需要这张表的 SELECT、INSERT 和 UPDATE 权限，以及相应的行级访问权限。浏览器通过站内 `/api/skyports` 访问服务。

如果旧服务有 `saves.sqlite`，先停止旧服务写入，在启动新服务前运行以下命令（Node 22.13 或更高版本）。导入会保留访问码、房间邀请码、回合和版本号。相同记录可以重复导入，同编号内容冲突会回滚整批操作。

```powershell
node --env-file=.env.local game-projects/skyports/import-sqlite.mjs "旧数据库路径/saves.sqlite"
```

本地独立运行游戏可使用 `node --env-file=.env.local game-projects/skyports/server.cjs`。


## 安全升级

部署新版前，在同一个 Supabase 数据库重新运行浮空航纪的 schema.sql，再执行 [play-time.sql](../server/play-time.sql)。运行角色还需要 hub_play_time 表的 SELECT、INSERT、UPDATE 和 DELETE 权限，以及相应的行级访问权限。

站内创建云存档或联机房间需要登录。每个账号一小时可创建 10 条记录，总计可创建 100 条。独立服务只允许在运行服务的电脑上通过 localhost 或回环地址创建，局域网玩家可使用邀请码加入。旧访问码仍可读取，已有房间的后续回合由服务端按操作结算。新房间依据地图种子和开局设置重新生成棋盘。新版部署后请刷新游戏页面。

登录玩家的时长由服务端按心跳计算，同一账号一次计一个游戏会话。历史分钟记录仍会计入个人统计。

## 暗域迷宫多人房间

部署前在目标 Supabase 数据库执行 [ward-rooms.sql](../server/ward-rooms.sql)。浏览器经站内游戏桥调用 `/api/ward-rooms`，云函数使用既有游戏站登录会话和 `SUPABASE_DB_URL`。运行角色需要两张表的 SELECT、INSERT 和 UPDATE 权限，以及相应的行级访问权限。

房间码和账号 ID 共同标识玩家进度。房间保存共享钥匙、房门、关卡、守望者位置和最近 50 条文字消息。可重复执行建表脚本，以升级现有双人房间。

在云函数环境设置 `AGORA_APP_ID`、`AGORA_APP_CERTIFICATE`、`SHENGWANG_APP_ID` 和 `SHENGWANG_APP_CERTIFICATE`。两家 RTC 项目分别启用令牌鉴权，Agora 项目使用全球区域。浏览器向房间服务获取 15 分钟 RTC 令牌，应用证书留在云函数环境。

部署后使用中国大陆和其他地区的账号验收全员准备、地区多数和持平选线、双向故障切换、静音、守望者对发声的反应及断线重连。房间上限使用六个账号入房并尝试第七个账号验证。
