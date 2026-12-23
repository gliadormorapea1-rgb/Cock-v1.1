import type { PdfCategoryKey } from '../data/pdfLibrary';

export interface ArchiveDocSummary {
  id: string;
  order: number;
  title: string;
  titleEn: string;
  category: PdfCategoryKey;
  categories: PdfCategoryKey[];
  pdfUrl: string;
  numPages: number;
  imagePages: number;
  wordCount: number;
  headingsCount: number;
  hasCuratedTranscription: boolean;
  coverImage: string | null;
}

export interface ArchiveManifest {
  title: string;
  subtitle: string;
  stats: {
    documents: number;
    pages: number;
    imagePages: number;
    words: number;
  };
  documents: ArchiveDocSummary[];
}

export type ArchiveBlock =
  | { type: 'heading'; text: string }
  | { type: 'text'; text: string }
  | { type: 'list'; items: string[] };

export interface ArchivePageEntry {
  page: number;
  title: string;
  hasImage: boolean;
  imageUrl: string | null;
  imageCount: number;
  wordCount: number;
  sourceType: 'extracted' | 'curated';
  headings: string[];
  blocks: ArchiveBlock[];
}

export interface ArchiveDocument {
  id: string;
  order: number;
  title: string;
  titleEn: string;
  category: PdfCategoryKey;
  categories: PdfCategoryKey[];
  pdfUrl: string;
  numPages: number;
  imagePages: number;
  wordCount: number;
  headingsCount: number;
  transcriptionNote: string | null;
  pages: ArchivePageEntry[];
}

export interface ArchiveSearchEntry {
  docId: string;
  docTitle: string;
  category: PdfCategoryKey;
  categories: PdfCategoryKey[];
  page: number;
  title: string;
  snippet: string;
  imageUrl: string | null;
  normText: string;
}

export interface ArchiveGalleryItem {
  id: string;
  docId: string;
  docTitle: string;
  category: PdfCategoryKey;
  categories: PdfCategoryKey[];
  page: number;
  title: string;
  caption: string;
  imageUrl: string;
  normText: string;
}
