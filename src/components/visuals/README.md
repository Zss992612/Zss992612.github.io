# 可视化组件目录（`src/components/visuals/`）

本目录用于集中放置博客的图表渲染插件与交互式可视化组件，所有样式颜色均引用 `src/styles/themes.css` 中的语义化 CSS 变量，严禁硬编码十六进制色值。

## 已接入能力
- `remark-mermaid.mjs`：Remark 阶段拦截 `.md` / `.mdx` 中的 ```` ```mermaid ```` 代码块，生成无 Shiki 干扰、带 `data-pagefind-ignore` 标记的静态占位容器。
- `MermaidRenderer.astro`：按需在浏览器端懒加载 `mermaid`（仅存在图表容器的页面加载），读取 `themes.css` CSS 变量适配 4 套主题并监听 `data-theme` 切换自动重绘；语法报错时自动降级展示源码与提示。
