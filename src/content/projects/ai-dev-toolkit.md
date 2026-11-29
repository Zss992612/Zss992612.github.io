---
title: "AI 开发工具链"
description: "记录使用多个 AI 编程工具协作搭建自动化工作流与知识工程的实践"
status: "进行中"
icon: "🛠️"
accentColor: "blue"
order: 1
repoUrl: "https://github.com/example/ai-dev-toolkit"
---

## 项目背景

随着 Google Antigravity、OpenAI Codex 等 AI Agent 工具成为日常主力，如何让不同模型在**同一个本地 Git 仓库**中安全、高效地协同工作，成了一个值得长期打磨的工程课题。

## 核心目标

1. **统一规范**：通过根目录的 `AGENTS.md` 与项目约束，保证不同模型输出风格与目录结构一致。
2. **纯文本资产**：所有知识沉淀均采用标准 Markdown / MDX 存储，避免被特定 SaaS 平台锁死。
3. **自动交付**：每次更新自动校验类型、构建静态站点并生成搜索索引。
