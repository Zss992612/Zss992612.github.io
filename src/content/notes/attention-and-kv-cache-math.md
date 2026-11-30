---
title: "从 Scaled Dot-Product Attention 到 KV-Cache 显存估算"
description: "结合 KaTeX 公式梳理自注意力机制的核心计算流程，以及自回归推理中 KV-Cache 的显存占用公式与优化直觉。"
pubDate: 2026-11-30
updatedDate: 2026-11-30
categories: ["模型架构", "AI Infra"]
tags: ["Attention", "KV-Cache", "推理加速"]
draft: false
---

## Scaled Dot-Product Attention

给定查询矩阵 $Q \in \mathbb{R}^{n \times d_k}$、键矩阵 $K \in \mathbb{R}^{m \times d_k}$ 和值矩阵 $V \in \mathbb{R}^{m \times d_v}$，标准缩放点积注意力的定义如下：

$$
\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^\top}{\sqrt{d_k}} + M\right)V
$$

其中 $M$ 为因果掩码（Causal Mask），保证自回归生成时位置 $i$ 只能关注 $j \le i$ 的历史 token；除以 $\sqrt{d_k}$ 则是为了在 $d_k$ 较大时维持点积方差为 $1$，避免进入 $\text{softmax}$ 梯度饱和区。

```mermaid
flowchart LR
  Q["查询矩阵 Q (n × d_k)"] --> Dot["缩放点积 QK^T / √d_k"]
  K["键矩阵 K (m × d_k)"] --> Dot
  Dot --> Mask["叠加因果掩码 (+ M)"]
  Mask --> Softmax["Softmax 归一化注意力权重"]
  Softmax --> Out["加权求和输出 (Attention × V)"]
  V["值矩阵 V (m × d_v)"] --> Out
```

## 自回归推理为什么需要 KV-Cache？

在 Decode 阶段，每次只新生成 1 个 token（记当前步长为 $t$）。如果不缓存历史计算结果，每生成一步都要重算全部前序 token 的 $K$ 和 $V$。通过将历史层的 $K_{1:t-1}$ 与 $V_{1:t-1}$ 缓存在显存中，当前步只需计算新 token 的 $q_t, k_t, v_t$ 并拼接即可，将单步注意力复杂度从 $O(t^2 d)$ 降为 $O(t d)$。

```mermaid
flowchart TD
  Step["Decode 第 t 步输入新 Token (x_t)"] --> Proj["线性投影生成 (q_t, k_t, v_t)"]
  Cache["显存历史缓存 K_(1:t-1), V_(1:t-1)"] --> Concat["按序列维拼接 K_(1:t), V_(1:t)"]
  Proj -->|"写入 k_t, v_t"| Concat
  Proj -->|"仅使用当前 q_t"| Attn["计算注意力输出 O(t · d)"]
  Concat --> Attn
  Attn --> Next["采样预测第 t+1 个 Token"]
```

## KV-Cache 显存占用估算公式

假设模型层数为 $L$、批大小为 $B$、序列长度为 $S$、每层 KV 头数为 $n_{\text{kv}}$、单头维度为 $d_h$、权重精度占用字节数为 $b$（如 FP16/BF16 下 $b = 2$ bytes），则单份 KV-Cache 总显存占用为：

$$
\text{Memory}_{\text{KV}} = 2 \times B \times S \times L \times n_{\text{kv}} \times d_h \times b
$$

其中系数 $2$ 对应 Key 和 Value 两份张量。这也是为什么 **GQA（Grouped-Query Attention）** 通过减小 $n_{\text{kv}}$、**MLA（Multi-Head Latent Attention）** 通过低秩压缩投影、以及 **PagedAttention / KV 量化** 能够直接大幅缓解长上下文推理显存瓶颈的数学原因。
