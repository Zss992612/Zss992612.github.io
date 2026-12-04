---
title: "Agentic RL Scaling 与环境合成实战"
description: "围绕 27B 规模模型推进多轮 Agentic RL：涵盖 RL Scaling 业界范式与底层直觉、4×H20 算力账本与 Small-to-Large 实战路线，以及路线 A/B 环境合成与训练治理体系。"
status: "进行中"
icon: "🚀"
order: 1
---

## 项目背景与目标

本专题系统记录围绕 **27B 规模大模型推进 Agentic RL（多轮工具调用与复杂交互任务）** 的理论研究、业界洞察与受限算力工程实战。核心聚焦三个问题：

1. **为什么瓶颈转向 Environment Scaling**：从 `Pre-training Scaling` 到 `RLVR`，再到多轮 `Agentic RL`，为什么开源可执行环境极度稀缺，以及大厂的自动化环境合成飞轮如何构建护城河；
2. **如何在有限算力（如 4×H20）下务实跑通 27B 能力跃升**：如何结合 H20 的高显存带宽特性、All-Linear LoRA、以及 `3B/4B → 7B/9B → 27B` 的 Small-to-Large 探路策略，把每张卡的算力都打在刀刃上；
3. **大规模环境造出来之后怎么治理**：覆盖轻量状态机合成（路线 A）、真实容器裂变与自博弈（路线 B）、$Pass@k$ 难度校准、防 Reward Hacking 门禁及异步解耦训练系统。

## 推荐阅读顺序

1. **先建全局直觉与实战决策**：[RL Scaling 与 27B 工具调用实战：从“模型偷懒”看大厂护城河与 4×H20 落地方案](/notes/rl-scaling-and-27b-agent-playbook/)
2. **看技术全景综述**：[Agentic RL 的环境规模化：合成范式、验证治理与异步训练系统](/notes/agentic-rl-env-synthesis-overview/)
3. **深入三篇底层精读**：
   - [精读 1｜从零建库流：AWM 与轻量状态机环境合成范式](/notes/agentic-rl-env-synthesis-route-a/)
   - [精读 2｜真环境反转流：从 SWE-smith、R2E-Gym、CodeMidas 到 SSR 自博弈](/notes/agentic-rl-env-synthesis-route-b/)
   - [精读 3｜环境造出来之后：Agentic RL 的梯度动力学、防作弊与系统解耦](/notes/agentic-rl-training-governance-and-decoupling/)
4. **看团队落地讲稿**：[Agentic Post-training：可扩展交互环境与数据合成（2025–2026）](/notes/agent-env-synthesis-sharing/)
