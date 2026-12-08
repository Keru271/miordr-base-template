'use client';

import Link from 'next/link';
import SafeImage from '@/components/ui/SafeImage';
import type { ThemeConfig, BlogPost } from '@/lib/api/types';
import { formatPrice } from '@/lib/currency';
import { ArrowLeft, Calendar, User, Clock, Tag } from 'lucide-react';

interface Props {
  theme: ThemeConfig;
  post: BlogPost;
}

export default function BlogPostView({ theme, post }: Props) {
  const publishedDate = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  // Estimate reading time
  const wordCount = (post.content || '').trim().split(/\s+/).length;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 220));

  // Parse tags
  let tagList: string[] = [];
  if (Array.isArray(post.tags)) {
    tagList = post.tags;
  } else if (typeof post.tags === 'string') {
    try {
      const parsed = JSON.parse(post.tags);
      tagList = Array.isArray(parsed) ? parsed : post.tags.split(',').map((t) => t.trim());
    } catch {
      tagList = post.tags.split(',').map((t) => t.trim()).filter(Boolean);
    }
  }

  const imageUrl = post.featuredImage || post.coverImage;

  // Simple Markdown-to-HTML parser for headers, bold, bullet points, and paragraphs
  const renderFormattedContent = (content: string) => {
    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];
    let listBuffer: string[] = [];

    const flushList = (keyPrefix: number) => {
      if (listBuffer.length > 0) {
        elements.push(
          <ul key={`ul-${keyPrefix}`} className="my-4 space-y-2 list-disc list-inside text-base leading-relaxed opacity-90 pl-2">
            {listBuffer.map((item, idx) => (
              <li key={`li-${idx}`} dangerouslySetInnerHTML={{ __html: parseInline(item) }} />
            ))}
          </ul>
        );
        listBuffer = [];
      }
    };

    const parseInline = (text: string) => {
      return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-xs font-mono">$1</code>');
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
        listBuffer.push(trimmed.slice(2));
        return;
      }

      flushList(index);

      if (!trimmed) {
        return;
      }

      if (trimmed.startsWith('### ')) {
        elements.push(
          <h3
            key={`h3-${index}`}
            className="text-xl sm:text-2xl font-bold mt-8 mb-3"
            style={{ fontFamily: 'var(--sf-heading-font)', color: 'var(--sf-text)' }}
            dangerouslySetInnerHTML={{ __html: parseInline(trimmed.slice(4)) }}
          />
        );
      } else if (trimmed.startsWith('## ')) {
        elements.push(
          <h2
            key={`h2-${index}`}
            className="text-2xl sm:text-3xl font-extrabold mt-10 mb-4 pb-2 border-b"
            style={{ fontFamily: 'var(--sf-heading-font)', color: 'var(--sf-text)', borderColor: 'var(--sf-border)' }}
            dangerouslySetInnerHTML={{ __html: parseInline(trimmed.slice(3)) }}
          />
        );
      } else if (trimmed.startsWith('# ')) {
        elements.push(
          <h1
            key={`h1-${index}`}
            className="text-3xl sm:text-4xl font-extrabold mt-8 mb-4"
            style={{ fontFamily: 'var(--sf-heading-font)', color: 'var(--sf-text)' }}
            dangerouslySetInnerHTML={{ __html: parseInline(trimmed.slice(2)) }}
          />
        );
      } else if (trimmed === '---') {
        elements.push(
          <hr key={`hr-${index}`} className="my-8 border-t" style={{ borderColor: 'var(--sf-border)' }} />
        );
      } else {
        elements.push(
          <p
            key={`p-${index}`}
            className="my-4 text-base sm:text-lg leading-relaxed opacity-90"
            style={{ color: 'var(--sf-text)' }}
            dangerouslySetInnerHTML={{ __html: parseInline(trimmed) }}
          />
        );
      }
    });

    flushList(lines.length);
    return elements;
  };

  return (
    <article className="max-w-4xl mx-auto py-8">
      {/* Back button */}
      <div className="mb-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm font-semibold hover:opacity-75 transition-opacity"
          style={{ color: 'var(--sf-primary)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to all articles</span>
        </Link>
      </div>

      {/* Header metadata */}
      <div className="space-y-4 mb-8">
        {post.category && (
          <span
            className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
            style={{
              backgroundColor: 'var(--sf-primary)',
              color: '#ffffff',
            }}
          >
            {post.category}
          </span>
        )}

        <h1
          className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight"
          style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
        >
          {post.title}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm" style={{ color: 'var(--sf-text-muted)' }}>
          <div className="flex items-center gap-1.5">
            <User className="w-4 h-4" />
            <span>{post.author || 'Store Editorial'}</span>
          </div>

          {publishedDate && (
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>{publishedDate}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>{readMinutes} min read</span>
          </div>
        </div>

        {post.excerpt && (
          <p
            className="text-lg sm:text-xl font-medium leading-relaxed pt-2 pb-4 border-b opacity-85"
            style={{ color: 'var(--sf-text-muted)', borderColor: 'var(--sf-border)' }}
          >
            {post.excerpt}
          </p>
        )}
      </div>

      {/* Cover / Featured Image */}
      {imageUrl && (
        <div className="mb-10 rounded-2xl overflow-hidden shadow-lg border" style={{ borderColor: 'var(--sf-border)' }}>
          <SafeImage
            src={imageUrl}
            alt={post.title}
            width={1200}
            height={630}
            className="w-full h-auto max-h-[500px] object-cover"
          />
        </div>
      )}

      {/* Body Content */}
      <div className="prose max-w-none mb-12">
        {post.content ? renderFormattedContent(post.content) : null}
      </div>

      {/* Tags */}
      {tagList.length > 0 && (
        <div className="pt-6 border-t mb-12" style={{ borderColor: 'var(--sf-border)' }}>
          <div className="flex items-center gap-2 mb-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--sf-text-muted)' }}>
            <Tag className="w-3.5 h-3.5" />
            <span>Tags:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {tagList.map((tag, idx) => (
              <span
                key={idx}
                className="px-3 py-1 rounded-lg text-xs font-medium border"
                style={{
                  backgroundColor: 'var(--sf-surface)',
                  color: 'var(--sf-text)',
                  borderColor: 'var(--sf-border)',
                }}
              >
                #{tag.replace(/^#/, '')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Related Products */}
      {post.relatedProducts && post.relatedProducts.length > 0 && (
        <div className="pt-8 border-t mt-12" style={{ borderColor: 'var(--sf-border)' }}>
          <h3 className="text-xl font-bold mb-6" style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}>
            Featured in this Article
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {post.relatedProducts.map((prod) => (
              <Link
                key={prod.id}
                href={`/products/${prod.slug}`}
                className="group p-3 rounded-xl border transition-all hover:shadow-md"
                style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
              >
                <div className="aspect-square rounded-lg overflow-hidden mb-2 bg-neutral-100">
                  <SafeImage
                    src={prod.images?.[0]?.url || prod.images?.[0] || ''}
                    alt={prod.title}
                    width={300}
                    height={300}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <h4 className="text-xs font-bold line-clamp-1 group-hover:underline" style={{ color: 'var(--sf-text)' }}>
                  {prod.title}
                </h4>
                <p className="text-xs font-semibold mt-1" style={{ color: 'var(--sf-primary)' }}>
                  {prod.price ? formatPrice(Number(prod.price), theme.currency || 'USD') : ''}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
