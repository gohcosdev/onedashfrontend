export interface Article {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  category: string;
  tags: string[];
  author: string;
  publishedAt: Date;
  updatedAt: Date;
  status: 'published' | 'draft';
  views: number;
}

export interface ArticleFilters {
  search: string;
  category: string;
  status: string;
}