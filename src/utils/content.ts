import { getCollection, type CollectionEntry } from 'astro:content';
import { PRIMARY_TAGS } from '../config/site';

export type NoteEntry = CollectionEntry<'notes'>;
export type ProjectEntry = CollectionEntry<'projects'>;

export interface ProjectWithCount {
  entry: ProjectEntry;
  noteCount: number;
}

export interface TagWithCount {
  tag: string;
  count: number;
}

export interface CategoryNode {
  name: string;
  icon: string;
  description: string;
  count: number;
  topTags: TagWithCount[];
}

export interface TimelineYearGroup {
  year: number;
  notes: NoteEntry[];
}

const SITE_TIMEZONE = 'Asia/Shanghai';

const siteDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: SITE_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function getDateParts(date: Date): { year: string; month: string; day: string } {
  const parts = siteDateFormatter.formatToParts(date);
  let year = '';
  let month = '';
  let day = '';

  for (const part of parts) {
    if (part.type === 'year') year = part.value;
    else if (part.type === 'month') month = part.value;
    else if (part.type === 'day') day = part.value;
  }

  return { year, month, day };
}

export function getEffectiveDate(note: NoteEntry): Date {
  return note.data.updatedDate ?? note.data.pubDate;
}

export function formatDate(date: Date): string {
  const { year, month, day } = getDateParts(date);
  return `${year}-${month}-${day}`;
}

export function compareNotesByDateDesc(a: NoteEntry, b: NoteEntry): number {
  const effectiveDiff = getEffectiveDate(b).valueOf() - getEffectiveDate(a).valueOf();
  if (effectiveDiff !== 0) return effectiveDiff;

  const pubDiff = b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
  if (pubDiff !== 0) return pubDiff;

  return b.id.localeCompare(a.id, 'en');
}

export function buildFilterUrl(opts: {
  category?: string;
  tags?: string[];
  mode?: 'and' | 'or';
}): string {
  const params = new URLSearchParams();
  if (opts.category?.trim()) {
    params.set('category', opts.category.trim());
  }
  const cleanTags = (opts.tags ?? []).map((t) => t.trim()).filter(Boolean);
  if (cleanTags.length > 0) {
    params.set('tags', Array.from(new Set(cleanTags)).join(','));
  }
  if (opts.mode && opts.mode !== 'and') {
    params.set('mode', opts.mode);
  }
  const query = params.toString();
  return query ? `/tags/?${query}` : '/tags/';
}

export async function getPublishedNotes(): Promise<NoteEntry[]> {
  const allNotes = await getCollection('notes');
  const visibleNotes = import.meta.env.PROD
    ? allNotes.filter((note) => !note.data.draft)
    : allNotes;

  return visibleNotes.sort(compareNotesByDateDesc);
}

export async function getProjectsWithCounts(): Promise<ProjectWithCount[]> {
  const [projects, notes] = await Promise.all([
    getCollection('projects'),
    getPublishedNotes(),
  ]);

  const counts = new Map<string, number>();
  for (const note of notes) {
    if (note.data.project) {
      counts.set(note.data.project, (counts.get(note.data.project) ?? 0) + 1);
    }
  }

  return projects
    .slice()
    .sort((a, b) => {
      if (a.data.order !== b.data.order) {
        return a.data.order - b.data.order;
      }
      return a.data.title.localeCompare(b.data.title, 'zh-CN');
    })
    .map((entry) => ({
      entry,
      noteCount: counts.get(entry.id) ?? 0,
    }));
}

export async function getProjectMap(): Promise<Map<string, ProjectEntry>> {
  const projects = await getCollection('projects');
  return new Map(projects.map((p) => [p.id, p]));
}

export async function getAllTagsWithCounts(): Promise<TagWithCount[]> {
  const notes = await getPublishedNotes();
  const counts = new Map<string, number>();

  for (const note of notes) {
    const seen = new Set<string>();
    for (const rawTag of note.data.tags) {
      if (seen.has(rawTag)) continue;
      seen.add(rawTag);
      counts.set(rawTag, (counts.get(rawTag) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.tag.localeCompare(b.tag, 'zh-CN');
    });
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
  const notes = await getPublishedNotes();

  const categoryNoteSets = new Map<string, Set<string>>();
  const categoryTagNoteSets = new Map<string, Map<string, Set<string>>>();

  for (const primary of PRIMARY_TAGS) {
    categoryNoteSets.set(primary.name, new Set());
    categoryTagNoteSets.set(primary.name, new Map());
  }

  for (const note of notes) {
    const uniqueTags = Array.from(new Set(note.data.tags));
    for (const category of note.data.categories) {
      categoryNoteSets.get(category)?.add(note.id);
      const tagMap = categoryTagNoteSets.get(category);
      if (!tagMap) continue;
      for (const tag of uniqueTags) {
        const noteIds = tagMap.get(tag) ?? new Set<string>();
        noteIds.add(note.id);
        tagMap.set(tag, noteIds);
      }
    }
  }

  return PRIMARY_TAGS.map((primary) => {
    const tagMap = categoryTagNoteSets.get(primary.name) ?? new Map<string, Set<string>>();
    const topTags: TagWithCount[] = Array.from(tagMap.entries())
      .map(([tag, noteIds]) => ({ tag, count: noteIds.size }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.tag.localeCompare(b.tag, 'zh-CN');
      });

    return {
      name: primary.name,
      icon: primary.icon,
      description: primary.description,
      count: categoryNoteSets.get(primary.name)?.size ?? 0,
      topTags,
    };
  });
}

export function groupNotesByYear(notes: NoteEntry[]): TimelineYearGroup[] {
  const groups = new Map<number, NoteEntry[]>();

  for (const note of notes) {
    const year = Number(getDateParts(getEffectiveDate(note)).year);
    const list = groups.get(year) ?? [];
    list.push(note);
    groups.set(year, list);
  }

  return Array.from(groups.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, yearNotes]) => ({ year, notes: yearNotes }));
}

export interface ReadingStats {
  words: number;
  minutes: number;
}

export function getReadingStats(markdown: string): ReadingStats {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ');

  const cjkMatches = cleaned.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) ?? [];
  const latinMatches = cleaned
    .replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ')
    .match(/[A-Za-z0-9_]+/g) ?? [];

  const words = cjkMatches.length + latinMatches.length;
  const minutes = Math.max(1, Math.ceil(words / 350));
  return { words, minutes };
}

export function getRelatedNotes(
  note: NoteEntry,
  allNotes: NoteEntry[],
  limit = 4,
): NoteEntry[] {
  const exactTags = new Set(note.data.tags);
  const ownCategories = new Set(note.data.categories);

  return allNotes
    .filter((candidate) => candidate.id !== note.id)
    .map((candidate) => {
      let score = 0;
      for (const tag of new Set(candidate.data.tags)) {
        if (exactTags.has(tag)) {
          score += 3;
        }
      }
      for (const category of new Set(candidate.data.categories)) {
        if (ownCategories.has(category)) {
          score += 1;
        }
      }
      return { candidate, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return compareNotesByDateDesc(a.candidate, b.candidate);
    })
    .slice(0, limit)
    .map((item) => item.candidate);
}

export interface PrimaryTagNoteGroup {
  name: string;
  icon: string;
  count: number;
  notes: NoteEntry[];
}

export function getNotesGroupedByPrimaryTag(notes: NoteEntry[]): PrimaryTagNoteGroup[] {
  return PRIMARY_TAGS.map((primary) => {
    const groupNotes = notes.filter((note) => note.data.categories.includes(primary.name));
    return {
      name: primary.name,
      icon: primary.icon,
      count: groupNotes.length,
      notes: groupNotes,
    };
  }).filter((group) => group.count > 0);
}
