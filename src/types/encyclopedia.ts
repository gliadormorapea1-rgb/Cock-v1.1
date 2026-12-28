export type CategoryKey =
  | 'viral'
  | 'bacterial'
  | 'fungal'
  | 'parasitic'
  | 'noninfectious'
  | 'vaccine'
  | 'comparison'
  | 'core';

export interface PartInfo {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
}

export interface ChapterStats {
  words: number;
  readingMinutes: number;
  images: number;
  tables: number;
  blocks: number;
}

export interface ChapterMeta {
  order: number;
  slug: string;
  partId: string;
  title: string;
  titleEn: string;
  category: CategoryKey;
  description: string;
  thumbnail: string;
  stats: ChapterStats;
  prevSlug: string | null;
  nextSlug: string | null;
}

export interface Manifest {
  title: string;
  subtitle: string;
  sourceFile: string;
  stats: {
    parts: number;
    chapters: number;
    uniqueImages: number;
    imageOccurrences: number;
    tables: number;
    rawTables: number;
    words: number;
    chars: number;
    blocks: number;
    imagesSizeMB: number;
  };
  parts: PartInfo[];
  chapters: ChapterMeta[];
}

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export interface ChapterImage {
  id: string;
  src: string;
  width: number;
  height: number;
  caption: string;
  sectionHeading: string;
}

export interface HeadingBlock {
  type: 'heading';
  id: string;
  level: number;
  text: string;
}

export interface ParagraphBlock {
  type: 'paragraph';
  id: string;
  text: string;
}

export interface CalloutBlock {
  type: 'callout';
  id: string;
  text: string;
}

export interface ListItemData {
  text: string;
  level: number;
}

export interface ListBlock {
  type: 'list';
  ordered: boolean;
  items: ListItemData[];
}

export interface TableBlock {
  type: 'table';
  id: string;
  headers: string[];
  rows: string[][];
}

export interface ImageBlock extends ChapterImage {
  type: 'image';
}

export type ContentBlock =
  | HeadingBlock
  | ParagraphBlock
  | CalloutBlock
  | ListBlock
  | TableBlock
  | ImageBlock;

export interface ChapterData extends ChapterMeta {
  toc: TocItem[];
  images: ChapterImage[];
  blocks: ContentBlock[];
}

export interface SearchEntry {
  /** chapter slug */
  s: string;
  /** part id */
  p: string;
  /** original snippet text */
  t: string;
  /** match kind: title | heading | text | list | table */
  k: 'title' | 'heading' | 'text' | 'list' | 'table';
  /** section/block anchor id */
  a: string;
  /** normalized searchable text */
  n: string;
}

export interface ReadingPosition {
  slug: string;
  title: string;
  partId: string;
  scrollY: number;
  scrollPercent: number;
  sectionId: string;
  sectionTitle: string;
  updatedAt: number;
}

export type ThemeMode = 'light' | 'dark' | 'sepia';
