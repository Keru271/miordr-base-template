import { apiFetch } from './client';
import type { BlogPost } from './types';

export async function getBlogPosts(query?: {
  category?: string;
  tag?: string;
  search?: string;
}): Promise<BlogPost[]> {
  try {
    const params = new URLSearchParams();
    if (query?.category) params.set('category', query.category);
    if (query?.tag) params.set('tag', query.tag);
    if (query?.search) params.set('search', query.search);
    const qs = params.toString() ? `?${params.toString()}` : '';

    const res = await apiFetch<BlogPost[] | { data: BlogPost[] }>(`/api/blogs${qs}`);
    return Array.isArray(res) ? res : (res as any)?.data || [];
  } catch (error) {
    console.error('Failed to fetch storefront blog posts:', error);
    return [];
  }
}

export async function getBlogPost(slug: string): Promise<BlogPost | null> {
  if (!slug) return null;
  try {
    const res = await apiFetch<BlogPost>(`/api/blog/${encodeURIComponent(slug)}`);
    return res && res.slug ? res : null;
  } catch (error) {
    // 404 or not found
    return null;
  }
}
