# 云文档 (Cloud Docs)

本地优先的 Notion-like 富文本记事本，默认保存到浏览器 IndexedDB，也可选择同步到 Cloudflare D1。

## 技术栈

- **Next.js 14** (静态导出模式)
- **BlockNote** 富文本编辑器
- **Tailwind CSS** + **Mantine** UI
- **Zustand** 状态管理
- **IndexedDB** (idb) 本地存储
- **Cloudflare Pages Functions + D1** (可选云端同步)

## 本地开发

```bash
npm install
npm run dev
```

访问 http://localhost:3000

## 构建生产版本

```bash
npm run build
```

构建产物输出到 `out/` 目录。

## 本地测试 Cloudflare 存储

```bash
npx wrangler d1 migrations apply cloud-docs --local
npm run build
npx wrangler pages dev out
```

使用 `wrangler pages dev` 提供的本地地址测试 **设置 → 云端存储**。普通的 `npm run dev` 只运行 Next.js，不会启动 Pages Functions 或 D1。

## 部署到 Cloudflare Pages

### 配置可选的 Cloudflare D1 云端存储

1. 创建 D1 数据库：

   ```bash
   npx wrangler login
   npx wrangler d1 create cloud-docs
   ```

2. 将命令返回的 `database_id` 替换 `wrangler.toml` 中的占位 ID。

3. 应用数据库表结构：

   ```bash
   npx wrangler d1 migrations apply cloud-docs --remote
   ```

4. 部署 Pages。`functions/api/` 下的 Pages Functions 会与 `out/` 静态文件一同部署：

   ```bash
   npm run build
   npx wrangler pages deploy out --project-name cloud-docs
   ```

5. 打开应用的 **设置 → 云端存储**，连接并启用同步。留空工作区密钥会创建新工作区；已有工作区可在其他设备输入相同密钥进行连接。

工作区密钥是访问云端数据的凭证，请妥善保管。密钥只保存在浏览器本地，可复制到其他设备；丢失后无法从服务端恢复。数据经 HTTPS 传输，但应用不会在客户端加密 D1 中的数据。关闭云端同步不会删除本地或云端数据。

### 方式一：通过 GitHub 自动部署（推荐）

1. **推送代码到 GitHub**

   ```bash
   git init
   git add -A
   git commit -m "feat: cloud-docs editor"
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git branch -M main
   git push -u origin main
   ```

2. **在 Cloudflare 创建 Pages 项目**

   - 登录 [Cloudflare Dashboard](https://dash.cloudflare.com)
   - 进入 **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
   - 选择你的 GitHub 仓库

3. **配置构建（关键！）**

   | 配置项 | 值 |
   |--------|-----|
   | **Framework preset** | `Next.js (Static HTML Export)` |
   | **Build command** | `npm run build` |
   | **Build output directory** | `out` |
   | **Root directory** | `/`（留空） |

   > ⚠️ **不要**使用 `npx @cloudflare/next-on-pages` 作为构建命令！
   > 本项目是静态导出（`output: "export"`），不是 SSR 应用。

4. **设置环境变量（可选）**

   | 变量名 | 值 |
   |--------|-----|
   | `NODE_VERSION` | `20` |

5. **点击 Save and Deploy**，等待构建完成即可访问。

### 方式二：通过 Wrangler CLI 手动部署

1. **安装 Wrangler**

   ```bash
   npm install -g wrangler
   ```

2. **登录 Cloudflare**

   ```bash
   wrangler login
   ```

3. **构建并部署**

   ```bash
   npm run build
   wrangler pages deploy out --project-name cloud-docs
   ```

## 功能特性

- 富文本编辑（标题、列表、代码块、引用、表格等）
- Slash 菜单（输入 `/` 唤出，支持文本格式、段落设置与插入）
- 多级文档树管理
- 收藏 / 最近访问
- 面包屑导航
- 深色 / 浅色主题
- 撤销 / 重做（Ctrl+Z / Ctrl+Y）
- Markdown / HTML 导入导出
- IndexedDB 本地存储，可选 Cloudflare D1 云端同步

## 项目结构

```
├── app/
│   ├── layout.tsx          # 根布局
│   └── page.tsx            # 主页面
├── src/
│   ├── components/         # React 组件
│   ├── hooks/              # 自定义 Hooks
│   ├── lib/                # 工具库（存储、历史等）
│   ├── store/              # Zustand 状态管理
│   └── styles/             # 全局样式
├── next.config.js          # Next.js 配置（静态导出）
├── functions/api/          # Cloudflare Pages API Functions
├── migrations/             # Cloudflare D1 SQL 迁移
├── wrangler.toml           # Cloudflare Pages 配置
└── tailwind.config.js      # Tailwind 配置
```
