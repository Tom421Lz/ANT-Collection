# ANT-Collection (Mini Program)

一个用于采集/上传蚂蚁图片并查看记录的微信小程序项目。

## 功能

- 登录（基于 Supabase Edge Function）
- 图片选择与上传（COS：通过云函数下发临时密钥 STS）
- 列表页查看上传记录
- 个人页/用户页基础信息

## 目录结构

- `pages/` 小程序页面
- `cloudfunctions/` 云函数
- `utils/` 通用工具
- `supabase/` Supabase Functions 与 SQL（用于后端能力/表结构）

## 本地运行

1. 使用微信开发者工具打开项目目录 `miniprogram-4/`
2. 确保已开通并配置云开发环境（用于云函数 `getCosTempKey`）
3. `pages/index/index.js` 内配置了 `SUPABASE_URL` 与 `SUPABASE_ANON_KEY`

## 云函数：getCosTempKey

此云函数用于向客户端下发 COS 上传所需的临时密钥（STS），避免在仓库/前端代码中硬编码 `SecretId/SecretKey`。

在云函数运行环境中配置环境变量：

- `COS_SECRET_ID`
- `COS_SECRET_KEY`

兼容别名：

- `TENCENT_SECRET_ID`
- `TENCENT_SECRET_KEY`

注意：密钥属于敏感信息，请只在云端配置，不要提交到 Git。

## Screenshots

将截图放到 `docs/screenshots/`，并按以下文件名保存，README 会自动展示：

- `docs/screenshots/index.png` 首页
- `docs/screenshots/list.png` 列表页
- `docs/screenshots/me.png` 我的页

| 首页 | 列表页 | 我的 |
| --- | --- | --- |
| ![](docs/screenshots/index.png) | ![](docs/screenshots/list.png) | ![](docs/screenshots/me.png) |

