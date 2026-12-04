import { notFound } from 'next/navigation';
import { getTheme } from '@/lib/api/theme';
import { getBlogPost } from '@/lib/api/blog';
import ThemeHeader from '@/components/theme/Header';
import ThemeFooter from '@/components/theme/Footer';
import BlogPostView from '@/components/blog/BlogPostView';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const [theme, post] = await Promise.all([
    getTheme(),
    getBlogPost(slug),
  ]);

  // If blog is deleted or does not exist, trigger Next.js 404 page
  if (!post || post.status !== 'PUBLISHED') {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--sf-bg)' }}>
      <ThemeHeader />
      <main className="flex-1 sf-container py-12">
        <BlogPostView theme={theme} post={post} />
      </main>
      <ThemeFooter />
    </div>
  );
}
