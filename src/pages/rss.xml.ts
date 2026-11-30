import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../config/site';
import { getEffectiveDate, getPublishedNotes } from '../utils/content';

export async function GET(context: APIContext) {
  const notes = await getPublishedNotes();

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? 'https://zss992612.github.io',
    items: notes.map((note) => ({
      title: note.data.title,
      description: note.data.description,
      pubDate: getEffectiveDate(note),
      link: `/notes/${note.id}/`,
      categories: Array.from(new Set([...note.data.categories, ...note.data.tags])),
    })),
    customData: '<language>zh-CN</language>',
  });
}
