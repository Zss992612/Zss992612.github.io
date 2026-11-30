---
title: "本地草稿测试：不应出现在生产构建中"
description: "用于验证 draft: true 的笔记在开发模式可见，但在 npm run build 生产构建与搜索索引中会被自动过滤。"
pubDate: 2026-11-28
categories: ["随笔与面经"]
tags: ["草稿测试"]
draft: true
---

## 测试说明

如果你在本地 `npm run build` 产出的 `dist/` 目录或 Pagefind 搜索结果中看到了这段话，说明草稿过滤逻辑尚未生效；正常情况下本篇仅在开发预览阶段可见。
