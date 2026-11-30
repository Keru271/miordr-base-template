'use client';

import Link from 'next/link';
import SafeImage from '@/components/ui/SafeImage';
import type { ThemeConfig, BlogPost } from '@/lib/api/types';
import { Calendar, User, ArrowRight, BookOpen } from 'lucide-react';

interface Props {
  theme: ThemeConfig;
  posts: BlogPost[];
}

export default function BlogListView({ theme, posts }: Props) {
  return (
    <div className="py-8 max-w-6xl mx-auto">
      {/* Page Title */}
      <div className="mb-12 text-center max-w-2xl mx-auto">
        <h1
          className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-3"
          style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
        >
          Blog & Editorial
        </h1>
        <p className="text-base sm:text-lg opacity-80" style={{ color: 'var(--sf-text-muted)' }}>
          Insights, guides, and stories curated directly from our team.
        </p>
      </div>

      {/* Posts Grid or Empty State */}
      {!posts || posts.length === 0 ? (
        <div
          className="text-center py-20 px-4 border-2 border-dashed rounded-3xl max-w-xl mx-auto"
          style={{ borderColor: 'var(--sf-border)' }}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center bg-black/5 dark:bg-white/10">
            <BookOpen className="w-8 h-8 opacity-60" style={{ color: 'var(--sf-text)' }} />
          </div>
          <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--sf-text)' }}>
            No blog posts published yet
          </h3>
          <p className="text-sm opacity-70 mb-6" style={{ color: 'var(--sf-text-muted)' }}>
            Check back soon for fresh articles, product guides, and stories.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
            style={{ backgroundColor: 'var(--sf-primary)' }}
          >
            Return to Store
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {posts.map((post) => {
            const imageUrl = post.featuredImage || post.coverImage;
            const publishedDate = post.publishedAt
              ? new Date(post.publishedAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
              : null;

            return (
              <article
                key={post.id}
                className="group flex flex-col rounded-2xl overflow-hidden border transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
                style={{
                  backgroundColor: 'var(--sf-surface)',
                  borderColor: 'var(--sf-border)',
                }}
              >
                {/* Image */}
                <Link href={`/blog/${post.slug}`} className="block aspect-[16/10] overflow-hidden bg-black/5 relative">
                  {imageUrl ? (
                    <SafeImage
                      src={imageUrl}
                      alt={post.title}
                      width={600}
                      height={400}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-500/10 to-indigo-500/10">
                      <BookOpen className="w-10 h-10 opacity-30" style={{ color: 'var(--sf-primary)' }} />
                    </div>
                  )}

                  {post.category && (
                    <span
                      className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm"
                      style={{
                        backgroundColor: 'var(--sf-primary)',
                        color: '#ffffff',
                      }}
                    >
                      {post.category}
                    </span>
                  )}
                </Link>

                {/* Content */}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Meta */}
                    <div className="flex items-center gap-3 text-xs mb-3" style={{ color: 'var(--sf-text-muted)' }}>
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        <span>{post.author || 'Store Editorial'}</span>
                      </span>
                      {publishedDate && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{publishedDate}</span>
                          </span>
                        </>
                      )}
                    </div>

                    {/* Title */}
                    <h2
                      className="text-xl font-bold leading-snug mb-2 group-hover:underline line-clamp-2"
                      style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
                    >
                      <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    </h2>

                    {/* Excerpt */}
                    {post.excerpt && (
                      <p className="text-sm line-clamp-3 opacity-80 mb-4" style={{ color: 'var(--sf-text-muted)' }}>
                        {post.excerpt}
                      </p>
                    )}
                  </div>

                  {/* Read More */}
                  <div className="pt-4 border-t mt-4 flex items-center justify-between" style={{ borderColor: 'var(--sf-border)' }}>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider group-hover:translate-x-1 transition-transform"
                      style={{ color: 'var(--sf-primary)' }}
                    >
                      <span>Read Article</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
