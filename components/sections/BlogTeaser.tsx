'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import SafeImage from '@/components/ui/SafeImage';
import type { SectionProps } from '@/lib/sections/types';
import type { BlogPost } from '@/lib/api/types';
import { getBlogPosts } from '@/lib/api/blog';
import { BookOpen } from 'lucide-react';

export default function BlogTeaser({ config }: SectionProps) {
  const p = config.props || {};
  const title = (p.title as string) || 'From the Journal';
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getBlogPosts()
      .then((data) => {
        if (active) {
          setPosts(data.slice(0, 3));
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loading && posts.length === 0) {
    return null;
  }

  return (
    <section className="sf-container py-16">
      <div className="flex items-center justify-between mb-8">
        <h2
          className="text-2xl sm:text-3xl font-bold"
          style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
        >
          {title}
        </h2>
        <Link
          href="/blog"
          className="text-sm font-semibold hover:opacity-70 transition-opacity"
          style={{ color: 'var(--sf-primary)' }}
        >
          View All Posts →
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading
          ? [1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-xl overflow-hidden animate-pulse"
                style={{ backgroundColor: 'var(--sf-surface)', border: '1px solid var(--sf-border)' }}
              >
                <div className="aspect-video" style={{ backgroundColor: 'var(--sf-surface-alt)' }} />
                <div className="p-5 space-y-2">
                  <div className="h-3 w-16 bg-black/10 dark:bg-white/10 rounded" />
                  <div className="h-5 w-full bg-black/10 dark:bg-white/10 rounded" />
                  <div className="h-4 w-2/3 bg-black/10 dark:bg-white/10 rounded" />
                </div>
              </div>
            ))
          : posts.map((post) => {
              const imageUrl = post.featuredImage || post.coverImage;
              return (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group rounded-xl overflow-hidden border transition-all hover:shadow-lg flex flex-col justify-between"
                  style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
                >
                  <div className="aspect-video relative overflow-hidden bg-black/5">
                    {imageUrl ? (
                      <SafeImage
                        src={imageUrl}
                        alt={post.title}
                        width={600}
                        height={350}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-500/10 to-indigo-500/10">
                        <BookOpen className="w-8 h-8 opacity-30" style={{ color: 'var(--sf-primary)' }} />
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      {post.category && (
                        <span className="text-xs font-semibold uppercase tracking-wider block mb-1" style={{ color: 'var(--sf-accent)' }}>
                          {post.category}
                        </span>
                      )}
                      <h3
                        className="font-bold text-base mb-2 line-clamp-2 group-hover:underline"
                        style={{ color: 'var(--sf-text)' }}
                      >
                        {post.title}
                      </h3>
                      {post.excerpt && (
                        <p className="text-xs line-clamp-2" style={{ color: 'var(--sf-text-muted)' }}>
                          {post.excerpt}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
      </div>
    </section>
  );
}
