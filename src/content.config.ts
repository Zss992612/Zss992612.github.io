import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PRIMARY_TAGS } from './config/site';

const primaryTagSet = new Set(PRIMARY_TAGS.map((t) => t.name));

const notes = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z
      .array(
        z
          .string()
          .trim()
          .refine(
            (val) => {
              const segments = val.split('/');
              return (
                segments.length >= 1 &&
                segments.every((seg) => seg.trim().length > 0 && seg === seg.trim()) &&
                primaryTagSet.has(segments[0])
              );
            },
            {
              message:
                '标签必须使用「一级」或「一级/二级」格式，且一级标签需在 src/config/site.ts 的 PRIMARY_TAGS 中定义',
            },
          ),
      )
      .min(1),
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
