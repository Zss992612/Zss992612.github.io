/**
 * Remark 插件：将 Markdown / MDX 中 ```mermaid 代码块转为纯静态占位容器，
 * 避开 Shiki 代码高亮对源码结构的改写，并标记 data-pagefind-ignore 避免污染检索索引。
 */

function transformNode(node) {
  if (!node || typeof node !== 'object') return;

  if (
    node.type === 'code' &&
    typeof node.lang === 'string' &&
    node.lang.trim().toLowerCase() === 'mermaid'
  ) {
    const source = typeof node.value === 'string' ? node.value : '';
    node.type = 'mermaidDiagram';
    node.data = {
      ...node.data,
      hName: 'div',
      hProperties: {
        className: ['mermaid-diagram'],
        'data-mermaid-block': '',
        'data-pagefind-ignore': '',
      },
      hChildren: [
        {
          type: 'element',
          tagName: 'div',
          properties: {
            className: ['mermaid-viewport'],
            'data-mermaid-viewport': '',
          },
          children: [
            {
              type: 'element',
              tagName: 'span',
              properties: { className: ['mermaid-loading'] },
              children: [{ type: 'text', value: '正在渲染 Mermaid 图表…' }],
            },
          ],
        },
        {
          type: 'element',
          tagName: 'pre',
          properties: {
            className: ['mermaid-source'],
            'data-mermaid-source': '',
            hidden: true,
          },
          children: [{ type: 'text', value: source }],
        },
      ],
    };
    return;
  }

  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      transformNode(child);
    }
  }
}

export default function remarkMermaid() {
  return function transformer(tree) {
    transformNode(tree);
  };
}
