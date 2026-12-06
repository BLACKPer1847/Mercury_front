# Mercury 前端

面向多游戏玩家的日程聚合工具：把「每日签到 / 长期目标」和「游戏官方活动」放进同一个待办列表，活动到期自动归档。

后端仓库：[BLACKPer1847/Mercury](https://github.com/BLACKPer1847/Mercury)

## 功能

- 待办：每日任务与长期任务，支持截止日期、星标、状态流转、排序与分页
- 活动模板：管理员维护活动（游戏、起止日期、是否每天重置），用户一键接取生成待办
- 活动广场：按游戏折叠分组，可看近 30 天已结束的活动，已接取的可取消
- 公告导入：管理员粘贴公告正文或 B 站链接，解析成草稿活动后批量发布
- 账号：注册登录、JWT、管理员入口（`is_admin`）

## 技术栈

| 用途 | 选型 |
| --- | --- |
| 框架 | React 19 + Vite 8 |
| 路由 | react-router |
| UI | react-bootstrap + bootstrap-icons |
| 样式 | CSS Modules |
| 日期选择 | react-datepicker |
| 测试 | vitest |
| 静态检查 | oxlint |

## 目录

```
src/
  api/client.js        请求封装与各模块接口
  component/           通用组件（表单、弹窗、列表项、巡检卡片等）
  pages/               页面（Dashboard / TaskManage / TaskEdit / EventPlaza / AdminEvents / 登录注册）
  utils/date.js        本地时区日期解析与倒计时
  App.jsx              路由与守卫
```

## 本地开发

需要 Node 22+（Vite 8 与 `@rolldown/plugin-babel` 的要求）。

```bash
npm ci
npm run dev        # http://localhost:5173
```

开发服务器把 `/api` 代理到 `vite.config.js` 里的 `target`。想连本地后端时把它临时改成 `http://127.0.0.1:5000`，提交前记得改回线上地址。

## 常用命令

```bash
npm run dev      # 开发服务器
npm run build    # 产物输出到 dist/
npm run preview  # 预览构建产物
npm run lint     # oxlint
npm test         # vitest 单测（纯逻辑，不渲染组件）
```

## 构建与部署

线上是 Nginx 直接托管 `dist/`，接口由 Gunicorn 提供，构建只需要 Node，不参与运行时。

```bash
npm ci && npm run build
# 把 dist/ 同步到服务器 /var/www/mercury
```

## 说明

- 日期一律按浏览器本地时区解析，后端存 `DATE`，不含时间，避免跨时区偏移一天。
- 活动派生出来的待办不允许改时间与类型，只能改标题、描述、状态、星标。
