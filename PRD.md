# 个人博客与知识笔记网站项目需求文档（PRD）

> **文档用途**：本 PRD 面向 AI 编程工具（Google Antigravity / OpenAI Codex）直接执行，定义 MVP（第一阶段）的架构边界、数据模型、UI 规范与验收标准。

## 1. 项目概览与核心目标

* **项目定位**：基于本地 Git 仓库与纯文本（Markdown / MDX）管理的个人博客与知识笔记站点，面向多 AI 协作维护与零运维静态发布。
* **语言规范**：界面与内容以**简体中文**为主，技术名词与专有名词保留英文原文。
* **部署目标**：纯静态产物，后续免费托管于 **GitHub Pages**（通过 GitHub Actions 自动构建部署）；当前阶段优先完成本地开发与预览，上线前再绑定实际 GitHub 仓库与域名。
* **迭代原则**：第一阶段（MVP）聚焦**稳固骨架、多维内容检索、清爽亮色卡片 UI 与 AI 友好结构**；复杂可视化能力（Mermaid、Excalidraw、交互式数据图表、知识图谱）在二期增量接入，架构上预先留好扩展位。

## 2. 技术栈与工程选型

- **核心框架**：Astro（最新稳定版）+ TypeScript（使用 Content Collections 进行强类型校验）
- **内容格式**：Markdown / MDX（`@astrojs/mdx`），MVP 阶段用标准 Markdown 撰写，预留 MDX 能力以便二期嵌入 SVG 与交互组件
- **样式方案**：Tailwind CSS + CSS Custom Properties（通过语义化 CSS 变量实现主题色与浅色背景风格的一键切换）
- **全文搜索**：Pagefind（零后端、纯静态构建期生成中文分词索引，完美适配 GitHub Pages）
- **托管与 CI/CD**：预置 GitHub Pages + GitHub Actions 工作流（`withastro/action` 与 `actions/deploy-pages`），后续绑定仓库后开箱即用

## 3. 信息架构与核心功能（MVP 范围）

### 3.1 多维内容展示与筛选（核心诉求）

系统基于同一套笔记数据源，提供 3 种平级的核心浏览维度，并在页面导航与首页直观呈现：

1. **时间流视图（Timeline）**：
   - 展示所有已发布笔记，严格按笔记的最近更新时间（`updatedDate`）倒序排列（若未填写 `updatedDate`，自动回退取 `pubDate`）。
   - 按年份或年月分组呈现时间轴，卡片中显示更新时间、标题、摘要、所属项目徽章与标签。
2. **项目聚合视图（Projects）**：
   - 项目列表页（`/projects`）：以卡片网格列出所有项目，每张卡片显示项目图标、名称、一句话简介、当前状态（进行中 / 已完成 / 长期维护 / 已归档）及关联笔记数量。
   - 项目详情页（`/projects/[slug]`）：顶部展示该项目的完整介绍（来源于项目自身的 Markdown 正文），下方自动聚合列出所有 `project` 字段指向该项目的关联笔记（按更新时间倒序排列）。
3. **多维标签筛选视图（Tags Workbench）**：
   - 标签筛选台（`/tags/`）：提供纯静态、零后端的多维交互筛选工作台。支持第一行单选 9 大一级领域（`categories`）并在第二行动态收敛展示该领域下的次级标签（`tags`）与实时计数；也支持跳过大类直接跨领域多选任意次级标签，并切换 `同时满足 (AND)` / `任一满足 (OR)` 匹配模式，条件实时同步至 URL 查询参数（`/tags/?category=...&tags=...&mode=and`）。

### 3.2 页面清单与基础能力

- **首页（`/`）**：导航区 + 大模型 9 大一级领域 Bento 知识版图卡片墙 + 最新「时间流」更新列表
- **时间流页（`/timeline`）**：完整历史更新记录，按年份分组展示
- **项目集与详情页（`/projects`、`/projects/[slug]`）**：项目卡片墙；点进具体项目展示项目概览 + 该项目下全部关联笔记
- **标签筛选台（`/tags/`）**：一级大类 + 多选次级标签交互筛选台，支持 `AND / OR` 模式与 URL 参数分享
- **笔记阅读页（`/notes/[slug]`）**：居中舒适阅读排版、自动生成右侧目录（TOC）、代码高亮与一键复制、面包屑（可直达所属项目）、文末上下篇与关联项目提示
- **全局搜索（快捷键 `Cmd/Ctrl + K`）**：基于 Pagefind 的静态全文搜索弹窗，支持标题与正文检索
- **草稿收件箱（`inbox/`，不生成页面）**：本地存放未整理碎片与原始草稿，供 AI 读取加工；构建阶段自动忽略，绝不公开上线
- **RSS 订阅（`/rss.xml`）**：基于 `@astrojs/rss` 自动生成全站更新订阅源

### 3.3 MVP 阶段明确不做（Out of Scope）

- 暂不做复杂 Obsidian 专属语法解析（如 `[[双链]]`、反向链接图谱、Callout 魔改），保持标准 Markdown 写法。
- 暂不做评论系统、后端数据库、用户登录与多语言切换。
- 暂不集成 Mermaid、Excalidraw、ECharts 交互图表（留至二期）。

## 4. UI 视觉规范与可定制配色方案

### 4.1 整体风格：现代亮色卡片风

- **视觉基调**：清爽、高呼吸感的现代卡片式布局（参考 Notion 与现代 Bento 卡片画廊的结合）。
- **空间与卡片**：大留白浅色背景搭配纯白/极浅色卡片容器；卡片采用柔和圆角（`rounded-xl` / `12px–16px`）、细腻 1px 浅边框与极轻悬停上浮阴影，避免厚重杂乱装饰。
- **排版细节**：优先现代无衬线中文栈（`PingFang SC`, `HarmonyOS Sans`, `Inter`, `system-ui`），正文行高 `1.75`，阅读区最大宽度 `720px–780px`。
- **响应式适配**：桌面端清晰多栏布局（左侧导航与标签区 + 主内容卡片/时间流区，阅读页右侧悬浮目录）；移动端自动折叠为抽屉导航与单列卡片流。

### 4.2 可自由定制的浅色系主题配置

样式系统必须采用语义化 CSS 变量（Design Tokens）驱动，禁止在业务组件中硬编码具体色值：

- **核心变量定义（位于 `src/styles/themes.css`）**：
  - `--bg-page`（页面底色）、`--bg-surface`（卡片底色）、`--bg-subtle`（次级区块/标签底色）
  - `--text-primary`（主文字）、`--text-secondary`（次要文字/日期）
  - `--border-default`（卡片边框）
  - `--accent-primary`（主强调色）、`--accent-soft`（强调色浅底）
- **内置多套预设 + 一键切换**：
  1. 晴空蓝（Sky Blue，默认）：微冷浅蓝白底（`#F6F9FC`）+ 纯白卡片 + 蓝色强调色（`#2563EB`）。
  2. 极简浅灰（Pure Light）：中性浅灰底（`#F8F9FA`）+ 纯白卡片 + 石墨蓝灰强调色（`#334155`）。
  3. 暖纸米白（Warm Paper）：低蓝光暖白底（`#FAF8F5`）+ 象牙白卡片 + 青绿/琥珀强调色（`#0D9488`）。
  4. 暗色模式（Dark，可选）：预留深色变量组，方便夜间阅读。
- **切换体验**：右上角提供轻量级「主题配色切换器」，点击即可实时预览并持久化至 `localStorage`；同时支持在 `src/config/site.ts` 修改默认主题。

## 5. 数据模型与仓库目录结构

### 5.1 Content Collections 数据规范（Zod 强校验）

1. 笔记（`src/content/notes/*.md(x)`）Frontmatter Schema：
```yaml
---
title: "笔记标题"
description: "一句话摘要，展示在卡片与时间流中"
pubDate: 2026-11-29                   # 首次发布日期（必填）
updatedDate: 2026-11-30               # 最近更新日期（时间流排序依据，可选，缺省回退 pubDate）
categories: ["模型架构", "AI Infra"]   # 一级领域大类数组（必填 ≥1，Zod 枚举校验自 PRIMARY_TAGS）
tags: ["Attention", "KV-Cache"]       # 自由次级标签数组（可选，默认 []，不含斜杠前缀）
project: "ai-dev-toolkit"             # 关联的项目 slug（可选，匹配 projects 集合中的文件名）
draft: false                          # 为 true 时仅本地预览可见，生产构建自动过滤
---
```

2. 项目（`src/content/projects/*.md`）Frontmatter Schema：
```yaml
---
title: "AI 开发工具链"
description: "记录使用多个 AI 编程工具协作搭建自动化工作流的实践"
status: "进行中"              # 枚举："进行中" | "已完成" | "长期维护" | "已归档"
icon: "🛠️"                   # 卡片图标（Emoji 或图标名）
accentColor: "blue"           # 可选：项目卡片点缀色标签
order: 1                      # 展示优先级（数值越小越靠前）
repoUrl: "[https://github.com/](https://github.com/)..." # 可选：关联代码仓库
---
```
（文件正文即为该项目的详细介绍，渲染在项目详情页顶部）

### 5.2 推荐仓库目录结构

```text
.
├── .github/workflows/
│   └── deploy.yml              # GitHub Pages 自动构建与部署工作流
├── AGENTS.md                   # 多 AI 协作统一规范（Antigravity / Codex 共同遵守）
├── PRD.md                      # 本项目需求文档
├── astro.config.mjs            # Astro、MDX、Tailwind、Site 配置
├── inbox/                      # 原始草稿收件箱（构建忽略，专供丢入素材让 AI 整理）
├── public/
│   └── images/                 # 公共静态资源（favicon、通用配图）
└── src/
    ├── config/
    │   └── site.ts             # 站点标题、副标题、默认主题、导航与社交链接配置
    ├── content.config.ts         # Astro Content Collections Zod Schema 定义
    ├── content/
    │   ├── notes/              # 正式发布的 Markdown / MDX 笔记
    │   └── projects/           # 项目定义文件（文件名即 project slug）
    ├── components/
    │   ├── layout/             # 导航栏、侧边栏、页脚、主题配色切换器
    │   ├── cards/              # 笔记卡片、项目卡片、时间流条目卡片
    │   ├── search/             # Pagefind 搜索入口与弹窗
    │   └── visuals/            # 【预留】二期可视化组件目录（Mermaid/SVG/交互图表）
    ├── layouts/
    │   ├── BaseLayout.astro    # 全局壳层与 CSS 主题变量注入
    │   └── NoteLayout.astro    # 笔记阅读页布局（含 TOC 与关联项目）
    ├── pages/
    │   ├── index.astro         # 首页
    │   ├── timeline.astro      # 时间流页
    │   ├── projects/           # index.astro & [slug].astro
    │   ├── tags/               # index.astro（多维交互筛选台）
    │   ├── notes/[slug].astro  # 笔记详情页
    │   └── rss.xml.ts          # RSS 生成接口
    └── styles/
        ├── global.css          # Tailwind 入口与基础排版样式
        └── themes.css          # 多套亮色/蓝色主题 CSS 变量定义
```

## 6. 分阶段演进路线（Roadmap）

- **M1 · 领域定型与阅读底座（已完成）**：完成「徐徐图汁」品牌定型、9 大模型垂直一级大类（`基础知识`、`模型架构`、`预训练`、`后训练与RL`、`AI Infra`、`Agent`、`模型评测`、`工程工具`、`随笔与面经`）、`categories` + `tags` 双字段标签体系与 `/tags/` 静态多维筛选台、首页 3×3 Bento 知识版图卡片墙、满屏三栏知识库阅读页（左大纲树 + 中正文 + 右目录/宽幅模式）及 **KaTeX LaTeX 数学公式**渲染。
- **M2 · GitHub Pages 正式上线（路线 C）**：创建 `<username>.github.io` 仓库、替换 `astro.config.mjs` 的 `site` 正式域名并推送，跑通 `.github/workflows/deploy.yml` 自动构建上线、RSS 与 Pagefind 中文检索。
- **M3 · 大模型可视化增强（按需 — 路线 B）**：基于已预留的 MDX 与 `src/components/visuals/` 目录，按需引入 Mermaid 流程图/架构图（自适应 4 套主题）、Callout 提示卡片、Excalidraw 白板嵌入以及 MDX 交互式显存/算力估算组件。
- **M4 · 生态与阅读细节增强（按需 — 路线 D）**：按需扩展图片点击灯箱放大、阅读页左侧栏切换「按一级标签 / 按项目专题」、Obsidian 双链兼容、Giscus 评论区与轻量访问统计。

## 7. MVP 验收清单（AI 交付自检标准）

1. 执行 `npm run build` 零报错，且 Pagefind 成功索引所有非草稿中文笔记。
2. 首页与 `/timeline` 均严格按 `updatedDate ?? pubDate` 倒序展示笔记。
3. `/projects` 正确展示所有项目卡片与关联笔记数；点击任意项目进入 `/projects/[slug]` 后，顶部展示项目说明，下方准确列出对应 `project` slug 的全部笔记。
4. 点击任意标签可筛选出对应笔记，计数准确。
5. 右上角可实时切换至少 3 套浅色主题配色（包含晴空蓝与极简浅灰）及暗色模式，刷新页面后偏好保持不变。
6. `inbox/` 中的文件及 `draft: true` 的笔记不会出现在生产构建产物中。
7. 仓库已预置 `.github/workflows/deploy.yml`，后续绑定 GitHub 仓库并修改 `site` 后即可自动部署。
