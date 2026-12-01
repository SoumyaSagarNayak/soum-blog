export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  summary: string;
  contentHtml: string;
  contentJson?: Record<string, unknown>;
  coverImage?: string | null;
  publishedDate: string; // YYYY-MM-DD
  year: number;
  tags: string[]; // stored without leading #, rendered as #Tag
  likes?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ArchiveData {
  years: number[];
  posts: BlogPost[];
  storageMode: "github" | "upstash" | "local";
}
