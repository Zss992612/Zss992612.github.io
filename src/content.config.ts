import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PRIMARY_TAGS } from './config/site';

const primaryTagNames = PRIMARY_TAGS.map((t) => t.name) as [string, ...string[]];

const notes = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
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
