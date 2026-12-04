---
title: "精读 2｜真环境反转流：从 SWE-smith、R2E-Gym、CodeMidas 到 SSR 自博弈"
description: "沿“单仓共享故障注入 → Commit 反译与混合验证 → 源码挖空质量漏斗 → 自博弈课程涌现”四代演进链，拆解代码与容器类 Agentic RL 环境合成的核心机制、工业切片与个人思考。"
pubDate: 2026-12-01
updatedDate: 2026-12-02
categories: ["后训练与RL"]
tags: ["论文学习", "环境合成"]
project: "agentic-rl-scaling"
draft: false
---

> **笔记状态**：精读 2（路线 B：真环境反转、源码挖空与自博弈）已定稿，将用于后续全局深度长文与组内知识分享。

## 0. 本篇定位与阅读锚点

本篇聚焦 **Agentic RL 环境合成路线 B（Environment-First / 真环境反转流）**，对应代码工程、Terminal CLI 与安全攻防等“离不开真实操作系统、编译器与依赖栈”的重型领域。全篇沿着一条清晰的**“人工前置依赖逐级剥离”**四代演进链展开：

1. **传统起点（SWE-Gym）**：1 任务 1 镜像 + 人类 Issue + 历史 PR + 人工测试；
2. **第一代（SWE-smith）**：砍掉“1 任务 1 镜像”存储爆炸，改为单仓共享镜像 + 批量故障注入；
3. **第二代（R2E-Gym）**：砍掉“人类 Issue”依赖，通过 Commit 反译造题 + 混合验证器突破上限；
4. **第三代（CodeMidas / MiMo）**：连 Commit 历史与 PR 也砍掉，仅凭原始源码“挖空”造题 + 质量漏斗清洗；
5. **第四代（SSR / Meta）**：连自然语言题面与人工单测全部砍掉，进入“挑战者 vs. 解题者”纯自博弈课程涌现。

### 论文与开源直链（对照阅读）

| 工作 | 机构 / 年份 | 核心定位 | 原始链接 |
| :--- | :--- | :--- | :--- |
| **SWE-Gym** | 2024 | 传统起点参照：2,438 条任务占约 6 TB 磁盘 | [Abstract](https://arxiv.org/abs/2412.21139) · [PDF](https://arxiv.org/pdf/2412.21139) · [HTML](https://arxiv.org/html/2412.21139) |
| **SWE-smith** | Stanford / Princeton / Qwen · 2025 | 一代反转：128 仓库共享镜像裂变 50K+ 任务（仅 295 GB） | [Abstract](https://arxiv.org/abs/2504.21798) · [PDF](https://arxiv.org/pdf/2504.21798) · [HTML](https://arxiv.org/html/2504.21798) |
| **R2E-Gym** | UC Berkeley & ANU · 2025 | 二代反转：`SWE-Gen` Commit 反译 8.1K+ 环境 + 混合验证器 | [Abstract](https://arxiv.org/abs/2504.07164) · [PDF](https://arxiv.org/pdf/2504.07164) · [HTML](https://arxiv.org/html/2504.07164) |
| **CodeMidas** | PKU / HKU / RUC / Xiaomi MiMo · 2026 | 三代突破：仅凭源码挖空造 5,545 题，实证“质量胜过规模” | [Abstract](https://arxiv.org/abs/2609.22068) · [PDF](https://arxiv.org/pdf/2609.22068) · [HTML](https://arxiv.org/html/2609.22068) |
| **Self-Play SWE-RL (SSR)** | Meta FAIR / UIUC / CMU · 2025 | 四代自博弈：`bug_inject.diff` + `test_weaken.diff` 课程涌现 | [Abstract](https://arxiv.org/abs/2512.18552) · [PDF](https://arxiv.org/pdf/2512.18552) · [HTML](https://arxiv.org/html/2512.18552) |
| **SWE-Universe** | Alibaba Qwen Team · 2026 | 工业弹性上限：多语言真实可验证 SWE 环境向百万级扩展 | [Abstract](https://arxiv.org/abs/2602.02361) · [PDF](https://arxiv.org/pdf/2602.02361) · [HTML](https://arxiv.org/html/2602.02361) |
| **Meta CWM** | Meta FAIR · 2025 | 内化执行规律：Mid-training 灌入 Python / Docker 执行轨迹 | [Abstract](https://arxiv.org/abs/2510.02387) · [PDF](https://arxiv.org/pdf/2510.02387) · [HTML](https://arxiv.org/html/2510.02387) |
| **Kimi-Dev** | Moonshot AI · 2025 | Skill Prior：先用 Agentless 训练打底定位编辑，再进动态 RL | [Abstract](https://arxiv.org/abs/2509.23045) · [PDF](https://arxiv.org/pdf/2509.23045) · [HTML](https://arxiv.org/html/2509.23045) |

---

## 1. 破局起点：为什么传统“先抓 Issue 再配镜像”会撞上 6 TB 墙？

### 1.1 传统 `Task-First` 范式的死结：时间切片依赖腐烂与 1:1 镜像爆炸

早期的 SWE 训练环境（如 SWE-bench 衍生训练集与 **SWE-Gym, `arXiv:2412.21139`**）沿用的是最直观的“历史挖掘”思路：去 GitHub 抓取几千个历史上人类提交过的 Issue 与修复 PR，然后逐个为当时的历史 Commit 配好可运行的容器镜像。这套流程只要一上规模，就会立刻撞上两堵死墙：

1. **同一仓库内的“时间切片依赖腐烂（Dependency Rot）”**：哪怕是同一个开源仓库，2019 年的 PR 与 2023 年的 PR 所依赖的 Python 小版本、C 编译器、系统库以及三方包完全不兼容（甚至早年的 PyPI 依赖源早已失效）。你没法用一个统一环境去跑同一个仓库不同年份的历史 Issue，只能**几乎按每条历史任务（或每个时间切片）单独调试并打一个独立镜像**。
2. **存储与人力的 1:1 线性爆炸（$N_{\text{image}} \approx N_{\text{task}}$）**：每个依赖完整的 Python 仓库镜像动辄 **1–3 GB**。在 **SWE-Gym** 中，仅仅 **2,438 条 Python 任务** 就吃掉了约 **6 TB** 的磁盘存储，更不用提背后巨量的人工修 Dockerfile 成本——如果要扩展到 50,000 条任务，按 1:1 比例需要上百 TB 存储与不可承受的镜像分发 I/O，规模化 RL 根本跑不动。

### 1.2 `Environment-First` 反转第一性原理：固定真镜像 + 故意破坏原单测

既然“先找历史 Bug 再配环境”会因为跨年份依赖冲突导致镜像爆炸，路线 B 的破局思想极其干净——**把顺序彻底反过来**：

1. **先固定少量“现代且单测全绿”的仓库镜像（1 仓 = 1 共享镜像）**：挑选一批热门开源仓库的当前（或较新）稳定 Commit，集中精力配好 **1 套** 依赖完整、原生单元测试 100% 通过的 Docker 基础镜像，直接绕开跨年份的依赖腐烂泥潭。
2. **白嫖原生单测作为确定性验证器 $V$**：仓库初始状态 $S_0^*$ 本身就是完好且有完整回归测试套件的，这意味着我们**不需要从零手写验证规则**，原生 `pytest` / 测试框架就是现成的高保真、确定性验证器 $V$。
3. **极轻量故障注入裂变海量任务（$N_{\text{image}} \ll N_{\text{task}}$）**：既然初始状态全绿，那只要在共享仓库里**“故意把原本通过测试的逻辑改坏”**，让原本通过的单测挂掉，就天然得到一条标准的 Fail-to-Pass（F2P）任务！在 RL Rollout 调度时，同一个仓库下的几百上千个任务**共用同一个 Docker 镜像**，每次切换任务只需执行一次极轻量的 `git apply bug.diff`（几 KB 的文本补丁），瞬间把存储和冷启动成本打下来。

### 1.3 跨路线升维对比：为什么路线 A 要 `Task-First`，路线 B 却要 `Environment-First`？

把精读 1 和精读 2 的起手式摆在一起对比，会发现两者看似顺序完全相反，实则遵循同一条第一性原理——**谁是最稀缺、最不可自动化的约束，就先锚定谁**：

| 对比维度 | 路线 A（AWM）：`Task-First` | 路线 B（SWE-smith）：`Environment-First` |
| :--- | :--- | :--- |
| **起点资产** | 零现成软件系统，只有领域概念 | 现成的真实开源代码仓 + 原生单测套件 |
| **最大工程瓶颈** | 如果先自由建库，容易画出与任务脱节的“僵尸表” | 如果先抓历史 Issue，每个历史 Commit 都要重配一套独立容器（6 TB 墙） |
| **生成方向** | 先定高价值任务 $G$ $\rightarrow$ 反推最小完备数据库 $S_0$ 与工具 $T$ | 先固定可运行的真实环境 $(S_0^*, T, V)$ $\rightarrow$ 往里批量注入故障反生任务 $G$ |
| **镜像/实例与任务数比值** | 无容器或单轻量运行池复用千级 `.db` 快照 | $N_{\text{image}} \ll N_{\text{task}}$（如 128 个镜像承载 50,000+ 任务） |

---

## 2. 第一代与第二代反转：SWE-smith（单仓裂变）与 R2E-Gym（Commit 反译 + 混合验证）

### 2.0 前置速查：SWE 数据合成必懂的 6 个 Git / GitHub 核心词

| 核心术语 | 一句话大白话 | 在 SWE 环境合成中的角色 |
| :--- | :--- | :--- |
| **`Commit`** | 代码仓库的某个版本存档点（类似文档 `v1/v2` 快照） | 锚定某一时刻整个代码仓的完整状态 |
| **`Diff` / `Patch`** | 两个版本之间的增删变动清单（仅几 KB 文本，如 `bug.diff`） | 共享同一镜像时，`git apply` 瞬间切换上千道题的轻量载体 |
| **`Issue`** | 用户在 GitHub 提的 Bug 反馈贴（描述现象与报错） | 对应四元组中的自然语言任务目标 $G$ |
| **`PR`（Pull Request）** | 开发者交来的“代码修复补丁 + 新增测试补丁”合集 | 历史真实修复的载体；反向撤销即可把真实 Bug 复活 |
| **`Commit Back-Translation`** | 用大模型把现成的“代码 Commit + 测试变更”倒推成用户 Issue 文本 | 解决大量仓库只提交代码、没写过规范 Issue 的瓶颈 |
| **`F2P` / `P2P`** | **F2P**（有 Bug 时挂、修好后过）；**P2P**（原本过的老测试继续保过） | 双保险确定性验证器 $V$：既确认修好目标 Bug，又防改崩老功能 |

### 2.1 第一代反转：SWE-smith（`arXiv:2504.21798`）—— 单仓共享 + 三路故障注入

Stanford、Princeton 与 Alibaba Qwen 联合提出的 **SWE-smith**，核心工程突破是把 `N 个任务 = N 个镜像` 压缩成 `1 个现代仓库镜像 = 上百上千个任务`。仅对 **128 个热门 GitHub Python 仓库** 各自构建 1 个单测全绿的共享基础 Docker 镜像，再用三路互补引擎向仓库内部批量“故意改坏”：

1. **Procedural AST 变异（极便宜，偏局部）**：用脚本解析抽象语法树（AST），确定性篡改操作符（如 `+` 改 `-`、`==` 改 `!=`）、删掉条件判断分支或返回值。零 LLM API 成本可秒级量产，但缺陷往往停留在单行局部语法层面，缺少深层架构推理难度。
2. **LM Modification（大模型语义注入）**：让 LLM 阅读核心函数/类的逻辑意图，主动制造更隐蔽的语义级错误（如边界条件遗漏、状态更新顺序颠倒）。
3. **PR Mirroring（历史 PR 镜像反转 —— 真实度最高）**：找到该仓库历史上真实合入过的 PR，让 LLM 逐文件把这段修改“逆向撤销”回当前的现代代码仓；只要逆向后成功打挂现有单元测试，就相当于**零历史依赖冲突地“复活”了一个真实人类研发级的多文件复杂 Bug**。

```mermaid
flowchart LR
    A["128 个现代全绿仓库镜像 (总计 295 GB)"] --> B["三路故障注入: AST变异 / LM注入 / PR反转"]
    B --> C["跑原生单测: 筛选 F2P + P2P 有效虫洞"]
    C --> D["由 bug.diff 与报错日志反写 Issue G"]
    D --> E["50,000+ 轻量任务实例 (共享底层容器)"]
```

**成本与实证**：整套流水线在 128 个仓库上裂变出 **50,000+ 条可执行任务**，总磁盘仅 **295 GB**（对比 SWE-Gym 2,438 题占 ~6 TB），全部计算与 API 开销仅约 **\$1,360**（故障注入 ~\$1,000 + 自动安装 ~\$160 + Issue 撰写 ~\$200）及约 20 小时人工。基于该数据微调的 `SWE-agent-LM-32B`（Qwen2.5-Coder-32B-Instruct 基座）在 **SWE-bench Verified 上取得 40.2% Pass@1**。

### 2.2 第二代反转：R2E-Gym（`arXiv:2504.07164`）—— Commit 反译与 Hybrid Verifier

UC Berkeley 与 ANU 提出的 **R2E-Gym** 在“摆脱人工文本依赖”和“突破验证器瓶颈”两条线上再进一步：

1. **`SWE-Gen` 引擎（8.1K+ 无 Issue 环境）**：大量优质代码提交根本没有关联的 GitHub Issue 描述。`SWE-Gen` 直接从原始历史 Commit 挖掘 F2P 测试，再通过 **Commit Back-Translation（提交反译）** 自动把 Commit 消息、Code Diff 与测试结果反写成逼真的 Bug 描述，产出 **8,100+ 可执行环境**。
2. **Hybrid Verifier（混合验证器打破 42%–43% 天花板）**：在推理测试时缩放（Test-Time Scaling，多采样几份候选补丁挑最好的一份提交）实验中，R2E-Gym 发现了一个极具启发性的现象：
   - 仅用 **Execution-based Verifier（沙盒跑测试选 Patch）**：单独准确率卡死在 **42%–43%**；
   - 仅用 **Execution-free Verifier（评审模型看代码 Diff 打分）**：也卡死在 **42%–43%**；
   - 两者耦合为 **Hybrid Verifier** 后，将开源权重模型（Qwen2.5-Coder 7B/14B/32B 系列）推升至 **SWE-bench Verified 51% Pass@1**。

**为什么“绝对客观的单测”自己也会撞 42%–43% 天花板？**
因为在推理挑补丁时，Agent **看不到测评机里的隐藏终极测试**，只能跑仓库原有回归测试和模型自己写的复现测试——这会导致大量“治标不治本的硬凑补丁”在可见测试上平局全绿，甚至自写复现测试本身存在误判。而 Execution-free 评审模型能通读 Issue 与代码 Diff，专门在一堆“测试全绿的平局候选”里挑出真正修对根因的那一份：**执行测试保运行底线，评审模型判根因质量**。

> **跨路线通用验证规律（串联精读 1 与精读 2）**：
> 无论是通用工具域（精读 1 AWM 的 `Code-Augmented Judge`：SQLite Diff + LLM Judge）还是代码工程域（精读 2 R2E-Gym 的 `Hybrid Verifier`：沙盒单测 + 代码评审模型），本质上都在解决同一件事——**单靠固定规则/执行器覆盖不全根因与等价路径，单靠 LLM 又缺乏运行底线，唯有“硬执行铁证 + 软语义裁决”协同才能同时压低假阳性与假阴性。**

---

## 3. 第三代突破：CodeMidas（MiMo）—— 仅凭源码挖空与“质量胜过规模”

### 3.1 摆脱 Issue / PR / Commit 历史：仅凭原始源码的四步“挖空”流水线

SWE-smith 和 R2E-Gym 虽然摆脱了 1:1 镜像爆炸与人类 Issue 限制，但仍依赖开源仓库的历史 PR 或 Commit 演进记录。**CodeMidas（`arXiv:2609.22068`, PKU / HKU / RUC / 小米 MiMo 团队）** 更进一步：**哪怕一个开源仓完全没有 Issue、没有 PR、也没有可用的历史 Commit，仅凭“能跑的原始源码本身”，就能批量造出高质量可验证 RL 任务**。其核心思想是把现有代码当成标准答案，倒着出“功能开发填空题”，走四步：

1. **Exploration & Specification（探路与行为规约）**：派探路 Agent 探索完好的代码仓，识别出有独立价值的功能模块，**仅根据它对外呈现的可观测行为**（输入、输出与异常边界）撰写清晰的需求规格书（Spec），绝不锁死内部实现路径。
2. **Puzzling / Setup Construction（挖空构造起点 $S_0$）**：将目标功能的实现代码干净地剥离/挖空，保留周围真实的工程目录、调用上下文与依赖环境，构成开放式的开发起点。
3. **Execution-Grounded Testing（以原代码执行为真值造测试 $V$）**：自动生成验收测试，并拿**挖空前的原始完好代码**当真值跑一遍——只保留那些“在原代码上 100% 通过、在挖空代码上 100% 挂掉”的高区分度测试（天然构成确定性 F2P）。
4. **Filtering & Quality Funnel（三道自动化质量漏斗）**：在任务入 RL 池前执行严格过滤。

### 3.2 质量漏斗深度拆解：为什么“3,000 清洗题”直接打赢“8,000 未清洗题”？

CodeMidas 最震撼的消融实验显示：**经过严格质量漏斗洗出来的 3,000 条高纯度任务，拿去训 RL 的效果直接打赢未清洗的 8,000 条任务（*Quality beats raw scale*）**。原因在于，自动挖空造题天然会混入大量“毒题”，而这三类毒题恰好集齐了 RL 训练的三大毒瘤：

| 毒题类型 | 具体成因 | CodeMidas 漏斗拦截手段 | 对 RL 动力学的精确破坏 |
| :--- | :--- | :--- | :--- |
| **毒题一：题面泄题 / 死卡私有细节（Specification Leakage）** | 出题模型把原源码算法或私有变量名剧透在 Spec 里；或生成的测试直接 `import` 了原代码的私有内部函数名 | **对抗泄漏探测（Adversarial Leakage Probes）**，校验题面不泄题且测试只盯外部黑盒行为 | 题面剧透诱发 **Reward Hacking（FP）**；死卡私有命名则把等价正确实现判 0 分，诱发**假阴性误杀（FN）** |
| **毒题二：测试不稳定 / 断言过松（Flaky / Weak Tests）** | 自动测试依赖时间、随机数或外网导致复跑结果跳变；或断言写得太水，随便糊弄也能过 | **执行一致性校验**，多次复跑结果不确定或无区分度的测试直接淘汰 | 断言过松诱发 **Reward Hacking（FP）**；Flaky 波动向 GRPO 梯度灌入纯随机噪声 |
| **毒题三：挖坏依赖的死题 / 过浅水题** | 挖空时误删周边依赖导致无解（$p=0$）；或挖得太浅闭眼能过（$p=1$） | **重复采样 Rollout 过滤**，筛掉全错死题与全对水题 | 组内方差 $\sigma_G = 0 \Rightarrow A_i = 0$，触发**零梯度坍缩**、白烧昂贵容器算力 |

### 3.3 实证规模与涨点表现

- **跨语言规模**：CodeMidas 从 **3,185 个开源代码库、23 种编程语言、15 个技术域** 中经漏斗提炼出 **5,545 条高纯度任务**，彻底突破了早期 SWE 数据集局限于 Python 的瓶颈；
- **下游 RL 涨点**：集成进小米 **MiMo-V2.5 / V2.6** 的 GRPO 训练后，在 **DeepSWE（+11.7%）**、**ProgramBench（+17%，整程序构建）** 与 **Terminal-Bench v2.1（+8.5%）** 上均取得大幅提升。

---

## 4. 第四代演化：Self-Play SWE-RL（SSR）—— 挑战者与解题者的自博弈课程涌现

### 4.1 彻底剥离人类数据：形式化测试规约替代自然语言 Issue

前面三代虽然逐步摆脱了 1:1 镜像、人类 Issue 与历史 Commit，但仍是“离线先造好固定题库、再去跑 RL”的开环模式。**Self-Play SWE-RL（SSR, `arXiv:2512.18552`, Meta FAIR / UIUC / CMU）** 把前置依赖压到了物理极限——**只需要“原始代码仓库 + 可执行沙盒”，不需要任何人类 Issue、不需要人工测试，甚至训练全程不生成自然语言题面**。

同一个 LLM 策略模型（基于 32B 级 CWM / Qwen2.5-Coder-32B 谱系）在共享参数下分饰两角在线自博弈：
1. **Bug Injector（挑战者）**：进入仓库探索代码，主动制造缺陷补丁 `bug_inject.diff`，同时构造或改写测试补丁 `test_weaken.diff`——**直接用形式化失败测试规约替代自然语言 Issue**；
2. **Bug Solver（解题者）**：看不到任何自然语言描述，仅凭暴露出的失败测试在 Bash 终端里阅读源码、定位根因并提交修复补丁 `source_patch`，以把测试重新跑绿作为执行奖励。

```mermaid
flowchart LR
    A["真实代码仓 + 依赖沙盒"] --> B["Bug Injector (挑战者)"]
    B -->|"产出 bug_inject.diff + test_weaken.diff"| C["合法性校验 (确保可逆有解)"]
    C --> D["Bug Solver (解题者) 采样 k 次修复"]
    D -->|"沙盒执行单测 -> 通过率 p"| E["Reward Shaping 与策略更新"]
    E -->|"解题者得分 -> 奖励修复正确"| D
    E -->|"0 < p < 1 甜蜜点 -> 激励挑战者出更深 Bug"| B
```

### 4.2 防自博弈坍缩的核心：Reward Shaping 与自然课程涌现

自博弈最怕走向两个极端死锁：
- **纯零和（只奖“难倒解题者”）**：挑战者会立刻学会耍赖——删代码、写死语法破坏或构造无解死题，导致解题者通过率 $p = 0$，整场训练零梯度死锁；
- **纯合作（只奖“解题者做对”）**：挑战者会和解题者“打假球”，只改一个一眼看穿的字符，导致通过率 $p = 1$，同样毫无学习信号。

SSR 通过**博弈耦合的 Reward Shaping** 锁死“黄金难度区”：
1. **硬合法性校验**：注入的故障必须真能打挂测试且具备合法可解性（非破坏性脏题），否则直接淘汰；
2. **耦合解题者通过率 $p$ 的倒 U 型激励**：挑战者的奖励与解题者的成功率绑定——$p = 0$（死题）与 $p = 1$（送分水题）均无法拿高分，**唯有落在 $0 < p < 1$（解题者能解出一部分、但仍在能力边界挣扎）的题目才能让挑战者拿到最高奖励**。
3. **课程自然涌现（Emergent Curriculum）**：训练初期解题者较弱，单文件局部 Bug 就落在 $0 < p < 1$；随着解题者能力变强，简单 Bug 滑向 $p = 1$，挑战者为了继续拿高分被迫构造更隐蔽的跨模块复杂 Bug（甚至叠加更复杂的仓库演化状态），从而在**零人工干预**下自发涌现出由浅入深的动态课程。

### 4.3 反直觉的泛化实证

尽管 SSR 训练全程只看形式化测试补丁、没读过一条人类自然语言 Issue，最终训练出的模型却直接泛化到了真实人类自然语言软件工程基准上：相对仅用人类数据训练的基线，在 **SWE-bench Verified 提升 +10.4 分**，在更难的 **SWE-bench Pro 提升 +7.8 分**。

---

## 5. 工业界特色切片：Qwen3-Coder / SWE-Universe、Meta CWM 与 Kimi-Dev

除上述四代环境合成主线外，2025–2026 年头部实验室的技术报告还在**并发弹性、中训练内化、冷启动先验**三个工程切面上给出了极具参考价值的工业解法：

| 工业工作 | 机构 / 编号 | 所在阶段 | 最具特色的 1 个核心工程解法 |
| :--- | :--- | :--- | :--- |
| **Qwen3-Coder / SWE-Universe** | Alibaba Qwen · `arXiv:2602.02361` | **在线 RL 并发弹性与规模上限** | 依托阿里云函数计算（Serverless）弹性拉起 **20,000 并发**真实执行沙盒，并将多语言可验证 SWE 环境推向**百万量级**，支撑 Qwen3-Coder-Next（80B-A3B MoE）在 SWE-bench Verified 突破 **70%** |
| **Meta CWM** | Meta FAIR · `arXiv:2510.02387` | **Mid-training（中训练内化）** | 不把所有负担都压给后训练 RL：在 32B 模型的 **Mid-training** 阶段直接灌入海量 Python 解释器执行 Trace 与 Docker Agent 交互轨迹，让模型把“代码执行物理规律”提前内化成“神经调试器”（亦为 SSR 的底座谱系） |
| **Kimi-Dev** | Moonshot AI · `arXiv:2509.23045` | **RL 前冷启动（Skill Prior）** | 发现直接把裸模型扔进多轮动态沙盒 RL 探索效率偏低；先用轻量 **Agentless** 流程训练“精准定位文件 + 补丁编辑 + 自我反思”的 **Skill Prior（技能先验）**，再切入动态交互 RL 事半功倍 |

---

## 6. 失效边界、Trade-offs 与个人思考

### 6.1 从四代演进看一条清晰的底层规律：人工前置依赖的逐级剥离

回看路线 B 这两年的跃迁，每一步进步本质上都是在**砍掉一层原本以为不可或缺的人工前提**：
- **SWE-smith** 砍掉了“每条历史任务配 1 个独立镜像”，用 128 个现代共享仓 + 几 KB `bug.diff` 把存储从 TB 级压到 295 GB；
- **R2E-Gym** 砍掉了“必须有规范人类 Issue 讨论”，用 Commit Back-Translation 打开海量原始提交库；
- **CodeMidas** 连 PR / Commit 历史也砍掉，只靠“原始源码挖空”就能跨 23 种语言造出 5,545 道高纯度开发题；
- **SSR** 连自然语言题面与人工测试也一并砍掉，用 `bug_inject.diff` + `test_weaken.diff` 开启无人工数据的在线自博弈。

### 6.2 路线 A `Task-First` vs. 路线 B `Environment-First`：对立的表象，统一的第一性原理

精读 1（AWM）强调先造任务再反推数据库，精读 2（SWE-smith）却强调先固定环境再反生任务。表面顺序完全相反，底层却遵循同一条工程铁律——**谁是当前场景下最昂贵、最易失真的瓶颈，就先锚定谁**：通用工具域没有现成系统，先建库容易造出无用僵尸表，所以必须需求先行；代码域有极复杂的真实依赖栈，先抓历史题会撞 6 TB 依赖腐烂墙，所以必须环境先行。

### 6.3 跨路线统一验证法则：硬执行保底线，软裁判看根因

精读 1 AWM 的 `Code-Augmented Judge`（SQLite Diff + LLM Judge）与精读 2 R2E-Gym 的 `Hybrid Verifier`（沙盒测试 + 评审模型看 Patch）撞上了完全相同的结构性矛盾——**纯规则/单测在等价路径、幂等边界或可见测试覆盖不全时必然触顶（如 R2E-Gym 单验证器卡死 42%–43%），而纯 LLM 裁判又缺乏运行真值底线**。两者协同才把准确率推至 51%，这几乎是 2025–2026 Agentic RL 验证设计的通用范式。

### 6.4 “质量胜过规模”与三类毒题对 RL 动力学的精确打击

CodeMidas“3,000 清洗题打赢 8,000 未清洗题”的消融极具警示意义：在监督微调里脏数据或许只是稀释均值，但在在线 RL 里，未经清洗的合成题会同时触发三种致命破坏——**题面泄题 / 宽松断言引发 Reward Hacking（FP）、死卡私有命名 / Flaky 测试引发梯度指反（FN & 噪声）、死题 / 水题引发零梯度坍缩**。造环境管线的真正壁垒，往往不在“能生成多少题”，而在“漏斗洗得多干净”。

### 6.5 路线 B 的物理边界与自博弈的前提条件（衔接精读 3）

- **自博弈不是无条件免费的午餐**：SSR 的课程涌现高度依赖**倒 U 型 $0 < p < 1$ 博弈 Reward Shaping**——一旦合法性校验或难度区间失守，挑战者立刻退化成出无解死题（$p=0$）或打假球水题（$p=1$）。同时，它要求基座模型本身已经具备足够强的代码阅读与执行物理直觉（如 Meta CWM 的 Mid-training 内化或 Kimi-Dev 的 Skill Prior 冷启动）。
- **天然的领域边界**：路线 B 强依赖“仓库自带可运行代码与可构造单测”，因此在 Code / Terminal / Cyber 方向极具统治力，却极难直接迁移到非代码类的通用办公与企业工具流——这也再次印证了工业界**路线 A + 路线 B 双轨并行**的必然性。
- **衔接精读 3**：无论路线 A 还是路线 B，把高纯度环境造出来后，送进大规模在线 RL 都会共同面对三大深水区难题——**零梯度过滤（DAPO）、系统级 Reward Hacking 攻防、以及 Multi-Harness / 异步解耦架构（MiMo-V2.6 / MiniMax Forge / GLM-5 `slime`）**，这就是下一篇精读 3 的主角。

---

## 7. 参考资料

1. **SWE-Gym**: *Training Software Engineering Agents and Verifiers with SWE-Gym* (2024), `arXiv:2412.21139`
2. **SWE-smith**: *SWE-smith: Scaling Data for Software Engineering Agents* (2025, Stanford / Princeton / Alibaba Qwen), `arXiv:2504.21798`
3. **R2E-Gym**: *R2E-Gym: Procedural Environments and Hybrid Verifiers for Scaling Open-Weights SWE Agents* (2025, UC Berkeley & ANU), `arXiv:2504.07164`
4. **CodeMidas**: *CodeMidas: Scaling Agentic Coding RL Environments from Code Itself* (2026, PKU / HKU / RUC / Xiaomi MiMo), `arXiv:2609.22068`
5. **Self-Play SWE-RL (SSR)**: *Toward Training Superintelligent Software Agents through Self-Play SWE-RL* (2025, Meta FAIR / UIUC / CMU), `arXiv:2512.18552`
6. **SWE-Universe**: *SWE-Universe: Scale Real-World Verifiable Environments to Millions* (2026, Alibaba Qwen Team), `arXiv:2602.02361`
7. **Meta CWM**: *CWM: An Open-Weights LLM for Research on Code Generation with World Models* (2025, Meta FAIR), `arXiv:2510.02387`
8. **Kimi-Dev**: *Kimi-Dev: Agentless Training as Skill Prior for SWE-Agents* (2025, Moonshot AI), `arXiv:2509.23045`
