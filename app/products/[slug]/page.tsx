import { getTheme } from '@/lib/api/theme';
import { getProduct } from '@/lib/api/products';
import ThemeHeader from '@/components/theme/Header';
import ThemeFooter from '@/components/theme/Footer';
import PDPView from '@/components/product/PDPView';
export const dynamic = 'force-dynamic';
interface Props { params: Promise<{ slug: string }> }
export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [theme, product] = await Promise.all([getTheme(), getProduct(slug)]);
  const productSchema = product
    ? JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        description: product.description || product.name,
        ...(product.images?.length ? { image: product.images } : {}),
        offers: {
          '@type': 'Offer',
          priceCurrency: theme.currency || 'USD',
          price: Number(product.price || 0).toFixed(2),
          availability: product.inStock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
        },
        ...(product.rating && product.reviewCount
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: product.rating,
                reviewCount: product.reviewCount,
              },
            }
          : {}),
      }).replace(/</g, '\\u003c')
    : null;
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--sf-bg)' }}>
      {productSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: productSchema }}
        />
      )}
      <ThemeHeader /><main className="flex-1"><PDPView theme={theme} product={product} /></main><ThemeFooter />
    </div>
  );
}
