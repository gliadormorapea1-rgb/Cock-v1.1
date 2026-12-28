import type { LivestockPdfCategoryKey } from '../data/livestockPdfLibrary';

export interface LivestockArchiveDocSummary {
  id: string;
  order: number;
  title: string;
  titleEn: string;
  category: LivestockPdfCategoryKey;
  categories: LivestockPdfCategoryKey[];
  pdfUrl: string;
  numPages: number;
  imagePages: number;
  wordCount: number;
  headingsCount: number;
  hasCuratedTranscription: boolean;
  coverImage: string | null;
}

export interface LivestockArchiveManifest {
  title: string;
  subtitle: string;
  stats: {
    documents: number;
    pages: number;
    imagePages: number;
    words: number;
  };
  documents: LivestockArchiveDocSummary[];
}

export interface LivestockArchiveBlock {
  type: 'heading' | 'paragraph' | 'list';
  level?: number;
  text?: string;
  items?: string[];
}

export interface LivestockArchivePageEntry {
  page: number;
  title: string;
  hasImage: boolean;
  imageUrl: string | null;
  imageCount: number;
  wordCount: number;
  sourceType: 'curated-image-transcription' | 'embedded-text' | 'mixed' | 'visual';
  headings: string[];
  blocks: LivestockArchiveBlock[];
}

export interface LivestockArchiveDocument {
  id: string;
  order: number;
  title: string;
  titleEn: string;
  category: LivestockPdfCategoryKey;
  categories: LivestockPdfCategoryKey[];
  pdfUrl: string;
  numPages: number;
  imagePages: number;
  wordCount: number;
  headingsCount: number;
  transcriptionNote: string;
  pages: LivestockArchivePageEntry[];
}

export interface LivestockArchiveSearchEntry {
  docId: string;
  docTitle: string;
  category: LivestockPdfCategoryKey;
  categories: LivestockPdfCategoryKey[];
  page: number;
  title: string;
  snippet: string;
  imageUrl: string | null;
  normText: string;
}
