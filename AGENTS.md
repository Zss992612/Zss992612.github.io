# AGENTS.md — 多 AI 协作与项目维护规范

本仓库是「徐徐图汁」的个人大模型知识库与博客站点，基于 Astro + MDX + Tailwind CSS + KaTeX 构建，面向 GitHub Pages 静态部署。所有参与协作的 AI 编程工具（如 Google Antigravity、OpenAI Codex 等）在修改代码或整理内容前，必须严格遵守本规范。

## 1. 核心架构与不可破坏原则
- **静态优先**：严禁引入需要常驻后端服务器或数据库的功能，保持 100% 静态导出兼容 GitHub Pages。
- **数据强校验**：所有内容必须符合 `src/content.config.ts` 中的 Zod Schema，严禁随意添加未定义的必填字段导致构建失败。
- **样式令牌化**：UI 颜色必须使用 `src/styles/themes.css` 中定义的语义化 CSS 变量（如 `var(--bg-surface)`、`var(--accent-primary)`），禁止在组件中硬编码十六进制色值，确保多套浅色/蓝色主题切换始终一致。
- **中文为主**：界面文案与笔记正文使用简体中文，大模型领域专业术语保留英文原文（如 `Attention`、`MoE`、`GRPO`、`KV-Cache`、`vLLM`）。

## 2. 一级大类与次级标签双字段规范（`categories` + `tags`）
- 所有笔记 Frontmatter 采用 **双字段解耦** 设计，禁止再使用斜杠拼接格式（如 `一级/二级`）：
  - `categories`（必填，至少 1 个）：表示笔记所属的一级知识领域，必须命中 `src/config/site.ts` 的 `PRIMARY_TAGS` 白名单：
    - `基础知识`、`模型架构`、`预训练`、`后训练与RL`、`AI Infra`、`Agent`、`模型评测`、`工程工具`、`随笔与面经`
  - `tags`（可选，默认 `[]`）：表示根据笔记真实内容提炼的自由次级标签（如 `["Attention", "KV-Cache", "推理加速"]`），不要带 `/` 前缀，也不要重复写一级大类名称。
- 首页「大模型知识版图」展示全部 9 个一级大类及各领域内高频次级标签；`/tags/` 为静态交互式多维筛选台（支持先选一级大类再叠加次级标签，或直接跨大类多选次级标签 + `AND/OR` 模式切换，并同步 URL 参数 `?category=...&tags=...&mode=...`）。
- 跨大类复用同名次级标签（如同时归属于 `模型架构` 和 `AI Infra` 的 `Attention`）时保持拼写一致，即可在 `/tags/` 中直接跨领域筛选聚合。若确实需要调整一级大类，**必须先更新 `src/config/site.ts` 的 `PRIMARY_TAGS`**。

## 3. 数学公式与 Mermaid 图表约定
- **数学公式（KaTeX）**：已配置 `remark-math` + `rehype-katex`，行内公式使用 `$...$`，独立块级公式使用 `$$...$$`（前后留空行）。注意在正文中写货币金额或 Shell 变量时避免与 `$` 数学语法冲突（可用反引号包裹代码变量如 `` `$HOME` ``）。
- **Mermaid 图表（飞书同构一稿两用）**：支持直接在 `.md` / `.mdx` 中使用标准 ```` ```mermaid ```` 代码块，兼容 `flowchart`（`TD`/`LR`）、`sequenceDiagram`、`stateDiagram-v2`、`classDiagram` 等常用图型。
  - 前端仅在包含图表的页面按需懒加载 `mermaid`，自动读取 `src/styles/themes.css` 的 CSS 变量同步 4 套主题，并自动添加 `data-pagefind-ignore` 避免污染搜索索引。
  - **节点文本规范**：节点文字包含括号、冒号、斜杠或空格时，请统一用双引号包裹（如 `A["查询矩阵 Q (n × d_k)"]`），以同时兼容 Mermaid 与飞书文档渲染。
- **推荐笔记模板**：
  - **论文精读**：核心结论与动机 $\rightarrow$ 方法与公式拆解 $\rightarrow$ 实验结果与消融 $\rightarrow$ 个人思考与局限；
  - **原理拆解**：问题背景 $\rightarrow$ 数学定义 / 架构演进 $\rightarrow$ 工程实现细节与复杂度分析；
  - **实战排错**：现象与环境 $\rightarrow$ 根因定位 $\rightarrow$ 解决方案与可复现命令。

## 4. 目录权限与边界
- `inbox/`：草稿收件箱，构建时忽略。仅在用户明确要求“整理草稿”时读取，不要将其直接暴露到生产路由。
- `src/content/notes/`：正式笔记目录，文件名使用小写英文/拼音短横线命名（kebab-case，如 `attention-and-kv-cache-math.md`）。
- `src/content/projects/`：项目定义目录，文件名即 `project` slug，修改项目 slug 时必须同步检查并更新所有引用它的笔记 Frontmatter。
- `src/components/visuals/`：可视化插件与组件目录（已内置 `remark-mermaid.mjs` 与 `MermaidRenderer.astro`）。

## 5. 内容整理工作流（`inbox/` -> 正式发布）
当用户要求将 `inbox/` 中的原始笔记整理并发布时，按以下步骤执行：
1. 润色结构与排版，补充清晰的小标题，保留用户原意与技术准确性（公式统一用 KaTeX 语法）。
2. 补全标准 Frontmatter：
   - 必填：`title`、`description`、`pubDate`、`updatedDate`、`categories`（至少 1 个，来自 `PRIMARY_TAGS`）。
   - 推荐：`tags`（根据正文提炼的次级标签数组，不含 `/` 前缀）。
   - 若内容属于某个已有项目，自动匹配填入正确的 `project` slug（参考 `src/content/projects/` 中的文件名）。
   - 若用户明确表示暂不公开，设置 `draft: true`。
3. 更新已有笔记时，**务必同步更新 `updatedDate` 为当天日期**，以保证时间流正确置顶；若同一天连发或连改多篇笔记且需要精确排序，可在 `pubDate` / `updatedDate` 精确到时分秒（如 `2026-12-02T16:40:00+08:00`），页面展示仍会自动保持为 `YYYY-MM-DD`。
4. 移动或生成文件至 `src/content/notes/`，并清理或归档原草稿（先向用户确认是否删除原草稿）。

## 6. 代码修改与提交前自检
每次完成代码改动或新增内容后，必须运行以下命令确认无误：
1. `npm run build` — 验证 Astro 静态构建、TypeScript 类型校验、Content Collections Schema 校验以及 Pagefind 搜索索引生成全部通过。
2. 检查是否有断链或未使用的静态资源。
3. 严禁随意删除或破坏 `.github/workflows/deploy.yml` 中的部署逻辑，除非用户明确提出部署变更需求。
