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

export interface ParsedTag {
  full: string;
  segments: string[];
  primary: string;
  sub: string | null;
  leaf: string;
}

export interface SubtagNode {
  fullPath: string;
  name: string;
  leaf: string;
  count: number;
}

export interface PrimaryTagNode {
  name: string;
  icon: string;
  description: string;
  count: number;
  children: SubtagNode[];
}

export interface CrossCategoryLeafTag {
  leaf: string;
  primaryTags: string[];
  paths: string[];
  notes: NoteEntry[];
  count: number;
}

export interface TimelineYearGroup {
  year: number;
  notes: NoteEntry[];
}

export function getEffectiveDate(note: NoteEntry): Date {
  return note.data.updatedDate ?? note.data.pubDate;
}

export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseTag(tag: string): ParsedTag {
  const segments = tag.split('/').map((s) => s.trim()).filter(Boolean);
  const primary = segments[0] ?? tag;
  const sub = segments.length > 1 ? segments.slice(1).join('/') : null;
  const leaf = segments[segments.length - 1] ?? tag;
  return {
    full: segments.join('/'),
    segments,
    primary,
    sub,
    leaf,
  };
}

export function encodeTagPath(tagPath: string): string {
  return tagPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function formatTagLabel(tagPath: string): string {
  return tagPath.split('/').join(' / ');
}

export function noteMatchesTagPath(note: NoteEntry, tagPath: string): boolean {
  return note.data.tags.some((t) => t === tagPath || t.startsWith(`${tagPath}/`));
}

export async function getPublishedNotes(): Promise<NoteEntry[]> {
  const allNotes = await getCollection('notes');
  const visibleNotes = import.meta.env.PROD
    ? allNotes.filter((note) => !note.data.draft)
    : allNotes;

  return visibleNotes.sort(
    (a, b) => getEffectiveDate(b).valueOf() - getEffectiveDate(a).valueOf(),
  );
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

export async function getTagTree(): Promise<PrimaryTagNode[]> {
  const notes = await getPublishedNotes();

  const primaryNoteSets = new Map<string, Set<string>>();
  const subNoteSets = new Map<string, Map<string, Set<string>>>();

  for (const p of PRIMARY_TAGS) {
    primaryNoteSets.set(p.name, new Set());
    subNoteSets.set(p.name, new Map());
  }

  for (const note of notes) {
    for (const rawTag of note.data.tags) {
      const parsed = parseTag(rawTag);
      const pSet = primaryNoteSets.get(parsed.primary);
      if (pSet) {
        pSet.add(note.id);
      }

      if (parsed.sub) {
        const childrenMap = subNoteSets.get(parsed.primary);
        if (childrenMap) {
          const existing = childrenMap.get(parsed.full) ?? new Set<string>();
          existing.add(note.id);
          childrenMap.set(parsed.full, existing);
        }
      }
    }
  }

  return PRIMARY_TAGS.map((p) => {
    const childrenMap = subNoteSets.get(p.name) ?? new Map<string, Set<string>>();
    const children: SubtagNode[] = Array.from(childrenMap.entries())
      .map(([fullPath, noteIds]) => {
        const parsed = parseTag(fullPath);
        return {
          fullPath,
          name: parsed.sub ? parsed.sub.split('/').join(' / ') : parsed.leaf,
          leaf: parsed.leaf,
          count: noteIds.size,
        };
      })
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name, 'zh-CN');
      });

    return {
      name: p.name,
      icon: p.icon,
      description: p.description,
      count: primaryNoteSets.get(p.name)?.size ?? 0,
      children,
    };
  });
}

export async function getAllTagPaths(): Promise<string[]> {
  const notes = await getPublishedNotes();
  const pathSet = new Set<string>();

  for (const p of PRIMARY_TAGS) {
    pathSet.add(p.name);
  }

  for (const note of notes) {
    for (const rawTag of note.data.tags) {
      const { segments } = parseTag(rawTag);
      for (let i = 0; i < segments.length; i += 1) {
        pathSet.add(segments.slice(0, i + 1).join('/'));
      }
    }
  }

  return Array.from(pathSet);
}

export async function getCrossCategoryLeafTags(): Promise<CrossCategoryLeafTag[]> {
  const notes = await getPublishedNotes();

  const leafGroups = new Map<
    string,
    {
      primaries: Set<string>;
      paths: Set<string>;
      notesById: Map<string, NoteEntry>;
    }
  >();

  for (const note of notes) {
    for (const rawTag of note.data.tags) {
      const parsed = parseTag(rawTag);
      if (parsed.segments.length < 2) continue;

      let group = leafGroups.get(parsed.leaf);
      if (!group) {
        group = {
          primaries: new Set<string>(),
          paths: new Set<string>(),
          notesById: new Map<string, NoteEntry>(),
        };
        leafGroups.set(parsed.leaf, group);
      }

      group.primaries.add(parsed.primary);
      group.paths.add(parsed.full);
      group.notesById.set(note.id, note);
    }
  }

  const primaryOrder = new Map(PRIMARY_TAGS.map((p, idx) => [p.name, idx]));

  return Array.from(leafGroups.entries())
    .filter(([, group]) => group.primaries.size >= 2)
    .map(([leaf, group]) => {
      const sortedNotes = Array.from(group.notesById.values()).sort(
        (a, b) => getEffectiveDate(b).valueOf() - getEffectiveDate(a).valueOf(),
      );
      const primaryTags = Array.from(group.primaries).sort(
        (a, b) => (primaryOrder.get(a) ?? 99) - (primaryOrder.get(b) ?? 99),
      );
      const paths = Array.from(group.paths).sort((a, b) => {
        const pa = parseTag(a).primary;
        const pb = parseTag(b).primary;
        return (primaryOrder.get(pa) ?? 99) - (primaryOrder.get(pb) ?? 99);
      });

      return {
        leaf,
        primaryTags,
        paths,
        notes: sortedNotes,
        count: sortedNotes.length,
      };
    })
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.leaf.localeCompare(b.leaf, 'zh-CN');
    });
}

export function groupNotesByYear(notes: NoteEntry[]): TimelineYearGroup[] {
  const groups = new Map<number, NoteEntry[]>();

  for (const note of notes) {
    const year = getEffectiveDate(note).getFullYear();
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
  const primaryTags = new Set(note.data.tags.map((t) => parseTag(t).primary));

  return allNotes
    .filter((candidate) => candidate.id !== note.id)
    .map((candidate) => {
      let score = 0;
      for (const rawTag of candidate.data.tags) {
        if (exactTags.has(rawTag)) {
          score += 3;
        } else if (primaryTags.has(parseTag(rawTag).primary)) {
          score += 1;
        }
      }
      return { candidate, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return getEffectiveDate(b.candidate).valueOf() - getEffectiveDate(a.candidate).valueOf();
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
    const groupNotes = notes.filter((note) => noteMatchesTagPath(note, primary.name));
    return {
      name: primary.name,
      icon: primary.icon,
      count: groupNotes.length,
      notes: groupNotes,
    };
  }).filter((group) => group.count > 0);
}
