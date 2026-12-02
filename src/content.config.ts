import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PRIMARY_TAGS } from './config/site';

const primaryTagNames = PRIMARY_TAGS.map((t) => t.name) as [string, ...string[]];

const frontmatterDateSchema = z.preprocess((value) => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    // 若写了不带时区偏移的本地时间戳，统一按东八区（+08:00）解析，保证本地与 CI（UTC）顺序一致
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?$/.test(trimmed)) {
      return `${trimmed.replace(' ', 'T')}+08:00`;
    }
  }
  return value;
}, z.coerce.date());

const notes = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: frontmatterDateSchema,
    updatedDate: frontmatterDateSchema.optional(),
    categories: z
      .array(z.enum(primaryTagNames))
      .min(1, '至少需要选择 1 个一级大类'),
    tags: z.array(z.string().trim().min(1)).default([]),
    project: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    status: z.enum(['进行中', '已完成', '长期维护', '已归档']),
    icon: z.string(),
    accentColor: z.string().optional(),
    order: z.number().default(99),
    repoUrl: z.url().optional(),
  }),
});

export const collections = { notes, projects };
