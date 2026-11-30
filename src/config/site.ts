export interface ThemePreset {
  id: 'sky-blue' | 'pure-light' | 'warm-paper' | 'dark';
  label: string;
  description: string;
  isDark?: boolean;
}

export interface PrimaryTagConfig {
  name: string;
  icon: string;
  description: string;
}

export const PRIMARY_TAGS: PrimaryTagConfig[] = [
  {
    name: '基础知识',
    icon: '📐',
    description: '数学基础、深度学习原理、PyTorch 与底层编程',
  },
  {
    name: '模型架构',
    icon: '🧠',
    description: 'Transformer、Attention、MoE、长上下文与位置编码',
  },
  {
    name: '预训练',
    icon: '🏗️',
    description: '数据工程、Tokenizer、Scaling Law 与训练稳定性',
  },
  {
    name: '后训练与RL',
    icon: '🎯',
    description: 'SFT、RLHF、DPO、GRPO、推理模型与蒸馏',
  },
  {
    name: 'AI Infra',
    icon: '⚙️',
    description: '推理加速、量化、vLLM / SGLang、CUDA / Triton 与分布式并行',
  },
  {
    name: 'Agent',
    icon: '🤖',
    description: 'RAG、Tool-Use、Memory、Multi-Agent 与 Context 工程',
  },
  {
    name: '模型评测',
    icon: '📊',
    description: 'Benchmark、模型横向对比与前沿论文速递',
  },
  {
    name: '工程工具',
    icon: '🛠️',
    description: 'AI 编程工作流、开发环境与效率工具实践',
  },
  {
    name: '随笔与面经',
    icon: '✍️',
    description: '面试复盘、八股整理、个人思考与日常记录',
  },
];

export const SITE = {
  title: '徐徐图汁 · 个人知识笔记',
  shortTitle: '徐徐图汁',
  subtitle: '记录大模型架构、训练、AI Infra 与 Agent 工程的长期学习笔记',
  description: '徐徐图汁的个人博客与知识笔记站，基于 Astro、MDX 与 Pagefind 构建，支持时间流、项目集与层级标签多维检索。',
  author: '徐徐图汁',
  avatar: '/images/avatar.jpg',
  defaultTheme: 'sky-blue' as ThemePreset['id'],
  primaryTags: PRIMARY_TAGS,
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
