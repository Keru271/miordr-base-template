import Link from 'next/link';
import ThemeHeader from '@/components/theme/Header';
import ThemeFooter from '@/components/theme/Footer';
import { FileQuestion, Home, BookOpen } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--sf-bg)' }}>
      <ThemeHeader />
      <main className="flex-1 sf-container py-20 flex items-center justify-center">
        <div className="max-w-md w-full text-center px-4">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl flex items-center justify-center bg-black/5 dark:bg-white/10">
            <FileQuestion className="w-10 h-10" style={{ color: 'var(--sf-primary)' }} />
          </div>

          <span
            className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 border"
            style={{
              backgroundColor: 'var(--sf-surface)',
              color: 'var(--sf-text-muted)',
              borderColor: 'var(--sf-border)',
            }}
          >
            404 Error
          </span>

          <h1
            className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3"
            style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
          >
            Page Not Found
          </h1>

          <p className="text-sm sm:text-base opacity-75 mb-8 leading-relaxed" style={{ color: 'var(--sf-text-muted)' }}>
            The blog post, article, or page you are looking for has been removed, deleted, or never existed.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:opacity-90 transition-opacity"
              style={{ backgroundColor: 'var(--sf-primary)', color: '#ffffff' }}
            >
              <Home className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>

            <Link
              href="/blog"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm border hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              style={{
                backgroundColor: 'var(--sf-surface)',
                color: 'var(--sf-text)',
                borderColor: 'var(--sf-border)',
              }}
            >
              <BookOpen className="w-4 h-4" />
              <span>Browse Blog Posts</span>
            </Link>
          </div>
        </div>
      </main>
      <ThemeFooter />
    </div>
  );
}
