export interface ThemePreset {
  id: 'sky-blue' | 'pure-light' | 'warm-paper' | 'dark';
  label: string;
  description: string;
  isDark?: boolean;
}

export const SITE = {
  title: '知识花园 · 个人笔记',
  shortTitle: '知识花园',
  subtitle: '面向多 AI 协作与长期沉淀的轻量数字花园',
  description: '基于 Astro、MDX 与 Pagefind 构建的个人博客与知识笔记系统，支持时间流、项目集与标签多维检索。',
  author: 'Goku',
  defaultTheme: 'sky-blue' as ThemePreset['id'],
  nav: [
    { label: '首页', href: '/' },
    { label: '时间流', href: '/timeline/' },
    { label: '项目集', href: '/projects/' },
    { label: '标签', href: '/tags/' },
  ],
  themes: [
    { id: 'sky-blue', label: '晴空蓝', description: '清爽浅蓝白底与蓝色强调' },
    { id: 'pure-light', label: '极简浅灰', description: '中性极简浅灰与石墨色调' },
    { id: 'warm-paper', label: '暖纸米白', description: '低蓝光米白纸感与青绿点缀' },
    { id: 'dark', label: '暗色模式', description: '深海夜读模式', isDark: true },
  ] satisfies ThemePreset[],
};
