import { getCollection, type CollectionEntry } from 'astro:content';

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
    for (const tag of note.data.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.tag.localeCompare(b.tag, 'zh-CN');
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
