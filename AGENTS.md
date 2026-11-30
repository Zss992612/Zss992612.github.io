# AGENTS.md — 多 AI 协作与项目维护规范

本仓库是一个基于 Astro + MDX + Tailwind CSS 构建、面向 GitHub Pages 静态部署的个人博客与知识笔记系统。所有参与协作的 AI 编程工具（如 Google Antigravity、OpenAI Codex 等）在修改代码或整理内容前，必须严格遵守本规范。

## 1. 核心架构与不可破坏原则
- **静态优先**：严禁引入需要常驻后端服务器或数据库的功能，保持 100% 静态导出兼容 GitHub Pages。
- **数据强校验**：所有内容必须符合 `src/content.config.ts` 中的 Zod Schema，严禁随意添加未定义的必填字段导致构建失败。
- **样式令牌化**：UI 颜色必须使用 `src/styles/themes.css` 中定义的语义化 CSS 变量（如 `var(--bg-surface)`、`var(--accent-primary)`），禁止在组件中硬编码十六进制色值，确保多套浅色/蓝色主题切换始终一致。
- **中文为主**：界面文案与笔记正文使用简体中文，专业技术术语保留英文原文。

## 2. 层级标签规范（方案 A：路径嵌套）
- 所有笔记统一使用 `tags` 数组，支持 `一级` 或 `一级/二级` 路径格式（如 `["AI工程/AI协作", "知识体系/架构设计"]` 或 `["随笔"]`）。
- **一级标签白名单**：每条标签的第一段必须在 `src/config/site.ts` 的 `PRIMARY_TAGS` 中已定义（`src/content.config.ts` 会做强校验）。
- 首页只展示一级大类标签及其下的笔记；二级标签由 AI 按主题自由补充或复用。若确实需要新增一级大类，**必须先在 `src/config/site.ts` 的 `PRIMARY_TAGS` 中注册**，再写入笔记。
- 跨大类复用同名二级子标签（如 `AI工程/架构设计` 与 `知识体系/架构设计`）时保持子标签拼写一致，前端会自动生成全站同名子标签跨类聚合入口。

## 3. 目录权限与边界
- `inbox/`：草稿收件箱，构建时忽略。仅在用户明确要求“整理草稿”时读取，不要将其直接暴露到生产路由。
- `src/content/notes/`：正式笔记目录，文件名使用小写英文/拼音短横线命名（kebab-case，如 `astro-blog-setup.md`）。
- `src/content/projects/`：项目定义目录，文件名即 `project` slug，修改项目 slug 时必须同步检查并更新所有引用它的笔记 Frontmatter。
- `src/components/visuals/`：二期可视化组件预留目录，MVP 阶段不要擅自引入重型图表依赖包。

## 4. 内容整理工作流（`inbox/` -> 正式发布）
当用户要求将 `inbox/` 中的原始笔记整理并发布时，按以下步骤执行：
1. 润色结构与排版，补充清晰的小标题，保留用户原意与技术准确性。
2. 补全标准 Frontmatter：
   - 必填：`title`、`description`、`pubDate`、`updatedDate`、`tags`（遵循 `一级` 或 `一级/二级` 规范）。
   - 若内容属于某个已有项目，自动匹配填入正确的 `project` slug（参考 `src/content/projects/` 中的文件名）。
   - 若用户明确表示暂不公开，设置 `draft: true`。
3. 更新已有笔记时，**务必同步更新 `updatedDate` 为当天日期**，以保证时间流正确置顶。
4. 移动或生成文件至 `src/content/notes/`，并清理或归档原草稿（先向用户确认是否删除原草稿）。

## 5. 代码修改与提交前自检
每次完成代码改动或新增内容后，必须运行以下命令确认无误：
1. `npm run build` — 验证 Astro 静态构建、TypeScript 类型校验、Content Collections Schema 校验以及 Pagefind 搜索索引生成全部通过。
2. 检查是否有断链或未使用的静态资源。
3. 严禁随意删除或破坏 `.github/workflows/deploy.yml` 中的部署逻辑，除非用户明确提出部署变更需求。
